// Espelho dos schemas de autenticação da API (rotas /auth).

export interface UserPublic {
  id: string;
  name: string;
  username: string;
  email: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  exp: number;
}

export interface SignupRequest {
  username: string;
  email: string;
  password: string;
  name: string;
}

export interface SignupResponse {
  user: UserPublic;
  token: TokenResponse;
}

export interface LoginRequest {
  login: string;
  password: string;
}

export interface TokenRefreshRequest {
  refresh_token: string;
}

export interface LogoutRequest {
  refresh_token: string;
}

// Corpo do PATCH /auth/session/me. Tudo é opcional: mande só o que mudou.
// Campo ausente fica como está; `null` é recusado com 422, por isso os tipos
// não aceitam `null`. Trocar o e-mail exige `current_password`.
export interface UserUpdate {
  name?: string;
  username?: string;
  email?: string;
  current_password?: string;
}

// Corpo do PUT /auth/session/me/password. A nova senha tem de 8 caracteres a
// 72 bytes, igual à confirmação e diferente da atual.
export interface PasswordChange {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
}

// Corpo do DELETE /auth/session/me. A senha vai como foi digitada (sem trim).
export interface AccountDelete {
  current_password: string;
}
