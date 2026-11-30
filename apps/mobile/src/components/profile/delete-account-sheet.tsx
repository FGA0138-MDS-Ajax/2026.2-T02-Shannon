import { useState } from "react";
import Input from "@/components/input";
import { Sheet } from "@/components/ui";
import { deleteAccount } from "@/services/account-api";
import { mapDeleteAccountError } from "@/utils/delete-account-form";
import { FormButtons, FormError, SheetNotice, SheetTitle } from "./sheet-form";

export interface DeleteAccountSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Conta apagada: quem abriu a folha encerra a sessão */
  onDeleted: () => void;
}

export function DeleteAccountSheet({
  visible,
  onClose,
  onDeleted,
}: DeleteAccountSheetProps) {
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);

  // A senha não fica guardada de uma abertura para outra
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setPassword("");
      setPasswordError(undefined);
      setFormError(undefined);
    }
  }

  const close = () => {
    if (!deleting) onClose();
  };

  const handleDelete = async () => {
    // Só não pode estar vazia: quem diz se está certa é a API
    if (password === "") {
      setPasswordError("Digite sua senha para confirmar.");
      return;
    }

    setDeleting(true);
    setFormError(undefined);
    try {
      // Vai como foi digitada: a API compara sem tirar espaços
      await deleteAccount({ current_password: password });
      onDeleted();
    } catch (error) {
      const mapped = mapDeleteAccountError(error);
      setPasswordError(mapped.password);
      setFormError(mapped.form);
      setDeleting(false);
    }
  };

  return (
    <Sheet testID="delete-account-sheet" visible={visible} onClose={close}>
      <SheetTitle
        title="Excluir conta"
        subtitle="Seus hábitos, check-ins e fotos serão apagados."
      />
      {formError && (
        <FormError title="Não foi possível excluir." message={formError} />
      )}

      <SheetNotice
        title="Não dá para desfazer."
        text="Nos grupos em que você é o único admin, o integrante mais antigo passa a ser admin. Os grupos em que só você participa serão apagados."
      />

      <Input
        testID="delete-account-password"
        label="Senha"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setPasswordError(undefined);
        }}
        secureTextEntry
        autoComplete="current-password"
        editable={!deleting}
        error={passwordError}
        hint="Digite sua senha para confirmar que é você."
      />

      <FormButtons
        submitLabel="Excluir conta"
        submitVariant="danger"
        savingLabel="Excluindo..."
        onSubmit={handleDelete}
        onCancel={close}
        saving={deleting}
      />
    </Sheet>
  );
}
