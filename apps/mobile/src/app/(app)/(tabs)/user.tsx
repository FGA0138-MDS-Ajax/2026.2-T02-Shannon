import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  AccountActions,
  ChangePasswordSheet,
  DeleteAccountSheet,
  EditAccountSheet,
  ProfileHero,
  ProfileSummary,
} from "@/components/profile";
import { HeroLayout, Loading, Notice } from "@/components/ui";
import { theme } from "@/config/theme";
import { confirmAction, useAsyncAction } from "@/hooks/useAsyncAction";
import { useProfile } from "@/hooks/useProfile";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useRefreshOnFocus } from "@/hooks/useRefreshOnFocus";
import { useSession } from "@/hooks/useSession";

interface SavedNotice {
  title: string;
  text: string;
}

const ACCOUNT_UPDATED: SavedNotice = {
  title: "Conta atualizada",
  text: "Seu perfil já está com os novos dados. Continue construindo seu ritmo.",
};

// A folha já avisou que os outros aparelhos saem; aqui basta confirmar
const PASSWORD_UPDATED: SavedNotice = {
  title: "Senha atualizada",
  text: "Use a nova senha para entrar nos outros aparelhos.",
};

type OpenSheet = "account" | "password" | "delete" | null;

export default function UserScreen() {
  const { user, signOut } = useSession();
  const { data, status, refetch } = useProfile();
  const { busy: signingOut, run } = useAsyncAction();
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const [notice, setNotice] = useState<SavedNotice>();

  // Um check-in em outra aba muda a sequência e o total: recarrega ao voltar
  useRefreshOnFocus(refetch);
  const pull = usePullToRefresh(refetch);

  // O aviso de "atualizada" vale para esta visita: some ao sair da aba
  useFocusEffect(
    useCallback(() => {
      return () => setNotice(undefined);
    }, []),
  );

  const closeSheet = () => setOpenSheet(null);

  // Sai da conta só depois de confirmar, como as outras ações destrutivas
  const handleSignOut = () => {
    confirmAction({
      title: "Sair da conta?",
      message: "Você vai precisar entrar de novo neste aparelho.",
      confirmLabel: "Sair",
      destructive: true,
      onConfirm: () => run("Não foi possível sair", signOut),
    });
  };

  // Nome, username e e-mail vêm da sessão, que a folha já atualizou
  const handleAccountSaved = () => {
    closeSheet();
    setNotice(ACCOUNT_UPDATED);
  };

  const handlePasswordSaved = () => {
    closeSheet();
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
      {/* Fora do resumo: aparece mesmo se os números falharem */}
      {notice && (
        <Notice
          testID="profile-notice"
          announce
          title={notice.title}
          text={notice.text}
          style={styles.notice}
        />
      )}
      <ProfileSummary profile={data} status={status} onRetry={refetch} />
      <AccountActions
        onEditAccount={() => setOpenSheet("account")}
        onChangePassword={() => setOpenSheet("password")}
        onSignOut={handleSignOut}
        onDeleteAccount={() => setOpenSheet("delete")}
        signingOut={signingOut}
      />

      <EditAccountSheet
        visible={openSheet === "account"}
        user={user}
        onClose={closeSheet}
        onSaved={handleAccountSaved}
      />
      <ChangePasswordSheet
        visible={openSheet === "password"}
        onClose={closeSheet}
        onSaved={handlePasswordSaved}
      />
      {/* A conta já não existe: os tokens valem 401, então sai na hora */}
      <DeleteAccountSheet
        visible={openSheet === "delete"}
        onClose={closeSheet}
        onDeleted={signOut}
      />
    </HeroLayout>
  );
}

const styles = StyleSheet.create({
  // Mesmo fundo do HeroLayout, para não piscar quando a sessão chegar
  container: {
    flex: 1,
    backgroundColor: theme.colors.hero,
  },
  notice: {
    marginBottom: 24,
  },
});
