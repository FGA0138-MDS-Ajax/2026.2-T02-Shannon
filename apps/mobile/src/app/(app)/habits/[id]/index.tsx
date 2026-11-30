import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet } from "react-native";
import useSWR, { useSWRConfig } from "swr";
import Button from "@/components/button";
import HabitActions from "@/components/habit-detail/habit-actions";
import HabitCalendarSection from "@/components/habit-detail/habit-calendar-section";
import HabitCheckInsSection from "@/components/habit-detail/habit-check-ins-section";
import HabitGoalSection from "@/components/habit-detail/habit-goal-section";
import HabitHero from "@/components/habit-detail/habit-hero";
import HabitStatsSection from "@/components/habit-detail/habit-stats-section";
import { HeroLayout, HeroTopBar, QueryState } from "@/components/ui";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { useSession } from "@/hooks/useSession";
import { request } from "@/services/api";
import { habitKeys } from "@/services/habits-api";
import type { Habit } from "@/services/types/habits";

export default function HabitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const { mutate: globalMutate } = useSWRConfig();
  const {
    data: habit,
    error,
    mutate: refreshHabit,
  } = useSWR<Habit>(habitKeys.detail(id), request);

  useRefreshOnFocus(refreshHabit);
  usePageTitle(habit?.name);

  const handleFinished = (updated: Habit) => {
    refreshHabit(updated, { revalidate: false });
    // O progresso passa a "encerrado"
    globalMutate(habitKeys.progress(id));
  };

  const renderContent = (habit: Habit) => {
    const isFinished = habit.status === "finished";
    const isAuthor = habit.author_user_id === user?.id;

    return (
      <>
        <HabitGoalSection
          habit={habit}
          canChangeGoal={isAuthor && !isFinished}
        />
        {/* As estatísticas da API são só de hábito pessoal (o de grupo dá 403) */}
        {!habit.group && <HabitStatsSection habitId={habit.id} />}
        {/* Sem meta o calendário não existe (404); a seção da meta já convida */}
        {!habit.group && habit.goal && (
          <HabitCalendarSection
            habitId={habit.id}
            canChangeGoal={isAuthor && !isFinished}
          />
        )}
        <HabitCheckInsSection habitId={habit.id} />

        {isAuthor && <HabitActions habit={habit} onFinished={handleFinished} />}
      </>
    );
  };

  return (
    <HeroLayout
      testID="habit-detail-screen"
      bottomInset
      // Voltar e o nome do hábito presos no topo, como na tela do grupo
      header={<HeroTopBar title={habit?.name} />}
      hero={
        habit && (
          <HabitHero habit={habit}>
            {/* Hábito de grupo só é gerenciado pela tela do grupo */}
            {habit.group && (
              <Button
                testID="open-group-habit"
                variant="outline"
                width="full"
                style={styles.groupButton}
                onPress={() =>
                  router.push(`/groups/${habit.group?.id}/habits/${habit.id}`)
                }
              >
                Ver no grupo
              </Button>
            )}
          </HabitHero>
        )
      }
    >
      <QueryState
        data={habit}
        error={error}
        onRetry={() => refreshHabit()}
        notFoundMessage="Hábito não encontrado."
        loadingTestID="habit-detail-loading"
      >
        {renderContent}
      </QueryState>
    </HeroLayout>
  );
}

const styles = StyleSheet.create({
  groupButton: {
    marginTop: 8,
  },
});
