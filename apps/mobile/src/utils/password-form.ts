import { ApiError } from "@/services/api";
import { getErrorMessage, getFieldErrors } from "@/services/api-errors";
import type { PasswordChange } from "@/services/types/auth";

// Regras do back para a senha nova (PasswordInput em /auth)
const MIN_LENGTH = 8;
const MAX_BYTES = 72;

// Textos do back nos erros sem campo (model validator), para pôr no campo certo
const API_CONFIRMATION_MESSAGE = "A confirmação não confere com a nova senha.";
const API_UNCHANGED_MESSAGE = "A nova senha deve ser diferente da atual.";

export interface PasswordValues {
  currentPassword: string;
  newPassword: string;
  confirmation: string;
}

export type PasswordField = keyof PasswordValues;
export type PasswordErrors = Partial<Record<PasswordField, string>>;

export const EMPTY_PASSWORD_VALUES: PasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmation: "",
};

/** Corpo do PUT. As senhas vão como foram digitadas: espaço faz parte. */
export function toPasswordChange(values: PasswordValues): PasswordChange {
  return {
    current_password: values.currentPassword,
    new_password: values.newPassword,
    new_password_confirmation: values.confirmation,
  };
}

// O limite do back é em bytes (bcrypt), não em letras: "ç" ou um emoji
// ocupam mais de um byte
function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Erros de cada campo, antes de ir à API. Objeto vazio = pode enviar. */
export function validatePassword(values: PasswordValues): PasswordErrors {
  const errors: PasswordErrors = {};

  if (values.currentPassword === "") {
    errors.currentPassword = "Digite sua senha atual.";
  }

  if (values.newPassword.length < MIN_LENGTH) {
    errors.newPassword = `A nova senha deve ter no mínimo ${MIN_LENGTH} caracteres.`;
  } else if (byteLength(values.newPassword) > MAX_BYTES) {
    errors.newPassword = "A nova senha está longa demais.";
  } else if (values.newPassword === values.currentPassword) {
    errors.newPassword = API_UNCHANGED_MESSAGE;
  }

  if (values.confirmation !== values.newPassword) {
    errors.confirmation = "As senhas não coincidem";
  }

  return errors;
}

// Nome do campo na API → nome do campo no formulário
const API_FIELDS: Record<string, PasswordField> = {
  current_password: "currentPassword",
  new_password: "newPassword",
  new_password_confirmation: "confirmation",
};

/**
 * Para onde vai cada erro da API. 400 é a senha atual errada (não desloga:
 * o request() só renova a sessão no 401). Os 422 sem campo do back são a
 * confirmação diferente e a senha repetida, que têm campo certo na tela.
 */
export function mapPasswordError(error: unknown): {
  fields: PasswordErrors;
  form?: string;
} {
  if (error instanceof ApiError && error.status === 400) {
    return { fields: { currentPassword: getErrorMessage(error) } };
  }

  if (error instanceof ApiError && error.status === 422) {
    const fields: PasswordErrors = {};
    let form: string | undefined;
    for (const [key, message] of Object.entries(getFieldErrors(error))) {
      const field = API_FIELDS[key];
      if (field) fields[field] = message;
      else if (message === API_CONFIRMATION_MESSAGE)
        fields.confirmation = message;
      else if (message === API_UNCHANGED_MESSAGE) fields.newPassword = message;
      else form = message;
    }
    return { fields, form };
  }

  return { fields: {}, form: getErrorMessage(error) };
}
