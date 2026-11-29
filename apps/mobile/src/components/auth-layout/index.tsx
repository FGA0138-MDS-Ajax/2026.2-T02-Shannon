import { Lucide } from "@react-native-vector-icons/lucide";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import BrandHero from "@/components/brand-hero";
import Button from "@/components/button";
import Logo from "@/components/logo";
import { ErrorBanner, Screen } from "@/components/ui";
import { theme } from "@/config/theme";
import { useBreakpoint } from "@/hooks/useBreakpoint";

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  error: string | null;
  children: ReactNode;
  submitLabel: string;
  submittingLabel: string;
  submitting: boolean;
  onSubmit: () => void;
  footer: { text: string; linkLabel: string; onPress: () => void };
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/welcome");
}

export default function AuthLayout({
  title,
  subtitle,
  error,
  children,
  submitLabel,
  submittingLabel,
  submitting,
  onSubmit,
  footer,
}: AuthLayoutProps) {
  const { isTablet: isWide } = useBreakpoint();

  const actions = (
    <View style={styles.actions}>
      <Button width="full" onPress={onSubmit} disabled={submitting}>
        {submitting ? submittingLabel : submitLabel}
      </Button>

      <Pressable
        onPress={footer.onPress}
        accessibilityRole="link"
        style={styles.footerLink}
      >
        <Text style={styles.footerText}>
          {footer.text}{" "}
          <Text style={styles.footerLinkText}>{footer.linkLabel}</Text>
        </Text>
      </Pressable>
    </View>
  );

  const form = (
    <Screen keyboardAvoiding>
      {/* A tela de boas-vindas, por baixo, deixa a barra clara */}
      <StatusBar style="dark" />

      <Pressable
        testID="back-button"
        onPress={goBack}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        hitSlop={12}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Lucide name="chevron-left" size={26} color={theme.colors.text} />
      </Pressable>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          isWide && styles.scrollContentWide,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        fadingEdgeLength={24}
      >
        <View style={styles.header}>
          {/* Em tela larga a marca já está no painel escuro ao lado */}
          {!isWide && (
            <View style={styles.logoTile}>
              <Logo size={52} variant="cream" />
            </View>
          )}
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {error && <ErrorBanner message={error} />}

        <View style={styles.fields}>{children}</View>
        {actions}
      </ScrollView>
    </Screen>
  );

  if (!isWide) return form;

  return (
    <View style={styles.wide}>
      <View style={styles.wideHero}>
        <BrandHero large />
      </View>
      <View style={styles.widePanel}>{form}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    marginLeft: -6,
  },
  pressed: {
    opacity: 0.6,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingBottom: 8,
  },
  scrollContentWide: {
    paddingVertical: 32,
  },
  wide: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: theme.colors.hero,
  },
  wideHero: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing.screen,
  },
  widePanel: {
    flex: 1,
    maxWidth: 560,
    overflow: "hidden",
    borderTopLeftRadius: theme.radius.xl,
    borderBottomLeftRadius: theme.radius.xl,
  },
  header: {
    alignItems: "center",
    marginTop: 8,
    marginBottom: 24,
  },
  logoTile: {
    width: 76,
    height: 76,
    borderRadius: theme.radius.xl,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
    marginBottom: 18,
  },
  title: {
    fontFamily: theme.font.bold,
    fontSize: 26,
    color: theme.colors.text,
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    maxWidth: 320,
    fontFamily: theme.font.regular,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.muted,
    textAlign: "center",
  },
  fields: {
    marginTop: 4,
  },
  actions: {
    marginTop: 12,
    alignItems: "center",
  },
  footerLink: {
    marginTop: 12,
    paddingVertical: 8,
  },
  footerText: {
    fontFamily: theme.font.regular,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  footerLinkText: {
    fontFamily: theme.font.semiBold,
    color: theme.colors.primary,
  },
});
