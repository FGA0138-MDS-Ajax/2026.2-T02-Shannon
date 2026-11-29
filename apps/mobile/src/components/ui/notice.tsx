import {
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { theme } from "@/config/theme";
import { type BadgeTone, badgeTones } from "./badge";

export interface NoticeProps {
  title: string;
  text: string;
  /** Mesma escala do Badge: "success" para confirmação, "warning" para risco */
  tone?: BadgeTone;
  /** Algo que acabou de acontecer: o leitor de tela anuncia */
  announce?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// Quadro de aviso com título e uma frase (ex.: "Conta atualizada")
export function Notice({
  title,
  text,
  tone = "success",
  announce = false,
  style,
  testID,
}: NoticeProps) {
  const colors = badgeTones[tone];
  return (
    <View
      testID={testID}
      accessibilityRole={announce ? "alert" : undefined}
      style={[styles.notice, { backgroundColor: colors.background }, style]}
    >
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: theme.radius.md,
  },
  title: {
    fontFamily: theme.font.semiBold,
    fontSize: 15,
  },
  text: {
    fontFamily: theme.font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
});
