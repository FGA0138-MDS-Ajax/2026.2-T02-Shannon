import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, ErrorBanner, Section, StatTile } from "@/components/ui";
import { theme } from "@/config/theme";
import type { UserProfile } from "@/services/types/statistics";

export interface ProfileSummaryProps {
  profile: UserProfile | undefined;
  status: "loading" | "error" | "success";
  onRetry: () => void;
}

// Frase do cartão de baixo, conforme o momento da pessoa
const MESSAGES = {
  loading: {
    title: "Seu ritmo está chegando.",
    text: "Estamos buscando suas sequências e seu total de check-ins.",
  },
  empty: {
    title: "Todo começo conta.",
    text: "Seu primeiro check-in começa uma história. Vamos dar o primeiro passo?",
  },
  active: {
    title: "Continue no seu ritmo.",
    text: "Pequenas ações, repetidas todos os dias, constroem grandes mudanças.",
  },
};

// Os três números, na ordem da tela. O carregando usa os mesmos rótulos.
const TILES = [
  {
    key: "current",
    testID: "profile-current-streak",
    label: "Sequência atual",
    footer: "dias",
    highlighted: true,
    value: (profile: UserProfile) => profile.activity_streak.current,
  },
  {
    key: "best",
    testID: "profile-best-streak",
    label: "Melhor sequência",
    footer: "dias",
    highlighted: false,
    value: (profile: UserProfile) => profile.activity_streak.best,
  },
  {
    key: "total",
    testID: "profile-check-ins-total",
    label: "Total de check-ins",
    footer: "desde que você começou",
    highlighted: false,
    value: (profile: UserProfile) => profile.check_ins_total,
  },
] as const;

/** "Seu progresso": as duas sequências e o total, com carregando e erro. */
export function ProfileSummary({
  profile,
  status,
  onRetry,
}: ProfileSummaryProps) {
  return (
    <Section testID="profile-summary" title="Seu progresso" style={styles.first}>
      {status === "error" && (
        <ErrorBanner
          testID="profile-summary-error"
          message="Não foi possível carregar seu resumo."
          onRetry={onRetry}
        />
      )}
      {status === "loading" && <SummaryLoading />}
      {status === "success" && profile && <SummaryNumbers profile={profile} />}
    </Section>
  );
}

function SummaryNumbers({ profile }: { profile: UserProfile }) {
  // Conta nova: zeros com mensagem de começo, nunca cara de erro
  const message =
    profile.check_ins_total === 0 ? MESSAGES.empty : MESSAGES.active;

  return (
    <>
      <Text style={styles.subtitle}>Um check-in de cada vez.</Text>
      <TileGrid
        renderTile={(tile) => (
          <StatTile
            key={tile.key}
            testID={tile.testID}
            label={tile.label}
            value={tile.value(profile)}
            footer={tile.footer}
            highlighted={tile.highlighted}
          />
        )}
      />
      <MessageCard {...message} />
    </>
  );
}

// Os mesmos cartões, com blocos no lugar dos números
function SummaryLoading() {
  return (
    <View
      style={styles.loading}
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando resumo"
    >
      <Text style={styles.subtitle}>Preparando seu resumo...</Text>
      <TileGrid
        renderTile={(tile) => (
          <StatTile
            key={tile.key}
            label={tile.label}
            highlighted={tile.highlighted}
          >
            <View
              style={[styles.block, tile.highlighted && styles.blockOnPrimary]}
            />
            <View
              style={[
                styles.blockSmall,
                tile.highlighted && styles.blockOnPrimary,
              ]}
            />
          </StatTile>
        )}
      />
      <MessageCard {...MESSAGES.loading} />
    </View>
  );
}

// Duas sequências lado a lado e o total na linha inteira, como as outras
// telas de estatísticas (tiles em linhas de 2)
function TileGrid({
  renderTile,
}: {
  renderTile: (tile: (typeof TILES)[number]) => ReactNode;
}) {
  const [current, best, total] = TILES;
  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        {renderTile(current)}
        {renderTile(best)}
      </View>
      <View style={styles.row}>{renderTile(total)}</View>
    </View>
  );
}

function MessageCard({ title, text }: { title: string; text: string }) {
  return (
    <Card style={styles.message}>
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={styles.messageText}>{text}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  // Primeira seção da folha: encosta no topo, como nas outras telas
  first: {
    marginTop: 0,
  },
  subtitle: {
    fontFamily: theme.font.regular,
    fontSize: 14,
    color: theme.colors.muted,
  },
  loading: {
    gap: 12,
  },
  grid: {
    gap: 12,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  block: {
    height: 28,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.gray200,
  },
  blockSmall: {
    width: "70%",
    height: 10,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.gray200,
  },
  // Bloco do cartão laranja: um laranja mais escuro, em vez do cinza
  blockOnPrimary: {
    backgroundColor: theme.colors.primaryDark,
  },
  message: {
    gap: 4,
  },
  messageTitle: {
    fontFamily: theme.font.semiBold,
    fontSize: 16,
    color: theme.colors.text,
  },
  messageText: {
    fontFamily: theme.font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.muted,
  },
});
