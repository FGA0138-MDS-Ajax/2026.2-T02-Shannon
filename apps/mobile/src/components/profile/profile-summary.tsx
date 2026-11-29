import { StyleSheet, Text, View } from "react-native";
import Button from "@/components/button";
import { StatTile } from "@/components/ui";
import { theme } from "@/config/theme";
import type { UserProfile } from "@/services/types/statistics";

export interface ProfileSummaryProps {
  profile: UserProfile | undefined;
  status: "loading" | "error" | "success";
  onRetry: () => void;
  /** Aviso depois de salvar (ex.: "Conta atualizada"), no lugar da frase */
  notice?: ProfileNotice;
}

export interface ProfileNotice {
  title: string;
  text: string;
}

// Frase do cartão verde, conforme o momento da pessoa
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

/** "Seu progresso": as duas sequências e o total, com carregando e erro. */
export function ProfileSummary({
  profile,
  status,
  onRetry,
  notice,
}: ProfileSummaryProps) {
  return (
    <View testID="profile-summary">
      <Text style={styles.title} accessibilityRole="header">
        Seu progresso
      </Text>
      <Text style={styles.subtitle}>
        {status === "loading"
          ? "Preparando seu resumo..."
          : "Um check-in de cada vez."}
      </Text>

      {status === "error" && <SummaryError onRetry={onRetry} />}
      {status === "loading" && <SummaryLoading />}
      {status === "success" && profile && (
        <SummaryNumbers profile={profile} notice={notice} />
      )}
    </View>
  );
}

function SummaryNumbers({
  profile,
  notice,
}: {
  profile: UserProfile;
  notice?: ProfileNotice;
}) {
  // Conta nova: zeros com mensagem de começo, nunca cara de erro
  const message =
    profile.check_ins_total === 0 ? MESSAGES.empty : MESSAGES.active;

  return (
    <>
      <View style={styles.tiles}>
        <StatTile
          testID="profile-current-streak"
          highlighted
          label="Sequência atual"
          value={profile.activity_streak.current}
          footer="dias"
        />
        <StatTile
          testID="profile-best-streak"
          label="Melhor sequência"
          value={profile.activity_streak.best}
          footer="dias"
        />
        <StatTile
          testID="profile-check-ins-total"
          label="Total de check-ins"
          value={profile.check_ins_total}
          footer="check-ins"
        />
      </View>
      {notice ? (
        <MessageCard {...notice} highlighted />
      ) : (
        <MessageCard {...message} />
      )}
    </>
  );
}

// Os mesmos cartões, com blocos no lugar dos números
function SummaryLoading() {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando resumo"
    >
      <View style={styles.tiles}>
        {["Sequência atual", "Melhor sequência", "Total de check-ins"].map(
          (label, index) => (
            <StatTile key={label} highlighted={index === 0} label={label}>
              <View
                style={[styles.block, index === 0 && styles.blockOnPrimary]}
              />
              <View
                style={[
                  styles.blockSmall,
                  index === 0 && styles.blockOnPrimary,
                ]}
              />
            </StatTile>
          ),
        )}
      </View>
      <MessageCard {...MESSAGES.loading} />
    </View>
  );
}

function SummaryError({ onRetry }: { onRetry: () => void }) {
  return (
    <View
      testID="profile-summary-error"
      style={styles.error}
      accessibilityRole="alert"
    >
      <Text style={styles.errorTitle}>
        Não foi possível carregar seu resumo.
      </Text>
      <Text style={styles.errorText}>
        Tente novamente para ver suas sequências e seu total de check-ins.
      </Text>
      <Button testID="profile-retry" width="full" onPress={onRetry}>
        Tentar de novo
      </Button>
    </View>
  );
}

function MessageCard({
  title,
  text,
  highlighted = false,
}: ProfileNotice & { highlighted?: boolean }) {
  return (
    <View
      testID={highlighted ? "profile-notice" : undefined}
      accessibilityRole={highlighted ? "alert" : undefined}
      style={[styles.message, highlighted && styles.messageHighlighted]}
    >
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={styles.messageText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: theme.font.bold,
    fontSize: 22,
    color: theme.colors.text,
  },
  subtitle: {
    marginTop: 6,
    fontFamily: theme.font.regular,
    fontSize: 12,
    color: theme.colors.muted,
  },
  tiles: {
    marginTop: 20,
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
    marginTop: 16,
    padding: 16,
    gap: 8,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.successSoft,
  },
  // Aviso de algo que acabou de acontecer: a borda separa da frase de sempre
  messageHighlighted: {
    borderWidth: 1,
    borderColor: theme.colors.success,
  },
  messageTitle: {
    fontFamily: theme.font.semiBold,
    fontSize: 17,
    color: theme.colors.text,
  },
  messageText: {
    fontFamily: theme.font.regular,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.muted,
  },
  error: {
    marginTop: 20,
    padding: 20,
    gap: 16,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  errorTitle: {
    fontFamily: theme.font.bold,
    fontSize: 20,
    lineHeight: 28,
    color: theme.colors.text,
  },
  errorText: {
    fontFamily: theme.font.regular,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.muted,
  },
});
