import { fireEvent, render } from "@testing-library/react-native";
import { SWRConfig } from "swr";
import HabitStatsSection from "@/components/habit-detail/habit-stats-section";
import { ApiError } from "@/services/api";
import { getHabitStatistics } from "@/services/statistics-api";
import type {
  HabitStatistics,
  HabitStatisticsItem,
} from "@/services/types/statistics";

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});

jest.mock("@/services/statistics-api", () => ({
  ...jest.requireActual("@/services/statistics-api"),
  getHabitStatistics: jest.fn(),
}));

const mockGetStats = jest.mocked(getHabitStatistics);

const progress = {
  habit_id: "h1",
  goal: {
    schedule_type: "frequency",
    period: "day",
    target_count: 1,
    period_end_weekday: null,
    starts_on: "2026-10-26",
  },
  current_period: {
    start: "2026-11-12",
    end: "2026-11-12",
    done: 1,
    target_count: 1,
  },
  status: "completed",
  current_streak: 5,
  best_streak: 8,
  streak_started_on: "2026-11-08",
  consistent_days: 5,
  name: "Leitura matutina",
  checked_today: true,
  consistency: { completed_periods: 16, total_periods: 18, rate: 88.9 },
} as HabitStatisticsItem;

// Resposta real da Sprint 4 ([E2]), com a série encurtada a 3 dias
function makeStats(overrides: Partial<HabitStatistics> = {}): HabitStatistics {
  return {
    reference_date: "2026-11-12",
    timezone: "America/Sao_Paulo",
    mode: "calendar",
    habit_id: "h1",
    name: "Leitura matutina",
    habit_status: "active",
    check_ins: { total: 17, today: 1, week: 4, month: 11 },
    series: {
      start: "2026-11-10",
      end: "2026-11-12",
      points: [
        { date: "2026-11-10", count: 1 },
        { date: "2026-11-11", count: 0 },
        { date: "2026-11-12", count: 1 },
      ],
    },
    progress,
    ...overrides,
  };
}

async function renderSection() {
  return render(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      <HabitStatsSection habitId="h1" />
    </SWRConfig>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetStats.mockResolvedValue(makeStats());
});

describe("HabitStatsSection", () => {
  it("shows the check-ins, the consistency and one bar per day", async () => {
    const screen = await renderSection();

    expect(await screen.findByText("11")).toBeTruthy();
    expect(screen.getByText("4 nesta semana")).toBeTruthy();
    expect(screen.getByText("88,9%")).toBeTruthy();
    expect(screen.getByText("16 de 18 períodos")).toBeTruthy();
    expect(screen.getByText("17 check-ins no total")).toBeTruthy();
    expect(screen.getByTestId("checkins-bar-2026-11-11")).toBeTruthy();
    expect(screen.getByText("10/11 a 12/11")).toBeTruthy();
    expect(mockGetStats).toHaveBeenCalledWith("h1", { days: 30 });
  });

  it("asks again with the chosen window", async () => {
    const screen = await renderSection();
    await screen.findByText("88,9%");

    await fireEvent.press(screen.getByTestId("habit-stats-days-90"));

    expect(mockGetStats).toHaveBeenLastCalledWith("h1", { days: 90 });
    expect(await screen.findByText("Constância em 90 dias")).toBeTruthy();
  });

  it("says there is no data instead of showing 0%", async () => {
    mockGetStats.mockResolvedValue(
      makeStats({
        progress: {
          ...progress,
          consistency: { completed_periods: 0, total_periods: 0, rate: 0 },
        },
      }),
    );
    const screen = await renderSection();

    expect(await screen.findByText("Sem dados ainda")).toBeTruthy();
    expect(screen.queryByText("0%")).toBeNull();
  });

  it("shows today's check-ins instead of the consistency for a habit without a goal", async () => {
    mockGetStats.mockResolvedValue(makeStats({ progress: null }));
    const screen = await renderSection();

    expect(await screen.findByTestId("habit-stats-today")).toBeTruthy();
    expect(
      screen.getByText("Defina uma meta para ver a constância"),
    ).toBeTruthy();
    expect(screen.queryByTestId("habit-stats-consistency")).toBeNull();
  });

  it("shows the API message and loads again on retry", async () => {
    mockGetStats.mockRejectedValue(
      new ApiError("Not found", 404, { detail: "Hábito não encontrado." }),
    );
    const screen = await renderSection();

    expect(await screen.findByText("Hábito não encontrado.")).toBeTruthy();
    mockGetStats.mockResolvedValue(makeStats());
    await fireEvent.press(screen.getByText("Tentar novamente"));

    expect(await screen.findByText("88,9%")).toBeTruthy();
  });
});
