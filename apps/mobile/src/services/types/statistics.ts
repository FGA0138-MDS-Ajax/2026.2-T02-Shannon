import type {
  GoalPeriod,
  HabitProgress,
  HabitStatus,
} from "@/services/types/habits";

export type StatisticsMode = "calendar" | "rolling";

export interface StatisticsParams {
  mode?: StatisticsMode;
  days?: number;
}

export interface CheckInsSummary {
  total: number;
  today: number;
  week: number;
  month: number;
}

// `rate` vai de 0 a 100. Com `total_periods` 0 não há dados, não é 0%.
export interface CompletionRate {
  completed_periods: number;
  total_periods: number;
  rate: number;
}

export interface HabitStatisticsItem extends HabitProgress {
  name: string;
  checked_today: boolean;
  consistency: CompletionRate;
}

export interface SeriesPoint {
  date: string;
  count: number;
}

// Um ponto por dia da janela, em ordem e com os dias zerados
export interface Series {
  start: string;
  end: string;
  points: SeriesPoint[];
}

// Dias seguidos com pelo menos um check-in: a sequência de agora e o recorde
export interface ActivityStreak {
  current: number;
  best: number;
}

// GET /user/statistics/profile: o resumo da aba Usuário. Conta nova vem com
// zeros, não com erro. Os números batem com os de GET /user/statistics.
export interface UserProfile {
  id: string;
  name: string;
  username: string;
  activity_streak: ActivityStreak;
  check_ins_total: number;
}

export interface UserStatistics {
  reference_date: string;
  timezone: string;
  mode: StatisticsMode;
  habits: { total: number; active: number; finished: number };
  check_ins: CheckInsSummary;
  completed_habits: { today: number; week: number; month: number };
  goal_completion: CompletionRate & { days: number };
  activity_streak: ActivityStreak;
  at_risk: { count: number; habit_ids: string[] };
  habit_progress: HabitStatisticsItem[];
  series: Series;
}

// GET /user/statistics/habits/{id}: só hábito pessoal (o de grupo dá 403).
// `check_ins` e `series` contam check-ins; `progress` é `null` sem meta.
export interface HabitStatistics {
  reference_date: string;
  timezone: string;
  mode: StatisticsMode;
  habit_id: string;
  name: string;
  habit_status: HabitStatus;
  check_ins: CheckInsSummary;
  series: Series;
  progress: HabitStatisticsItem | null;
}

// `outside`: antes da meta, depois do encerramento ou no futuro
export type CalendarDayState = "completed" | "partial" | "none" | "outside";

export interface CalendarDay {
  date: string;
  state: CalendarDayState;
}

// GET /user/statistics/habits/{id}/calendar: um item por dia do mês
export interface HabitCalendar {
  habit_id: string;
  month: string;
  period: GoalPeriod;
  target_count: number;
  days: CalendarDay[];
}
