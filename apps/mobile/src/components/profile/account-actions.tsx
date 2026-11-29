import { Lucide } from "@react-native-vector-icons/lucide";
import { StyleSheet, Text, View } from "react-native";
import Button from "@/components/button";
import { Card } from "@/components/ui";
import { theme } from "@/config/theme";

export interface AccountActionsProps {
  onEditAccount?: () => void;
  onChangePassword?: () => void;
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
    <View style={styles.container}>
      <Text style={styles.title}>Sua conta</Text>
      <LinkRow
        testID="edit-account-button"
        label="Editar conta"
        onPress={onEditAccount}
      />
      <LinkRow
        testID="change-password-button"
        label="Trocar senha"
        onPress={onChangePassword}
      />
      <Button
        testID="logout-button"
        variant="outline"
        width="full"
        style={styles.logout}
        textStyle={styles.logoutText}
        onPress={onSignOut}
        disabled={signingOut}
      >
        Sair
      </Button>
    </View>
  );
}

function LinkRow({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress?: () => void;
  testID: string;
}) {
  return (
    <Card testID={testID} onPress={onPress} accessibilityLabel={label}>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Lucide name="chevron-right" size={18} color={theme.colors.text} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 28,
    gap: 8,
  },
  title: {
    marginBottom: 4,
    fontFamily: theme.font.medium,
    fontSize: 12,
    color: theme.colors.text,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  rowLabel: {
    fontFamily: theme.font.medium,
    fontSize: 14,
    color: theme.colors.text,
  },
  logout: {
    marginTop: 16,
    paddingVertical: 14,
    backgroundColor: "transparent",
  },
  logoutText: {
    fontSize: 14,
    color: theme.colors.text,
  },
});
