import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Badge } from "@/components/ui";
import { habitCategoryLabels } from "@/config/habit-categories";
import { theme } from "@/config/theme";
import type { Habit } from "@/services/types/habits";
import { formatDate, parseApiDate } from "@/utils/date";

const formatApiDate = (value: string) => formatDate(parseApiDate(value));

/** Grupo do hábito, ou se o hábito pessoal é público ou privado */
function describeOwner(habit: Habit): string {
  if (habit.group) return `Grupo ${habit.group.name}`;
  return habit.is_public ? "Público" : "Privado";
}

export interface HabitHeroProps {
  habit: Habit;
  /** Conteúdo no fim do cabeçalho (ex.: botão "Ver no grupo") */
  children?: ReactNode;
}

// Parte escura do detalhe do hábito: situação, descrição e datas. O nome fica
// na barra do topo (HeroTopBar), como na tela do grupo.
export default function HabitHero({ habit, children }: HabitHeroProps) {
  const isFinished = habit.status === "finished";
  const rows = [
    { label: "Criado em", value: formatApiDate(habit.created_at) },
    habit.target_end_date
      ? {
          label: "Data final prevista",
          value: formatApiDate(habit.target_end_date),
        }
      : null,
    habit.finished_at
      ? { label: "Encerrado em", value: formatApiDate(habit.finished_at) }
      : null,
  ].filter((row) => row !== null);

  return (
    <View testID="habit-hero" style={styles.container}>
      <View style={styles.summary}>
        <Badge
          label={isFinished ? "Encerrado" : "Ativo"}
          tone={isFinished ? "neutral" : "primary"}
        />
        <Text style={styles.details}>
          {habitCategoryLabels[habit.category]} · {describeOwner(habit)}
        </Text>
      </View>

      {habit.description && (
        <View style={styles.description}>
          <Text style={styles.descriptionLabel}>Descrição</Text>
          <Text style={styles.descriptionText}>{habit.description}</Text>
        </View>
      )}

      <View style={styles.info}>
        {rows.map((row) => (
          // Rótulo e valor lidos juntos pelo leitor de tela
          <View
            key={row.label}
            style={styles.infoRow}
            accessible
            accessibilityLabel={`${row.label}: ${row.value}`}
          >
            <Text style={styles.infoLabel}>{row.label}</Text>
            <Text style={styles.infoValue}>{row.value}</Text>
          </View>
        ))}
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // Mesmas margens do cabeçalho do grupo
  container: {
    paddingHorizontal: theme.spacing.screen,
    paddingBottom: 28,
    gap: 16,
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  details: {
    flexShrink: 1,
    fontFamily: theme.font.regular,
    fontSize: 13,
    color: theme.colors.onHeroMuted,
  },
  description: {
    gap: 6,
  },
  descriptionLabel: {
    fontFamily: theme.font.semiBold,
    fontSize: 13,
    color: theme.colors.onHero,
  },
  descriptionText: {
    fontFamily: theme.font.regular,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.onHero,
  },
  // Mesmo bloco elevado dos números sobre o escuro (StatTile `onHero`)
  info: {
    backgroundColor: theme.colors.heroRaised,
    borderRadius: theme.radius.lg,
    padding: 14,
    gap: 10,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  infoLabel: {
    flex: 1,
    fontFamily: theme.font.regular,
    fontSize: 13,
    color: theme.colors.onHeroMuted,
  },
  infoValue: {
    flex: 1,
    textAlign: "right",
    fontFamily: theme.font.medium,
    fontSize: 13,
    color: theme.colors.onHero,
  },
});
