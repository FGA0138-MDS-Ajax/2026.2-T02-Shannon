import { replaceTokens, request } from "@/services/api";
import type {
  PasswordChange,
  TokenResponse,
  UserPublic,
  UserUpdate,
} from "@/services/types/auth";

const ME = "/auth/session/me";

/**
 * Altera nome, username e/ou e-mail e devolve o usuário atualizado. Os tokens
 * continuam valendo. Erros que a tela trata:
 * - 400 `Senha atual incorreta.` (e-mail com a senha errada; não desloga);
 * - 409 `Username já cadastrado.` ou `E-mail já cadastrado.`;
 * - 422 campo inválido, com o campo no `loc` (ver `getFieldErrors`).
 */
export function updateAccount(data: UserUpdate): Promise<UserPublic> {
  return request<UserPublic>(ME, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

/**
 * Troca a senha. O back encerra todas as sessões e devolve um par novo, que
 * já sai daqui guardado: o refresh token antigo passou a valer 401 e não pode
 * ser usado por nenhuma chamada seguinte. Senha atual errada é 400, não 401,
 * então o request() não tenta refresh nem desloga.
 */
export async function changePassword(data: PasswordChange): Promise<void> {
  const tokens = await request<TokenResponse>(`${ME}/password`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  await replaceTokens(tokens);
}
