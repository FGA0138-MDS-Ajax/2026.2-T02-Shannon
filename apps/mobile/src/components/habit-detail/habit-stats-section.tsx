import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import useSWR from "swr";
import { CheckInBars } from "@/components/statistics/checkins-chart";
import { formatPercent, NO_DATA_LABEL } from "@/components/statistics/format";
import { CheckInsCard } from "@/components/statistics/summary-cards";
import {
  Card,
  type ChipOption,
  ErrorBanner,
  FilterChips,
  Loading,
  ProgressBar,
  Section,
  StatTile,
} from "@/components/ui";
import { theme } from "@/config/theme";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { getErrorMessage } from "@/services/api-errors";
import { getHabitStatistics, statisticsKeys } from "@/services/statistics-api";
import type { HabitStatistics } from "@/services/types/statistics";
import { formatDayMonth } from "@/utils/date";
import { plural } from "@/utils/text";

const WINDOWS: ChipOption<number>[] = [
  { value: 7, label: "7 dias" },
  { value: 30, label: "30 dias" },
  { value: 90, label: "90 dias" },
];

// Constância da meta na janela. Sem meta não há o que medir: fica o dia de hoje
function SecondTile({ stats, days }: { stats: HabitStatistics; days: number }) {
  if (!stats.progress) {
    return (
      <StatTile
        testID="habit-stats-today"
        label="Check-ins hoje"
        value={stats.check_ins.today}
        footer="Defina uma meta para ver a constância"
      />
    );
  }

  const { rate, completed_periods, total_periods } = stats.progress.consistency;
  // Sem período fechado na janela não há o que medir: "0%" pareceria fracasso
  const hasData = total_periods > 0;

  return (
    <StatTile
      testID="habit-stats-consistency"
      label={`Constância em ${plural(days, "dia", "dias")}`}
      value={hasData ? formatPercent(rate) : NO_DATA_LABEL}
      compact={!hasData}
      footer={`${completed_periods} de ${plural(total_periods, "período", "períodos")}`}
    >
      <ProgressBar ratio={hasData ? rate / 100 : 0} />
    </StatTile>
  );
}

// Números do hábito vindos da API. Só para hábito pessoal: no de grupo a
// rota responde 403, e quem decide não mostrar é a tela do hábito.
export default function HabitStatsSection({ habitId }: { habitId: string }) {
  const [days, setDays] = useState(30);
  const {
    data: stats,
    error,
    mutate,
  } = useSWR(
    statisticsKeys.habit(habitId, days),
    () => getHabitStatistics(habitId, { days }),
    // Trocar o intervalo mantém os números antigos até chegarem os novos
    { keepPreviousData: true },
  );

  // Check-ins e metas mudam em outras telas: recarrega ao voltar
  useRefreshOnFocus(mutate);

  const renderBody = () => {
    if (error && !stats) {
      return (
        <ErrorBanner
          message={getErrorMessage(error)}
          onRetry={() => mutate()}
        />
      );
    }
    if (!stats?.check_ins || !stats.series) return <Loading />;

    const { series } = stats;
    return (
      <>
        <View style={styles.row}>
          <CheckInsCard data={stats} />
          <SecondTile stats={stats} days={days} />
        </View>

        <Card testID="habit-stats-chart" style={styles.chart}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Check-ins por dia</Text>
            <Text style={styles.muted}>
              {plural(stats.check_ins.total, "check-in", "check-ins")} no total
            </Text>
          </View>
          <CheckInBars points={series.points} />
          <Text style={styles.muted}>
            {formatDayMonth(series.start)} a {formatDayMonth(series.end)}
          </Text>
        </Card>
      </>
    );
  };

  return (
    <Section title="Estatísticas">
      <FilterChips
        options={WINDOWS}
        value={days}
        onChange={setDays}
        testIDPrefix="habit-stats-days"
      />
      {renderBody()}
    </Section>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 12,
  },
  chart: {
    gap: 12,
  },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  chartTitle: {
    fontFamily: theme.font.semiBold,
    fontSize: 15,
    color: theme.colors.text,
  },
  muted: {
    fontFamily: theme.font.regular,
    fontSize: 12,
    color: theme.colors.muted,
  },
});
