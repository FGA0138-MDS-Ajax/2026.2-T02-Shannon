import { Lucide } from "@react-native-vector-icons/lucide";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import useSWR from "swr";
import Button from "@/components/button";
import { Card, ErrorBanner, Loading, Section } from "@/components/ui";
import { describeGoal } from "@/config/goal-labels";
import { theme } from "@/config/theme";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { ApiError } from "@/services/api";
import { getErrorMessage } from "@/services/api-errors";
import { getHabitCalendar, statisticsKeys } from "@/services/statistics-api";
import type { CalendarDayState } from "@/services/types/statistics";
import { formatApiMonth, parseApiDate, shiftApiMonth } from "@/utils/date";

// Mesmo cabeçalho de dias do calendário da aba Check-in
const WEEKDAYS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

const STATE_LABELS: Record<CalendarDayState, string> = {
  completed: "cumprido",
  partial: "fez, mas a meta do período não fechou",
  none: "sem check-in",
  outside: "fora do período do hábito",
};

// `outside` fica de fora: é o dia apagado, sem nada a explicar
const LEGEND: CalendarDayState[] = ["completed", "partial", "none"];

const NO_GOAL = "Este hábito ainda não tem meta.";

export interface HabitCalendarSectionProps {
  habitId: string;
  /** Só o autor de um hábito ativo pode definir a meta */
  canChangeGoal: boolean;
}

// Mês do hábito, um estado por dia, calculado pela API. Só para hábito
// pessoal com meta: o de grupo dá 403 e o sem meta, 404.
export default function HabitCalendarSection({
  habitId,
  canChangeGoal,
}: HabitCalendarSectionProps) {
  // `null` até a primeira resposta: o "mês de hoje" quem decide é a API
  const [month, setMonth] = useState<string | null>(null);
  const {
    data: calendar,
    error,
    mutate,
  } = useSWR(
    statisticsKeys.calendar(habitId, month),
    () => getHabitCalendar(habitId, month ?? undefined),
    { keepPreviousData: true },
  );

  useRefreshOnFocus(mutate);

  // A navegação parte do mês devolvido, nunca da data do aparelho
  const goTo = (delta: number) => {
    if (calendar) setMonth(shiftApiMonth(calendar.month, delta));
  };

  const renderBody = () => {
    if (error && !calendar) {
      // A meta pode ter sumido entre abrir a tela e chegar aqui
      if (error instanceof ApiError && getErrorMessage(error) === NO_GOAL) {
        return (
          <>
            <Text style={styles.text}>{NO_GOAL}</Text>
            {canChangeGoal && (
              <Button
                variant="secondary"
                width="full"
                onPress={() => router.push(`/habits/${habitId}/goal`)}
              >
                Definir meta
              </Button>
            )}
          </>
        );
      }
      return (
        <ErrorBanner
          message={getErrorMessage(error)}
          onRetry={() => mutate()}
        />
      );
    }
    if (!calendar) return <Loading />;

    // Domingo primeiro, como o calendário da aba Check-in
    const blanks = parseApiDate(calendar.days[0].date).getDay();

    return (
      <Card testID="habit-calendar" style={styles.card}>
        {/* Mês à esquerda e as setas juntas à direita, como na aba Check-in */}
        <View style={styles.header}>
          <Text style={styles.month} accessibilityRole="header">
            {formatApiMonth(calendar.month)}
          </Text>
          <View style={styles.navigation}>
            <MonthButton
              icon="chevron-left"
              label="Mês anterior"
              onPress={() => goTo(-1)}
            />
            <MonthButton
              icon="chevron-right"
              label="Próximo mês"
              onPress={() => goTo(1)}
            />
          </View>
        </View>

        <Text style={styles.goal}>
          Meta: {describeGoal(calendar).toLowerCase()}
        </Text>

        <View style={styles.grid}>
          {WEEKDAYS.map((weekday) => (
            <Text key={weekday} style={styles.weekday}>
              {weekday}
            </Text>
          ))}
          {WEEKDAYS.slice(0, blanks).map((weekday) => (
            <View
              key={`blank-${weekday}`}
              testID="calendar-blank"
              style={styles.cell}
            />
          ))}
          {calendar.days.map(({ date, state }) => {
            const day = Number(date.slice(8));
            return (
              <View
                key={date}
                testID={`calendar-${date}-${state}`}
                accessibilityLabel={`Dia ${day}: ${STATE_LABELS[state]}`}
                style={styles.cell}
              >
                <View style={[styles.day, dayStyles[state]]}>
                  <Text style={[styles.dayText, dayTextStyles[state]]}>
                    {day}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.legend}>
          {LEGEND.map((state) => (
            <View key={state} style={styles.legendItem}>
              <View style={[styles.legendSwatch, dayStyles[state]]} />
              <Text style={styles.legendText}>{STATE_LABELS[state]}</Text>
            </View>
          ))}
        </View>
      </Card>
    );
  };

  return <Section title="Calendário">{renderBody()}</Section>;
}

function MonthButton({
  icon,
  label,
  onPress,
}: {
  icon: "chevron-left" | "chevron-right";
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}
    >
      <Lucide name={icon} size={18} color={theme.colors.text} />
    </Pressable>
  );
}

const dayStyles = StyleSheet.create({
  completed: { backgroundColor: theme.colors.successSoft },
  partial: { backgroundColor: theme.colors.warningSoft },
  none: { borderWidth: 1, borderColor: theme.colors.border },
  outside: {},
});

const dayTextStyles = StyleSheet.create({
  completed: { color: theme.colors.success, fontFamily: theme.font.semiBold },
  partial: { color: theme.colors.warning, fontFamily: theme.font.semiBold },
  none: { color: theme.colors.text },
  outside: { color: theme.colors.subtle },
});

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  month: {
    flexShrink: 1,
    fontFamily: theme.font.bold,
    fontSize: 20,
    letterSpacing: -0.2,
    color: theme.colors.text,
  },
  navigation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  monthButton: {
    width: 32,
    height: 32,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.gray100,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.6,
  },
  goal: {
    fontFamily: theme.font.regular,
    fontSize: 13,
    color: theme.colors.muted,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  weekday: {
    width: `${100 / 7}%`,
    textAlign: "center",
    paddingBottom: 8,
    fontFamily: theme.font.semiBold,
    fontSize: 11,
    letterSpacing: 0.5,
    color: theme.colors.muted,
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    padding: 2.5,
  },
  day: {
    flex: 1,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: {
    fontFamily: theme.font.regular,
    fontSize: 14,
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: theme.font.regular,
    fontSize: 12,
    color: theme.colors.muted,
  },
  text: {
    fontFamily: theme.font.regular,
    fontSize: 15,
    color: theme.colors.label,
  },
});
