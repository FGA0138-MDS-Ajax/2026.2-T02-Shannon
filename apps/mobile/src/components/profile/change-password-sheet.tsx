import { useState } from "react";
import Input from "@/components/input";
import { Sheet } from "@/components/ui";
import { changePassword } from "@/services/account-api";
import {
  EMPTY_PASSWORD_VALUES,
  mapPasswordError,
  type PasswordErrors,
  type PasswordField,
  toPasswordChange,
  validatePassword,
} from "@/utils/password-form";
import { FormButtons, FormError, SheetNotice, SheetTitle } from "./sheet-form";

export interface ChangePasswordSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Trocou: a tela mostra o aviso "Senha atualizada" */
  onSaved: () => void;
}

export function ChangePasswordSheet({
  visible,
  onClose,
  onSaved,
}: ChangePasswordSheetProps) {
  const [values, setValues] = useState(EMPTY_PASSWORD_VALUES);
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);

  // Senha não fica guardada de uma abertura para outra. Zera durante a
  // renderização (e não num efeito) para o primeiro quadro já sair limpo.
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setValues(EMPTY_PASSWORD_VALUES);
      setErrors({});
      setFormError(undefined);
    }
  }

  const setField = (field: PasswordField) => (text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const close = () => {
    if (!saving) onClose();
  };

  const handleSave = async () => {
    const localErrors = validatePassword(values);
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      return;
    }

    setSaving(true);
    setFormError(undefined);
    try {
      // O service já guarda os dois tokens novos antes de voltar para cá
      await changePassword(toPasswordChange(values));
      onSaved();
    } catch (error) {
      const mapped = mapPasswordError(error);
      setErrors(mapped.fields);
      setFormError(mapped.form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet testID="change-password-sheet" visible={visible} onClose={close}>
      <SheetTitle
        title="Trocar senha"
        subtitle="Uma nova senha para cuidar da sua conta."
      />
      {formError && <FormError message={formError} />}

      <Input
        testID="password-current"
        label="Senha atual"
        value={values.currentPassword}
        onChangeText={setField("currentPassword")}
        secureTextEntry
        autoComplete="current-password"
        editable={!saving}
        error={errors.currentPassword}
        hint="Digite sua senha atual."
      />
      <Input
        testID="password-new"
        label="Nova senha"
        value={values.newPassword}
        onChangeText={setField("newPassword")}
        secureTextEntry
        autoComplete="new-password"
        editable={!saving}
        error={errors.newPassword}
        hint={"Mínimo de 8 caracteres.\nDeve ser diferente da senha atual."}
      />
      <Input
        testID="password-confirmation"
        label="Confirmar nova senha"
        value={values.confirmation}
        onChangeText={setField("confirmation")}
        secureTextEntry
        autoComplete="new-password"
        editable={!saving}
        error={errors.confirmation}
        hint="Repita a nova senha."
      />

      {/* O back encerra as outras sessões: melhor avisar antes */}
      <SheetNotice
        title="Seus outros aparelhos vão sair da conta."
        text="Eles precisarão entrar de novo com a nova senha. Você continua logado neste aparelho."
      />

      <FormButtons
        submitLabel="Salvar nova senha"
        onSubmit={handleSave}
        onCancel={close}
        saving={saving}
      />
    </Sheet>
  );
}
