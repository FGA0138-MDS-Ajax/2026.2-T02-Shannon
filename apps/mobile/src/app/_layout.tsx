import "./global.css";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import DocumentTitle from "@/components/document-title";
import SWR from "@/config/swr";
import { SessionProvider, useSession } from "@/contexts/auth-context";
import useFonts from "@/hooks/useFonts";

SplashScreen.preventAutoHideAsync().catch(() => {});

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
      <StatusBar style="dark" />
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
