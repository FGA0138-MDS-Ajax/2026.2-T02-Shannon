import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Button from "@/components/button";
import { Notice } from "@/components/ui";
import { theme } from "@/config/theme";

// Peças comuns às folhas da conta (Editar conta e Trocar senha)

/** Título da folha e a linha de orientação embaixo. */
export function SheetTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.titleBlock}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

/**
 * Erro sem campo (rede, muitas tentativas...), no topo do formulário. Mesmas
 * cores do ErrorBanner, com um título antes da mensagem.
 */
export function FormError({
  message,
  title = "Não foi possível salvar.",
}: {
  message: string;
  title?: string;
}) {
  return (
    <View testID="form-error" style={styles.error} accessibilityRole="alert">
      <Text style={styles.errorTitle}>{title}</Text>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

/** Aviso do que vai acontecer ao salvar (ex.: outros aparelhos saem). */
export function SheetNotice({
  title,
  text,
  testID,
}: {
  title: string;
  text: string;
  testID?: string;
}) {
  return (
    <Notice
      testID={testID}
      tone="warning"
      title={title}
      text={text}
      style={styles.notice}
    />
  );
}

export interface FormButtonsProps {
  submitLabel: string;
  onSubmit: () => void;
  onCancel: () => void;
  cancelLabel?: string;
  /** Desliga o salvar (ex.: nada mudou) */
  submitDisabled?: boolean;
  saving?: boolean;
  /** Frase acima dos botões enquanto salva */
  savingMessage?: string;
  /** Texto do botão enquanto salva (ex.: "Excluindo...") */
  savingLabel?: string;
  /** `danger` para ações que não têm volta, como excluir a conta */
  submitVariant?: "primary" | "danger";
}

/** Salvar (laranja) e cancelar (contorno). Salvando, os dois travam. */
export function FormButtons({
  submitLabel,
  onSubmit,
  onCancel,
  cancelLabel = "Cancelar",
  submitDisabled = false,
  saving = false,
  savingMessage,
  savingLabel = "Salvando...",
  submitVariant = "primary",
}: FormButtonsProps) {
  return (
    <View style={styles.buttons}>
      {saving && savingMessage && (
        <Text style={styles.savingMessage}>{savingMessage}</Text>
      )}
      <Button
        testID="form-submit"
        variant={submitVariant}
        width="full"
        onPress={onSubmit}
        disabled={submitDisabled || saving}
        prefix={
          saving ? (
            <ActivityIndicator
              size="small"
              color={
                submitVariant === "danger"
                  ? theme.colors.danger
                  : theme.colors.surface
              }
            />
          ) : undefined
        }
      >
        {saving ? savingLabel : submitLabel}
      </Button>
      <Button
        testID="form-cancel"
        variant="outline"
        width="full"
        onPress={onCancel}
        disabled={saving}
      >
        {cancelLabel}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  titleBlock: {
    gap: 4,
    marginBottom: 20,
  },
  // Mesmo tamanho do título das outras folhas (ex.: check-in rápido)
  title: {
    fontFamily: theme.font.bold,
    fontSize: 22,
    color: theme.colors.text,
  },
  subtitle: {
    fontFamily: theme.font.regular,
    fontSize: 14,
    color: theme.colors.muted,
  },
  error: {
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.dangerBorder,
    backgroundColor: theme.colors.dangerSoft,
  },
  errorTitle: {
    fontFamily: theme.font.semiBold,
    fontSize: 14,
    color: theme.colors.danger,
  },
  errorText: {
    fontFamily: theme.font.medium,
    fontSize: 14,
    color: theme.colors.danger,
  },
  notice: {
    marginBottom: 20,
  },
  buttons: {
    gap: 12,
    marginTop: 4,
  },
  savingMessage: {
    fontFamily: theme.font.regular,
    fontSize: 14,
    color: theme.colors.muted,
  },
});
