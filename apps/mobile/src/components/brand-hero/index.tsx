import { StyleSheet, Text, View } from "react-native";
import Logo from "@/components/logo";
import { theme } from "@/config/theme";

export interface BrandHeroProps {
  large?: boolean;
}

export default function BrandHero({ large = false }: BrandHeroProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.logoRing, large && styles.logoRingLarge]}>
        <Logo size={large ? 120 : 88} />
      </View>
      <Text style={[styles.appName, large && styles.appNameLarge]}>Habbit</Text>
      <Text style={[styles.tagline, large && styles.taglineLarge]}>
        Construa hábitos saudáveis e consistentes para transformar sua rotina.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  logoRing: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  logoRingLarge: {
    marginBottom: 28,
  },
  appName: {
    fontFamily: theme.font.bold,
    fontSize: 40,
    color: theme.colors.onHero,
    marginBottom: 10,
    textAlign: "center",
  },
  appNameLarge: {
    fontSize: 56,
    marginBottom: 14,
  },
  tagline: {
    maxWidth: 320,
    fontFamily: theme.font.regular,
    fontSize: 15,
    lineHeight: 23,
    color: theme.colors.onHeroMuted,
    textAlign: "center",
  },
  taglineLarge: {
    maxWidth: 400,
    fontSize: 18,
    lineHeight: 28,
  },
});
