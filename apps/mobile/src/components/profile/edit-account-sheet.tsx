import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Input from "@/components/input";
import { Sheet } from "@/components/ui";
import { theme } from "@/config/theme";
import { useSession } from "@/hooks/useSession";
import { updateAccount } from "@/services/account-api";
import type { UserPublic } from "@/services/types/auth";
import {
  type AccountErrors,
  type AccountField,
  type AccountValues,
  accountValuesFrom,
  buildUserUpdate,
  hasAccountChanges,
  mapAccountError,
  normalizeAccount,
  validateAccount,
} from "@/utils/account-form";
import { FormButtons, FormError, SheetTitle } from "./sheet-form";

export interface EditAccountSheetProps {
  visible: boolean;
  user: UserPublic;
  onClose: () => void;
  /** Salvou: a tela mostra o aviso "Conta atualizada" */
  onSaved: () => void;
}

// "form": os campos. "confirm": a pergunta antes de trocar o username.
type Step = "form" | "confirm";

export function EditAccountSheet({
  visible,
  user,
  onClose,
  onSaved,
}: EditAccountSheetProps) {
  const { updateUser } = useSession();
  const [values, setValues] = useState(() => accountValuesFrom(user));
  const [errors, setErrors] = useState<AccountErrors>({});
  const [formError, setFormError] = useState<string>();
  const [step, setStep] = useState<Step>("form");
  const [saving, setSaving] = useState(false);

  // Cada abertura começa dos dados atuais, sem o que ficou da vez anterior
  useEffect(() => {
    if (!visible) return;
    setValues(accountValuesFrom(user));
    setErrors({});
    setFormError(undefined);
    setStep("form");
  }, [visible, user]);

  const emailChanged = normalizeAccount(values).email !== user.email;
  const usernameChanged = normalizeAccount(values).username !== user.username;

  const setField = (field: AccountField) => (text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    // Digitou de novo no campo: o erro antigo dele some
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  // Salvando, tocar fora não fecha: a resposta ainda vai chegar
  const close = () => {
    if (!saving) onClose();
  };

  const submit = async () => {
    setSaving(true);
    setFormError(undefined);
    try {
      const updated = await updateAccount(buildUserUpdate(user, values));
      updateUser(updated);
      onSaved();
    } catch (error) {
      const mapped = mapAccountError(error);
      setErrors(mapped.fields);
      setFormError(mapped.form);
      setStep("form");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    const localErrors = validateAccount(user, values);
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      return;
    }
    // Username novo: confirma antes, porque o antigo fica livre para outra pessoa
    if (usernameChanged && step === "form") {
      setStep("confirm");
      return;
    }
    submit();
  };

  return (
    <Sheet testID="edit-account-sheet" visible={visible} onClose={close}>
      {step === "confirm" ? (
        <ConfirmUsername
          from={user.username}
          to={normalizeAccount(values).username}
          saving={saving}
          onConfirm={submit}
          onBack={() => setStep("form")}
        />
      ) : (
        <AccountForm
          values={values}
          errors={errors}
          formError={formError}
          showPassword={emailChanged}
          saving={saving}
          canSave={hasAccountChanges(user, values)}
          setField={setField}
          onSave={handleSave}
          onCancel={close}
        />
      )}
    </Sheet>
  );
}

interface AccountFormProps {
  values: AccountValues;
  errors: AccountErrors;
  formError?: string;
  showPassword: boolean;
  saving: boolean;
  canSave: boolean;
  setField: (field: AccountField) => (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

function AccountForm({
  values,
  errors,
  formError,
  showPassword,
  saving,
  canSave,
  setField,
  onSave,
  onCancel,
}: AccountFormProps) {
  return (
    <>
      <SheetTitle title="Editar conta" subtitle="Seus dados, do seu jeito." />
      {formError && <FormError message={formError} />}

      <Input
        testID="account-name"
        label="Nome"
        value={values.name}
        onChangeText={setField("name")}
        autoCapitalize="words"
        editable={!saving}
        error={errors.name}
        hint="De 1 a 100 caracteres."
      />
      <Input
        testID="account-username"
        label="Username"
        value={values.username}
        onChangeText={setField("username")}
        autoCorrect={false}
        editable={!saving}
        error={errors.username}
        hint={
          "3 a 30 caracteres: a-z, 0-9, _ e .\nUse apenas letras minúsculas."
        }
      />
      <Input
        testID="account-email"
        label="E-mail"
        value={values.email}
        onChangeText={setField("email")}
        keyboardType="email-address"
        autoComplete="email"
        autoCorrect={false}
        editable={!saving}
        error={errors.email}
        hint="Use um e-mail válido."
      />
      {/* O e-mail é o login: trocar exige provar que é a pessoa */}
      {showPassword && (
        <Input
          testID="account-current-password"
          label="Senha atual"
          value={values.currentPassword}
          onChangeText={setField("currentPassword")}
          secureTextEntry
          autoComplete="current-password"
          editable={!saving}
          error={errors.currentPassword}
          hint="Para confirmar a alteração do e-mail."
        />
      )}

      <FormButtons
        submitLabel="Salvar alterações"
        onSubmit={onSave}
        onCancel={onCancel}
        submitDisabled={!canSave}
        saving={saving}
        savingMessage="Salvando suas alterações. Aguarde..."
      />
    </>
  );
}

interface ConfirmUsernameProps {
  from: string;
  to: string;
  saving: boolean;
  onConfirm: () => void;
  onBack: () => void;
}

function ConfirmUsername({
  from,
  to,
  saving,
  onConfirm,
  onBack,
}: ConfirmUsernameProps) {
  return (
    <>
      <SheetTitle
        title="Mudar seu username?"
        subtitle="Confira antes de continuar."
      />
      <View testID="confirm-username" style={styles.notice}>
        <Text style={styles.noticeTitle}>
          @{from} → @{to}
        </Text>
        <Text style={styles.noticeText}>
          Seu username antigo fica livre para outra pessoa. Continuar?
        </Text>
      </View>
      <FormButtons
        submitLabel="Continuar"
        cancelLabel="Voltar para edição"
        onSubmit={onConfirm}
        onCancel={onBack}
        saving={saving}
      />
    </>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: 8,
    padding: 16,
    marginBottom: 20,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.successSoft,
  },
  noticeTitle: {
    fontFamily: theme.font.semiBold,
    fontSize: 15,
    color: theme.colors.text,
  },
  noticeText: {
    fontFamily: theme.font.regular,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.textSecondary,
  },
});
