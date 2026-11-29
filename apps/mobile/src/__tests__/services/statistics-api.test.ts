import { API_URL } from "@/services/api";
import {
  getHabitCalendar,
  getHabitStatistics,
  getProfile,
  getUserStatistics,
  statisticsKeys,
} from "@/services/statistics-api";
import type { StatisticsParams } from "@/services/types/statistics";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async () =>
    JSON.stringify({ accessToken: "acc", refreshToken: "ref", exp: 1 }),
  ),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const mockFetch = jest.fn();
global.fetch = mockFetch;

function requestedUrl(): string {
  return mockFetch.mock.calls[0][0].replace(API_URL, "");
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFetch.mockResolvedValue({
    ok: true,
    status: 200,
    json: jest.fn().mockResolvedValue({}),
  });
});

describe("getUserStatistics", () => {
  it("uses the API defaults when no filter is given", async () => {
    await getUserStatistics();

    expect(requestedUrl()).toBe("/user/statistics");
  });

  it("sends mode and days", async () => {
    await getUserStatistics({ mode: "rolling", days: 7 });

    expect(requestedUrl()).toBe("/user/statistics?mode=rolling&days=7");
  });

  it("does not send params outside the contract", async () => {
    await getUserStatistics({
      days: 30,
      user_id: "outra-pessoa",
    } as StatisticsParams);

    expect(requestedUrl()).toBe("/user/statistics?days=30");
  });

  it("sends the access token", async () => {
    await getUserStatistics();

    const [, init] = mockFetch.mock.calls[0];
    expect(init.headers.Authorization).toBe("Bearer acc");
  });
});

describe("getHabitStatistics", () => {
  it("asks for one habit with the chosen window", async () => {
    await getHabitStatistics("h1", { days: 90 });

    expect(requestedUrl()).toBe("/user/statistics/habits/h1?days=90");
  });

  it("sends mode and days", async () => {
    await getHabitStatistics("h1", { mode: "rolling", days: 7 });

    expect(requestedUrl()).toBe(
      "/user/statistics/habits/h1?mode=rolling&days=7",
    );
  });

  it("uses the API defaults when no filter is given", async () => {
    await getHabitStatistics("h1");

    expect(requestedUrl()).toBe("/user/statistics/habits/h1");
  });
});

describe("getHabitCalendar", () => {
  it("lets the API pick the current month when none is given", async () => {
    await getHabitCalendar("h1");

    expect(requestedUrl()).toBe("/user/statistics/habits/h1/calendar");
  });

  it("asks for the chosen month", async () => {
    await getHabitCalendar("h1", "2026-10");

    expect(requestedUrl()).toBe(
      "/user/statistics/habits/h1/calendar?month=2026-10",
    );
  });
});

describe("statisticsKeys", () => {
  it("keys habit statistics by habit and window", () => {
    expect(statisticsKeys.habit("h1", 7)).toEqual([
      "/user/statistics/habits/h1",
      7,
    ]);
  });

  it("keys the calendar by habit and month, `null` for the current month", () => {
    expect(statisticsKeys.calendar("h1", null)).toEqual([
      "/user/statistics/habits/h1/calendar",
      null,
    ]);
    expect(statisticsKeys.calendar("h1", "2026-10")).toEqual([
      "/user/statistics/habits/h1/calendar",
      "2026-10",
    ]);
  });
});

describe("getProfile", () => {
  it("asks for the logged user's profile", async () => {
    await getProfile();

    expect(requestedUrl()).toBe("/user/statistics/profile");
  });
});
