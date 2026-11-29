import { useTransition } from "react";
import { StyleSheet, View } from "react-native";
import {
  AccountActions,
  ProfileHero,
  ProfileSummary,
} from "@/components/profile";
import { HeroLayout, Loading } from "@/components/ui";
import { theme } from "@/config/theme";
import { useProfile } from "@/hooks/useProfile";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { useSession } from "@/hooks/useSession";

export default function UserScreen() {
  const { user, signOut } = useSession();
  const { data, status, refetch } = useProfile();
  const [isLoggingOut, startLoggingOut] = useTransition();

  // Um check-in em outra aba muda a sequência e o total: recarrega ao voltar
  useRefreshOnFocus(refetch);
  const pull = usePullToRefresh(refetch);

  const handleLogout = () => {
    startLoggingOut(async () => {
      await signOut();
    });
  };

  // Só acontece no instante entre o login e a sessão chegar
  if (!user) {
    return (
      <View style={styles.container}>
        <Loading testID="user-loading" fill />
      </View>
    );
  }

  return (
    <HeroLayout
      testID="user-screen"
      hero={<ProfileHero user={user} />}
      refreshing={pull.refreshing}
      onRefresh={pull.onRefresh}
    >
      <ProfileSummary profile={data} status={status} onRetry={refetch} />
      <AccountActions onSignOut={handleLogout} signingOut={isLoggingOut} />
    </HeroLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.hero,
  },
});
