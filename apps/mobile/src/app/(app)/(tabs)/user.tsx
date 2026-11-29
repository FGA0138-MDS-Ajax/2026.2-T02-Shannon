import { useFocusEffect } from "expo-router";
import { useCallback, useState, useTransition } from "react";
import { StyleSheet, View } from "react-native";
import {
  AccountActions,
  ChangePasswordSheet,
  EditAccountSheet,
  ProfileHero,
  type ProfileNotice,
  ProfileSummary,
} from "@/components/profile";
import { HeroLayout, Loading } from "@/components/ui";
import { theme } from "@/config/theme";
import { useProfile } from "@/hooks/useProfile";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { useSession } from "@/hooks/useSession";

const ACCOUNT_UPDATED: ProfileNotice = {
  title: "Conta atualizada",
  text: "Seu perfil já está com os novos dados. Continue construindo seu ritmo.",
};

const PASSWORD_UPDATED: ProfileNotice = {
  title: "Senha atualizada",
  text: "Você continua logado neste aparelho. Nos outros, entre de novo com a nova senha.",
};

type OpenSheet = "account" | "password" | null;

export default function UserScreen() {
  const { user, signOut } = useSession();
  const { data, status, refetch } = useProfile();
  const [isLoggingOut, startLoggingOut] = useTransition();
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const [notice, setNotice] = useState<ProfileNotice>();

  // Um check-in em outra aba muda a sequência e o total: recarrega ao voltar
  useRefreshOnFocus(refetch);
  const pull = usePullToRefresh(refetch);

  // O aviso de "atualizada" vale para esta visita: some ao sair da aba
  useFocusEffect(
    useCallback(() => {
      return () => setNotice(undefined);
    }, []),
  );

  const handleLogout = () => {
    startLoggingOut(async () => {
      await signOut();
    });
  };

  const handleAccountSaved = () => {
    setOpenSheet(null);
    setNotice(ACCOUNT_UPDATED);
    // O /profile também traz nome e username: busca de novo para bater
    refetch();
  };

  const handlePasswordSaved = () => {
    setOpenSheet(null);
    setNotice(PASSWORD_UPDATED);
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
      <ProfileSummary
        profile={data}
        status={status}
        onRetry={refetch}
        notice={notice}
      />
      <AccountActions
        onEditAccount={() => setOpenSheet("account")}
        onChangePassword={() => setOpenSheet("password")}
        onSignOut={handleLogout}
        signingOut={isLoggingOut}
      />

      <EditAccountSheet
        visible={openSheet === "account"}
        user={user}
        onClose={() => setOpenSheet(null)}
        onSaved={handleAccountSaved}
      />
      <ChangePasswordSheet
        visible={openSheet === "password"}
        onClose={() => setOpenSheet(null)}
        onSaved={handlePasswordSaved}
      />
    </HeroLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.hero,
  },
});
