import { StyleSheet, Text, View } from "react-native";
import { Avatar } from "@/components/ui";
import { theme } from "@/config/theme";
import type { UserPublic } from "@/services/types/auth";

const AVATAR_SIZE = 80;

// Cabeçalho escuro da aba Usuário. Vem da sessão, não do /profile: aparece
// na hora, mesmo enquanto o resumo carrega ou se ele falhar.
export function ProfileHero({ user }: { user: UserPublic }) {
  return (
    <View testID="profile-hero" style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        Usuário
      </Text>

      <View style={styles.identity}>
        <Avatar
          name={user.name}
          size={AVATAR_SIZE}
          color={theme.colors.primary}
          initialColor={theme.colors.hero}
        />
        <View style={styles.names}>
          <Text style={styles.name} numberOfLines={2}>
            {user.name}
          </Text>
          <Text style={styles.username} numberOfLines={1}>
            @{user.username}
          </Text>
        </View>
      </View>

      <Text style={styles.emailLabel}>E-MAIL</Text>
      <Text style={styles.email} numberOfLines={1}>
        {user.email}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: theme.spacing.screen,
    paddingTop: 20,
    paddingBottom: 48,
  },
  title: {
    fontFamily: theme.font.bold,
    fontSize: 30,
    color: theme.colors.onHero,
  },
  identity: {
    marginTop: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  names: {
    flex: 1,
    gap: 6,
  },
  name: {
    fontFamily: theme.font.bold,
    fontSize: 24,
    color: theme.colors.onHero,
  },
  username: {
    fontFamily: theme.font.regular,
    fontSize: 14,
    color: theme.colors.onHeroMuted,
  },
  emailLabel: {
    marginTop: 32,
    fontFamily: theme.font.medium,
    fontSize: 10,
    letterSpacing: 0.5,
    color: theme.colors.onHeroMuted,
  },
  email: {
    marginTop: 6,
    fontFamily: theme.font.regular,
    fontSize: 15,
    color: theme.colors.onHero,
  },
});
