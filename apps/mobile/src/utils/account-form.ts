import { ApiError } from "@/services/api";
import { getErrorMessage, getFieldErrors } from "@/services/api-errors";
import type { UserPublic, UserUpdate } from "@/services/types/auth";

// As mesmas regras do back (schemas de /auth), para não mandar o que ele
// recusaria. O back continua sendo quem decide: isto só poupa uma ida à API.
const USERNAME_PATTERN = /^[a-z0-9_.]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AccountValues {
  name: string;
  username: string;
  email: string;
  currentPassword: string;
}

export type AccountField = keyof AccountValues;
export type AccountErrors = Partial<Record<AccountField, string>>;

/** Valores iniciais do formulário: os dados atuais da conta. */
export function accountValuesFrom(user: UserPublic): AccountValues {
  return {
    name: user.name,
    username: user.username,
    email: user.email,
    currentPassword: "",
  };
}

/**
 * Limpa como o back limpa: espaços nas pontas e, no username e no e-mail,
 * minúsculas. A senha fica como foi digitada (espaço conta).
 */
export function normalizeAccount(values: AccountValues): AccountValues {
  return {
    name: values.name.trim(),
    username: values.username.trim().toLowerCase(),
    email: values.email.trim().toLowerCase(),
    currentPassword: values.currentPassword,
  };
}

/**
 * Só os campos que mudaram, já normalizados. Nunca manda `null` nem campo
 * igual ao atual. Com e-mail novo, vai junto a senha atual.
 */
export function buildUserUpdate(
  user: UserPublic,
  values: AccountValues,
): UserUpdate {
  const next = normalizeAccount(values);
  const update: UserUpdate = {};

  if (next.name !== user.name) update.name = next.name;
  if (next.username !== user.username) update.username = next.username;
  if (next.email !== user.email) {
    update.email = next.email;
    update.current_password = next.currentPassword;
  }

  return update;
}

/** Algum campo mudou? Sem mudança, o botão de salvar fica desligado. */
export function hasAccountChanges(
  user: UserPublic,
  values: AccountValues,
): boolean {
  return Object.keys(buildUserUpdate(user, values)).length > 0;
}

/** Erros de cada campo, antes de ir à API. Objeto vazio = pode enviar. */
export function validateAccount(
  user: UserPublic,
  values: AccountValues,
): AccountErrors {
  const next = normalizeAccount(values);
  const errors: AccountErrors = {};

  if (next.name.length < 1 || next.name.length > 100) {
    errors.name = "O nome deve ter de 1 a 100 caracteres.";
  }

  if (next.username.length < 3 || next.username.length > 30) {
    errors.username = "O username deve ter de 3 a 30 caracteres.";
  } else if (!USERNAME_PATTERN.test(next.username)) {
    errors.username = "Use apenas letras minúsculas, números, _ e .";
  }

  if (!EMAIL_PATTERN.test(next.email)) {
    errors.email = "Use um e-mail válido.";
  } else if (next.email !== user.email && next.currentPassword === "") {
    errors.currentPassword = "Informe a senha atual para alterar o e-mail.";
  }

  return errors;
}

// Nome do campo na API → nome do campo no formulário
const API_FIELDS: Record<string, AccountField> = {
  name: "name",
  username: "username",
  email: "email",
  current_password: "currentPassword",
};

/**
 * Para onde vai cada erro da API: um campo ou a faixa de erro geral.
 * - 400 é sempre a senha atual errada;
 * - 409 diz no texto se é o username ou o e-mail;
 * - 422 traz o campo no `loc`;
 * - o resto (rede, 429, 5xx) vai para a faixa geral.
 */
export function mapAccountError(error: unknown): {
  fields: AccountErrors;
  form?: string;
} {
  if (error instanceof ApiError && error.status === 400) {
    return { fields: { currentPassword: getErrorMessage(error) } };
  }

  if (error instanceof ApiError && error.status === 409) {
    const message = getErrorMessage(error);
    const field: AccountField = message.toLowerCase().startsWith("username")
      ? "username"
      : "email";
    return { fields: { [field]: message } };
  }

  if (error instanceof ApiError && error.status === 422) {
    const fields: AccountErrors = {};
    let form: string | undefined;
    for (const [key, message] of Object.entries(getFieldErrors(error))) {
      const field = API_FIELDS[key];
      if (field) fields[field] = message;
      else form = message;
    }
    return { fields, form };
  }

  return { fields: {}, form: getErrorMessage(error) };
}
