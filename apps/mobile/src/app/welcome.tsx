import { Lucide } from "@react-native-vector-icons/lucide";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandHero from "@/components/brand-hero";
import Button from "@/components/button";
import { theme } from "@/config/theme";
import { useBreakpoint } from "@/hooks/useBreakpoint";

type IconName = ComponentProps<typeof Lucide>["name"];

const FEATURES: { icon: IconName; title: string; description: string }[] = [
  {
    icon: "calendar-check",
    title: "Hábitos do dia a dia",
    description: "Registre cada check-in e veja sua sequência crescer.",
  },
  {
    icon: "users",
    title: "Junto com seus amigos",
    description: "Crie grupos e acompanhe o progresso coletivo.",
  },
  {
    icon: "trending-up",
    title: "Metas e estatísticas",
    description: "Defina metas e acompanhe sua evolução mês a mês.",
  },
];

export default function Welcome() {
  const { isTablet: isWide } = useBreakpoint();

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, isWide && styles.containerWide]}
    >
      {/* Login e cadastro voltam a barra escura por cima desta */}
      <StatusBar style="light" />

      <View style={styles.hero}>
        <BrandHero large={isWide} />
      </View>

      <SafeAreaView
        edges={["bottom"]}
        style={[styles.sheet, isWide && styles.sheetWide]}
      >
        <View style={styles.column}>
          {isWide && (
            <View style={styles.panelHeader}>
              <Text style={styles.panelTitle}>Boas-vindas!</Text>
              <Text style={styles.panelSubtitle}>
                Tudo o que você precisa para criar uma rotina que dura.
              </Text>
            </View>
          )}
          <View style={styles.features}>
            {FEATURES.map((feature) => (
              <View key={feature.title} style={styles.feature}>
                <View style={styles.featureIcon}>
                  <Lucide
                    name={feature.icon}
                    size={20}
                    color={theme.colors.primaryDark}
                  />
                </View>
                <View style={styles.featureText}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>
                    {feature.description}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            <Button
              variant="primary"
              width="full"
              onPress={() => router.push("/(auth)/signup")}
            >
              Criar uma conta
            </Button>
            <Button
              variant="outline"
              width="full"
              onPress={() => router.push("/(auth)/login")}
            >
              Já tenho uma conta
            </Button>
          </View>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.hero,
  },
  containerWide: {
    flexDirection: "row",
  },
  hero: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing.screen,
    paddingVertical: 32,
  },
  sheet: {
    backgroundColor: theme.colors.gray,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
  },
  // Painel da direita, da altura da janela, com o conteúdo no meio
  sheetWide: {
    flex: 1,
    maxWidth: 560,
    justifyContent: "center",
    borderTopRightRadius: 0,
    borderBottomLeftRadius: theme.radius.xl,
  },
  panelHeader: {
    marginBottom: 32,
    gap: 6,
  },
  panelTitle: {
    fontFamily: theme.font.bold,
    fontSize: 28,
    color: theme.colors.text,
  },
  panelSubtitle: {
    fontFamily: theme.font.regular,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.muted,
  },
  column: {
    width: "100%",
    maxWidth: theme.layout.form,
    alignSelf: "center",
    paddingHorizontal: theme.spacing.screen,
    paddingTop: 28,
    paddingBottom: 24,
  },
  features: {
    gap: 16,
    marginBottom: 28,
  },
  // O ícone fica na altura do título, não no meio do texto
  feature: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primarySoft,
  },
  featureText: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    fontFamily: theme.font.semiBold,
    fontSize: 15,
    color: theme.colors.text,
  },
  featureDescription: {
    fontFamily: theme.font.regular,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.muted,
  },
  actions: {
    gap: 12,
  },
});
