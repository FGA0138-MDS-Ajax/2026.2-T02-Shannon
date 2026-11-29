import { fireEvent, render } from "@testing-library/react-native";
import { SWRConfig } from "swr";
import HabitCalendarSection from "@/components/habit-detail/habit-calendar-section";
import { ApiError } from "@/services/api";
import { getHabitCalendar } from "@/services/statistics-api";
import type { CalendarDay, HabitCalendar } from "@/services/types/statistics";

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    router: { push: jest.fn() },
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});

jest.mock("@/services/statistics-api", () => ({
  ...jest.requireActual("@/services/statistics-api"),
  getHabitCalendar: jest.fn(),
}));

const mockGetCalendar = jest.mocked(getHabitCalendar);
const { router } = jest.requireMock("expo-router");

// Treino 4x por semana em novembro de 2026 ([S8.4] dos documentos da Sprint 4),
// com os primeiros dias e o resto do mês no futuro
function makeCalendar(month = "2026-11"): HabitCalendar {
  const states: CalendarDay["state"][] = ["none", "partial", "completed"];
  const days: CalendarDay[] = Array.from({ length: 30 }, (_, index) => ({
    date: `${month}-${String(index + 1).padStart(2, "0")}`,
    state: states[index] ?? "outside",
  }));
  return { habit_id: "h1", month, period: "week", target_count: 4, days };
}

async function renderSection(canChangeGoal = true) {
  return render(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      <HabitCalendarSection habitId="h1" canChangeGoal={canChangeGoal} />
    </SWRConfig>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetCalendar.mockImplementation(async (_id, month) =>
    makeCalendar(month ?? "2026-11"),
  );
});

describe("HabitCalendarSection", () => {
  it("lets the API pick the current month and shows each state", async () => {
    const screen = await renderSection();

    expect(await screen.findByText("Novembro de 2026")).toBeTruthy();
    expect(mockGetCalendar).toHaveBeenCalledWith("h1", undefined);
    expect(screen.getByText("Meta: 4x por semana")).toBeTruthy();
    expect(screen.getByTestId("calendar-2026-11-01-none")).toBeTruthy();
    expect(screen.getByTestId("calendar-2026-11-02-partial")).toBeTruthy();
    expect(screen.getByTestId("calendar-2026-11-03-completed")).toBeTruthy();
    expect(screen.getByTestId("calendar-2026-11-30-outside")).toBeTruthy();
  });

  it.each([
    ["2026-11", 0], // 01/11/2026 é domingo
    ["2026-10", 4], // 01/10/2026 é quinta
  ])("starts %s on Sunday with %i blank days", async (month, blanks) => {
    mockGetCalendar.mockResolvedValue(makeCalendar(month));
    const screen = await renderSection();
    await screen.findByTestId(`calendar-${month}-01-none`);

    expect(screen.queryAllByTestId("calendar-blank")).toHaveLength(blanks);
  });

  it("moves between months from the month the API returned", async () => {
    const screen = await renderSection();
    await screen.findByText("Novembro de 2026");

    await fireEvent.press(screen.getByLabelText("Próximo mês"));
    expect(await screen.findByText("Dezembro de 2026")).toBeTruthy();
    expect(mockGetCalendar).toHaveBeenLastCalledWith("h1", "2026-12");

    await fireEvent.press(screen.getByLabelText("Mês anterior"));
    await fireEvent.press(screen.getByLabelText("Mês anterior"));
    expect(await screen.findByText("Outubro de 2026")).toBeTruthy();
  });

  it("offers to set a goal when the API says there is none", async () => {
    mockGetCalendar.mockRejectedValue(
      new ApiError("Not found", 404, {
        detail: "Este hábito ainda não tem meta.",
      }),
    );
    const screen = await renderSection();

    await fireEvent.press(await screen.findByText("Definir meta"));

    expect(router.push).toHaveBeenCalledWith("/habits/h1/goal");
  });

  it("hides the goal button from someone who cannot change it", async () => {
    mockGetCalendar.mockRejectedValue(
      new ApiError("Not found", 404, {
        detail: "Este hábito ainda não tem meta.",
      }),
    );
    const screen = await renderSection(false);

    expect(
      await screen.findByText("Este hábito ainda não tem meta."),
    ).toBeTruthy();
    expect(screen.queryByText("Definir meta")).toBeNull();
  });

  it("shows other errors with a retry", async () => {
    mockGetCalendar.mockRejectedValue(
      new ApiError("Not found", 404, { detail: "Hábito não encontrado." }),
    );
    const screen = await renderSection();

    expect(await screen.findByText("Hábito não encontrado.")).toBeTruthy();
    expect(screen.getByText("Tentar novamente")).toBeTruthy();
  });
});
