import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Button from "@/components/button";
import { theme } from "@/config/theme";

// Peças comuns às folhas da conta (Editar conta e Trocar senha)

/** Título grande e a linha de orientação embaixo. */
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

/** Erro sem campo (rede, muitas tentativas...), no topo do formulário. */
export function FormError({ message }: { message: string }) {
  return (
    <View testID="form-error" style={styles.error} accessibilityRole="alert">
      <Text style={styles.errorTitle}>Não foi possível salvar.</Text>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

/** Cartão verde de aviso dentro da folha (ex.: o que vai acontecer). */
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
    <View testID={testID} style={styles.notice}>
      <Text style={styles.noticeTitle}>{title}</Text>
      <Text style={styles.noticeText}>{text}</Text>
    </View>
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
}: FormButtonsProps) {
  return (
    <View style={styles.buttons}>
      {saving && savingMessage && (
        <Text style={styles.savingMessage}>{savingMessage}</Text>
      )}
      <Button
        testID="form-submit"
        width="full"
        style={styles.button}
        textStyle={styles.buttonText}
        onPress={onSubmit}
        disabled={submitDisabled || saving}
        prefix={
          saving ? (
            <ActivityIndicator size="small" color={theme.colors.text} />
          ) : undefined
        }
      >
        {saving ? "Salvando..." : submitLabel}
      </Button>
      <Button
        testID="form-cancel"
        variant="outline"
        width="full"
        style={[styles.button, styles.cancel]}
        textStyle={styles.buttonText}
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
    gap: 6,
    marginBottom: 20,
  },
  title: {
    fontFamily: theme.font.bold,
    fontSize: 26,
    color: theme.colors.text,
  },
  subtitle: {
    fontFamily: theme.font.regular,
    fontSize: 13,
    color: theme.colors.muted,
  },
  error: {
    gap: 6,
    padding: 14,
    marginBottom: 16,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.dangerSoft,
  },
  errorTitle: {
    fontFamily: theme.font.semiBold,
    fontSize: 14,
    color: theme.colors.danger,
  },
  errorText: {
    fontFamily: theme.font.regular,
    fontSize: 12,
    lineHeight: 17,
    color: theme.colors.danger,
  },
  notice: {
    gap: 8,
    padding: 16,
    marginBottom: 20,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.successSoft,
  },
  noticeTitle: {
    fontFamily: theme.font.semiBold,
    fontSize: 15,
    color: theme.colors.text,
  },
  noticeText: {
    fontFamily: theme.font.regular,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.textSecondary,
  },
  buttons: {
    gap: 10,
    marginTop: 4,
  },
  savingMessage: {
    marginBottom: 6,
    fontFamily: theme.font.regular,
    fontSize: 12,
    color: theme.colors.muted,
  },
  button: {
    paddingVertical: 14,
  },
  buttonText: {
    fontFamily: theme.font.semiBold,
    fontSize: 14,
    color: theme.colors.text,
  },
  cancel: {
    backgroundColor: "transparent",
  },
});
