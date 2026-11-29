import { request, toQueryString } from "@/services/api";
import { habitKeys } from "@/services/habits-api";
import type {
  HabitCalendar,
  HabitStatistics,
  StatisticsMode,
  StatisticsParams,
  UserProfile,
  UserStatistics,
} from "@/services/types/statistics";

/**
 * Chaves do SWR do painel da Home. São listas porque juntam vários
 * parâmetros (filtros, ids dos hábitos) numa chave só.
 */
const USER_STATISTICS = "/user/statistics";
const HABITS_CHECK_INS = "/habits/check-ins";

export const statisticsKeys = {
  user: (mode: StatisticsMode, days: number) =>
    [USER_STATISTICS, mode, days] as const,
  // Começa por USER_STATISTICS para o isHomeDataKey recarregar depois de um
  // check-in (o total e a sequência mudam)
  profile: () => [USER_STATISTICS, "profile"] as const,
  habit: (habitId: string, days: number) =>
    [`${USER_STATISTICS}/habits/${habitId}`, days] as const,
  // `null` = o mês de hoje, que só a API sabe qual é (fuso de São Paulo)
  calendar: (habitId: string, month: string | null) =>
    [`${USER_STATISTICS}/habits/${habitId}/calendar`, month] as const,
  // Histórico de check-ins de vários hábitos, buscado de uma vez
  habitsCheckIns: (habitIds: string[]) =>
    [HABITS_CHECK_INS, ...habitIds] as const,
};

/**
 * Chaves com dados da Home. Depois de um check-in, recarregue-as com
 * `mutate(isHomeDataKey)` para o painel atualizar na hora.
 */
export function isHomeDataKey(key: unknown): boolean {
  if (key === habitKeys.list()) return true;
  return (
    Array.isArray(key) &&
    (key[0] === USER_STATISTICS || key[0] === HABITS_CHECK_INS)
  );
}

export function getUserStatistics({
  mode,
  days,
}: StatisticsParams = {}): Promise<UserStatistics> {
  return request<UserStatistics>(
    `${USER_STATISTICS}${toQueryString({ mode, days })}`,
  );
}

/** Números de um hábito pessoal. Em hábito de grupo a API responde 403. */
export function getHabitStatistics(
  habitId: string,
  { mode, days }: StatisticsParams = {},
): Promise<HabitStatistics> {
  return request<HabitStatistics>(
    `${USER_STATISTICS}/habits/${habitId}${toQueryString({ mode, days })}`,
  );
}

/**
 * Calendário de um mês (`"AAAA-MM"`). Sem `month`, a API usa o mês de hoje em
 * São Paulo. Hábito sem meta responde 404 `Este hábito ainda não tem meta.`.
 */
export function getHabitCalendar(
  habitId: string,
  month?: string,
): Promise<HabitCalendar> {
  return request<HabitCalendar>(
    `${USER_STATISTICS}/habits/${habitId}/calendar${toQueryString({ month })}`,
  );
}

/** Resumo da aba Usuário. Só devolve o perfil de quem está logado. */
export function getProfile(): Promise<UserProfile> {
  return request<UserProfile>(`${USER_STATISTICS}/profile`);
}
