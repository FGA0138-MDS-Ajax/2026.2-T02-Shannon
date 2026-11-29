import { StyleSheet, View } from "react-native";
import { ActionRow, Section } from "@/components/ui";

export interface AccountActionsProps {
  onEditAccount: () => void;
  onChangePassword: () => void;
  onSignOut: () => void;
  signingOut?: boolean;
}

/** "Sua conta": editar conta, trocar senha e sair. */
export function AccountActions({
  onEditAccount,
  onChangePassword,
  onSignOut,
  signingOut = false,
}: AccountActionsProps) {
  return (
    <Section title="Sua conta">
      <View style={styles.list}>
        <ActionRow
          testID="edit-account-button"
          icon="user-pen"
          title="Editar conta"
          description="Nome, username e e-mail"
          onPress={onEditAccount}
        />
        <ActionRow
          testID="change-password-button"
          icon="key-round"
          title="Trocar senha"
          description="Uma nova senha de acesso"
          onPress={onChangePassword}
        />
        <ActionRow
          testID="logout-button"
          icon="log-out"
          title="Sair"
          description="Encerrar a sessão neste aparelho"
          destructive
          disabled={signingOut}
          onPress={onSignOut}
        />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  // Lista de ações: mais junta que as seções, como em habit-actions
  list: {
    gap: 8,
  },
});
