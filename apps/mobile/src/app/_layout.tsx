import "./global.css";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import DocumentTitle from "@/components/document-title";
import SWR from "@/config/swr";
import { SessionProvider, useSession } from "@/contexts/auth-context";
import useFonts from "@/hooks/useFonts";

SplashScreen.preventAutoHideAsync().catch(() => {});

// Rota de reserva do Stack: quem abre "/" sem sessão cai aqui. Sem âncora, o
// Stack pegava a primeira rota em ordem alfabética, "(auth)", que não tem tela.
export const unstable_settings = {
  anchor: "welcome",
};

function RootNavigation() {
  const areFontsLoaded = useFonts();
  const { isLoading: isSessionLoading, session } = useSession();

  useEffect(() => {
    if (areFontsLoaded && !isSessionLoading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [areFontsLoaded, isSessionLoading]);

  if (!areFontsLoaded || isSessionLoading) {
    return null;
  }

  return (
    <>
      {/* Base do app: ícones escuros. As telas de cabeçalho escuro
          (HeroLayout) põem a clara por cima enquanto estão na frente. */}
      <StatusBar style="dark" />
      {/* Quando uma proteção fecha (login ou Sair), o `redirectTo` diz para
          onde ir: sem ele, o Stack escolhe sozinho e caía em "/(auth)", que
          não tem tela. Cada endereço tem uma tela só: "/" é o Painel e as
          boas-vindas ficam em "/welcome", então não há ida e volta. */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!session} redirectTo="/welcome">
          <Stack.Screen name="(app)" />
        </Stack.Protected>

        <Stack.Protected guard={!session} redirectTo="/">
          <Stack.Screen name="welcome" />
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

function RootLayout() {
  return (
    <SWR>
      <SessionProvider>
        {/* Título da aba do navegador (só na web) */}
        <DocumentTitle />
        <RootNavigation />
      </SessionProvider>
    </SWR>
  );
}

let AppEntryPoint = RootLayout;

if (process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === "true") {
  const StorybookUI = require("../../.storybook").default;
  SplashScreen.hideAsync().catch(() => {});
  AppEntryPoint = StorybookUI;
}

export default AppEntryPoint;
