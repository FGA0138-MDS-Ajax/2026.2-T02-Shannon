import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import useSWR from "swr";
import Button from "@/components/button";
import HabitCard from "@/components/habit-card";
import {
  type ChipOption,
  EmptyState,
  ErrorBanner,
  FilterChips,
  FloatingAction,
  HeroLayout,
  Loading,
} from "@/components/ui";
import { theme } from "@/config/theme";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { request } from "@/services/api";
import { getErrorMessage } from "@/services/api-errors";
import { habitKeys } from "@/services/habits-api";
import type { HabitStatus, HabitWithProgress } from "@/services/types/habits";
import { plural } from "@/utils/text";

const filters: ChipOption<HabitStatus>[] = [
  { value: "active", label: "Ativos" },
  { value: "finished", label: "Encerrados" },
];

// Espaço para o último card não ficar atrás do botão flutuante
const FLOATING_SPACE = 96;

// Quantos hábitos há no filtro escolhido, ex.: "3 hábitos ativos"
function describeCount(count: number, filter: HabitStatus): string {
  return filter === "active"
    ? plural(count, "hábito ativo", "hábitos ativos")
    : plural(count, "hábito encerrado", "hábitos encerrados");
}

export default function HabitsScreen() {
  const [filter, setFilter] = useState<HabitStatus>("active");
  const {
    data: habits,
    error,
    isLoading,
    mutate: refreshHabits,
  } = useSWR<HabitWithProgress[]>(habitKeys.list(filter), request);

  useRefreshOnFocus(refreshHabits);
  const pull = usePullToRefresh(() => refreshHabits());

  const renderContent = () => {
    if (isLoading && !habits) return <Loading testID="habits-loading" fill />;

    if (error && !habits) {
      return (
        <ErrorBanner
          message={getErrorMessage(error)}
          onRetry={() => refreshHabits()}
        />
      );
    }

    if (!habits?.length) {
      return filter === "active" ? (
        <EmptyState
          icon="rabbit"
          title="Você ainda não tem hábitos ativos. Crie o primeiro!"
        />
      ) : (
        <EmptyState icon="archive" title="Nenhum hábito encerrado." />
      );
    }

    return (
      <View style={styles.list}>
        {habits.map((habit) => (
          <HabitCard
            key={habit.id}
            habit={habit}
            onPress={() => router.push(`/habits/${habit.id}`)}
          />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <HeroLayout
        testID="habits-screen"
        hero={
          // Mesmo cabeçalho da Home e do Usuário: título e uma linha de apoio
          <View style={styles.hero}>
            <Text style={styles.title} accessibilityRole="header">
              Meus hábitos
            </Text>
            {habits && (
              <Text style={styles.subtitle}>
                {describeCount(habits.length, filter)}
              </Text>
            )}
          </View>
        }
        bottomSpace={FLOATING_SPACE}
        refreshing={pull.refreshing}
        onRefresh={pull.onRefresh}
      >
        <View style={styles.filters}>
          <FilterChips options={filters} value={filter} onChange={setFilter} />
        </View>
        {renderContent()}
      </HeroLayout>

      <FloatingAction>
        <Button
          width="full"
          onPress={() => router.push("/(app)/habits/create")}
        >
          Novo hábito
        </Button>
      </FloatingAction>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mesmo fundo do cabeçalho, para não piscar ao trocar de aba
  container: {
    flex: 1,
    backgroundColor: theme.colors.hero,
  },
  hero: {
    paddingHorizontal: theme.spacing.screen,
    paddingTop: 20,
    paddingBottom: 28,
  },
  title: {
    fontFamily: theme.font.bold,
    fontSize: 30,
    color: theme.colors.onHero,
  },
  subtitle: {
    marginTop: 4,
    fontFamily: theme.font.regular,
    fontSize: 14,
    color: theme.colors.onHeroMuted,
  },
  filters: {
    marginBottom: 16,
  },
  // Mesmo espaço entre cards da lista da Home
  list: {
    gap: 12,
  },
});
