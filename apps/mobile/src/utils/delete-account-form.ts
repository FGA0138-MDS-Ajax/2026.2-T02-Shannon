import { ApiError } from "@/services/api";
import { getErrorMessage, getFieldErrors } from "@/services/api-errors";

export interface DeleteAccountErrors {
  password?: string;
  form?: string;
}

/**
 * Para onde vai cada erro do DELETE /auth/session/me. 400 é a senha errada:
 * fica no campo e não desloga (o request() só renova a sessão no 401). O 429
 * já traz quantos segundos esperar no texto, então vai inteiro para a faixa.
 */
export function mapDeleteAccountError(error: unknown): DeleteAccountErrors {
  if (error instanceof ApiError && error.status === 400) {
    return { password: getErrorMessage(error) };
  }

  if (error instanceof ApiError && error.status === 422) {
    const fields = getFieldErrors(error);
    return fields.current_password
      ? { password: fields.current_password }
      : { form: getErrorMessage(error) };
  }

  return { form: getErrorMessage(error) };
}
