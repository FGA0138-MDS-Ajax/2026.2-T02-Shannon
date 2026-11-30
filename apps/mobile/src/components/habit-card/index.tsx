import { Lucide } from "@react-native-vector-icons/lucide";
import { StyleSheet, Text, View } from "react-native";
import { Badge, type BadgeTone, Card, ProgressBar } from "@/components/ui";
import {
  currentPeriodPhrases,
  describeGoal,
  describeProgressStatus,
} from "@/config/goal-labels";
import {
  habitCategoryIcons,
  habitCategoryLabels,
} from "@/config/habit-categories";
import { theme } from "@/config/theme";
import type {
  Habit,
  HabitProgress,
  ProgressStatus,
} from "@/services/types/habits";

export interface HabitCardProps {
  /** `progress` vem em GET /habits; sem meta, fica `null` */
  habit: Habit & { progress?: HabitProgress | null };
  onPress?: () => void;
}

// Hábito de grupo mostra o grupo; o pessoal, se é público ou privado
function describeOwner(habit: Habit): string {
  if (habit.group) return `Grupo ${habit.group.name}`;
  return habit.is_public ? "Público" : "Privado";
}

// Tom da etiqueta de situação: o mesmo das etiquetas do resto do app
const statusTones: Record<ProgressStatus, BadgeTone> = {
  completed: "success",
  in_progress: "neutral",
  at_risk: "warning",
  failed: "danger",
  ended: "neutral",
};

// Card da lista de hábitos, no mesmo desenho do card de hábito da Home
export default function HabitCard({ habit, onPress }: HabitCardProps) {
  const isFinished = habit.status === "finished";

  return (
    <Card testID="habit-card" onPress={onPress} style={styles.card}>
      <View style={styles.titleRow}>
        <View style={styles.icon}>
          <Lucide
            name={habitCategoryIcons[habit.category]}
            size={16}
            color={theme.colors.primaryDark}
          />
        </View>
        <Text style={styles.name} numberOfLines={2}>
          {habit.name}
        </Text>
        {isFinished && <Badge label="Encerrado" />}
      </View>
      <Text style={styles.details}>
        {habitCategoryLabels[habit.category]} · {describeOwner(habit)}
      </Text>

      {habit.progress ? (
        <HabitProgressSummary progress={habit.progress} />
      ) : (
        <Text style={habit.goal ? styles.goalSummary : styles.noGoal}>
          {habit.goal
            ? describeGoal(habit.goal)
            : // Hábito criado antes das metas: a API manda goal null
              "Sem meta · toque para definir"}
        </Text>
      )}
    </Card>
  );
}

function HabitProgressSummary({ progress }: { progress: HabitProgress }) {
  const { done, target_count } = progress.current_period;

  return (
    <View testID="habit-progress" style={styles.progress}>
      <View style={styles.progressHeader}>
        <Text style={styles.progressCount}>
          {done} de {target_count} {currentPeriodPhrases[progress.goal.period]}
        </Text>
        <Text style={styles.goalRule}>{describeGoal(progress.goal)}</Text>
      </View>

      {/* `done` pode passar da meta; a barra para em 100% */}
      <ProgressBar
        ratio={target_count > 0 ? done / target_count : 0}
        tone={progress.status === "completed" ? "success" : "primary"}
      />

      <View style={styles.status}>
        <Badge
          label={describeProgressStatus(progress)}
          tone={statusTones[progress.status]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 6,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: theme.colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    flex: 1,
    fontFamily: theme.font.semiBold,
    fontSize: 15,
    color: theme.colors.text,
  },
  details: {
    fontFamily: theme.font.regular,
    fontSize: 13,
    color: theme.colors.muted,
  },
  progress: {
    marginTop: 6,
    gap: 8,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  progressCount: {
    fontFamily: theme.font.medium,
    fontSize: 13,
    color: theme.colors.text,
  },
  goalRule: {
    flexShrink: 1,
    textAlign: "right",
    fontFamily: theme.font.regular,
    fontSize: 12,
    color: theme.colors.muted,
  },
  status: {
    alignItems: "flex-start",
  },
  goalSummary: {
    marginTop: 6,
    fontFamily: theme.font.regular,
    fontSize: 13,
    color: theme.colors.muted,
  },
  noGoal: {
    marginTop: 6,
    fontFamily: theme.font.regular,
    fontSize: 13,
    fontStyle: "italic",
    color: theme.colors.muted,
  },
});
