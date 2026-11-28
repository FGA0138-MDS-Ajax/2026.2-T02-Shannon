"""Rate limit das rotas sensíveis (SEC-2a).

Duas camadas:

- Por rota, com o decorator `limiter.limit(...)` do slowapi. A chave é o IP nas
  rotas públicas e o usuário do token nas rotas autenticadas.
- Por conta, só no login: conta as senhas erradas de cada `login` (e-mail ou
  username), venha de onde vier. Usa o mesmo contador do slowapi.

Os limites vêm de `settings` a cada requisição, então dá para ajustá-los por
variável de ambiente sem mexer no código.
"""

import hashlib
import logging
import math
import time
from collections.abc import Callable

from fastapi import Request
from fastapi.responses import JSONResponse
from limits import RateLimitItem, parse_many
from slowapi import Limiter

from app.auth.tokens import TokenExpiredError, TokenInvalidError, decode_token
from app.config import Settings, settings

logger = logging.getLogger(__name__)

# Sem Redis a resposta não sabe quanto falta; 60 s cobre as janelas por minuto.
FALLBACK_RETRY_AFTER_SECONDS = 60

# Se o Redis travar, a requisição não pode ficar presa esperando a conexão
# (sem timeout, medimos ~10 s; com 1 s, só a 1ª requisição espera ~2 s e as
# seguintes caem na memória).
_STORAGE_OPTIONS = {"socket_connect_timeout": 1, "socket_timeout": 1}

_LOGIN_ACCOUNT_SCOPE = "login-account"


def client_ip(request: Request) -> str:
  """IP do cliente: primeiro valor do `X-Forwarded-For`, senão o da conexão.

  Na Vercel o cabeçalho é sobrescrito pela própria plataforma, então o cliente
  não consegue falsificá-lo. Localmente ele é livre, o que não importa fora de
  produção.
  """
  forwarded = request.headers.get("x-forwarded-for", "")
  first = forwarded.split(",")[0].strip()
  if first:
    return first
  if request.client and request.client.host:
    return request.client.host
  return "unknown"


def ip_key(request: Request) -> str:
  """Chave das rotas públicas (login, cadastro, refresh)."""
  return f"ip:{client_ip(request)}"


def user_key(request: Request) -> str:
  """Chave das rotas autenticadas: o usuário do access token.

  A assinatura é conferida: sem isso, um `sub` inventado a cada requisição
  escaparia do limite. Sem token válido, cai para o IP.
  """
  scheme, _, token = request.headers.get("authorization", "").partition(" ")
  if scheme.lower() == "bearer" and token.strip():
    try:
      payload = decode_token(token.strip(), "access")
    except (TokenExpiredError, TokenInvalidError):
      return ip_key(request)
    sub = payload.get("sub")
    if isinstance(sub, str) and sub:
      return f"user:{sub}"
  return ip_key(request)


def limit_from(setting_name: str) -> Callable[[], str]:
  """Lê o limite de `settings` a cada requisição (ex.: `RATE_LIMIT_SIGNUP`)."""

  def provider() -> str:
    return getattr(settings, setting_name)

  provider.__name__ = f"limit_{setting_name.lower()}"
  return provider


limiter = Limiter(
  key_func=ip_key,
  storage_uri=settings.RATE_LIMIT_STORAGE_URI,
  storage_options=_STORAGE_OPTIONS,
  enabled=settings.RATE_LIMIT_ENABLED,
  # O padrão do slowapi ("url") conta cada URL à parte: cada código de convite
  # chutado ou cada check-in teria o próprio contador. "endpoint" conta a rota.
  key_style="endpoint",
  headers_enabled=False,
  # Se o Redis cair, a API continua respondendo (o contador passa para a memória).
  swallow_errors=True,
  in_memory_fallback_enabled=True,
)


class AccountRateLimitedError(Exception):
  """Conta com senhas erradas demais na janela atual."""

  def __init__(self, retry_after: int) -> None:
    super().__init__(retry_after)
    self.retry_after = retry_after


def _account_id(login: str) -> str:
  """Identificador da conta no contador, sem gravar o e-mail no Redis."""
  return hashlib.sha256(login.encode()).hexdigest()


def _account_limits() -> list[RateLimitItem]:
  return parse_many(settings.RATE_LIMIT_LOGIN_ACCOUNT)


def _seconds_until_reset(item: RateLimitItem, *identifiers: str) -> int:
  reset_time = limiter.limiter.get_window_stats(item, *identifiers).reset_time
  return max(1, math.ceil(reset_time - time.time()))


def check_login_account(login: str) -> None:
  """Barra o login se a conta já passou do limite de senhas erradas.

  Roda antes de conferir a senha: depois do bloqueio, nem a senha certa entra,
  senão quem chuta saberia quando acertou.
  """
  if not limiter.enabled:
    return
  identifier = _account_id(login)
  try:
    blocked = [
      item
      for item in _account_limits()
      if not limiter.limiter.test(item, _LOGIN_ACCOUNT_SCOPE, identifier)
    ]
    if not blocked:
      return
    retry_after = max(
      _seconds_until_reset(item, _LOGIN_ACCOUNT_SCOPE, identifier) for item in blocked
    )
  except Exception:
    # Mesma postura do slowapi com `swallow_errors`: contador fora do ar não
    # derruba o login.
    logger.exception("Falha ao consultar o limite por conta; login liberado.")
    return
  raise AccountRateLimitedError(retry_after)


def register_login_failure(login: str) -> None:
  """Conta uma senha errada para a conta."""
  if not limiter.enabled:
    return
  identifier = _account_id(login)
  try:
    for item in _account_limits():
      limiter.limiter.hit(item, _LOGIN_ACCOUNT_SCOPE, identifier)
  except Exception:
    logger.exception("Falha ao registrar senha errada no limite por conta.")


def clear_login_failures(login: str) -> None:
  """Zera o contador da conta depois de um login certo."""
  if not limiter.enabled:
    return
  identifier = _account_id(login)
  try:
    for item in _account_limits():
      limiter.limiter.clear(item, _LOGIN_ACCOUNT_SCOPE, identifier)
  except Exception:
    logger.exception("Falha ao zerar o limite por conta.")


def _retry_after_for_route(request: Request) -> int:
  """Segundos até a janela do limite estourado reabrir."""
  view_limit = getattr(request.state, "view_rate_limit", None)
  if not view_limit:
    return FALLBACK_RETRY_AFTER_SECONDS
  item, identifiers = view_limit
  try:
    return _seconds_until_reset(item, *identifiers)
  except Exception:
    return min(item.get_expiry(), FALLBACK_RETRY_AFTER_SECONDS)


def rate_limit_exceeded_handler(request: Request, exc: Exception) -> JSONResponse:
  """429 com `detail` (o app mostra esse texto) e `Retry-After`."""
  if isinstance(exc, AccountRateLimitedError):
    retry_after = exc.retry_after
  else:
    retry_after = _retry_after_for_route(request)
  unit = "segundo" if retry_after == 1 else "segundos"
  return JSONResponse(
    status_code=429,
    content={"detail": f"Muitas tentativas. Tente novamente em {retry_after} {unit}."},
    headers={"Retry-After": str(retry_after)},
  )


def warn_about_unsafe_setup(cfg: Settings) -> None:
  """Avisa no log quando a produção roda sem proteção de verdade."""
  if not cfg.is_production:
    return
  if not cfg.RATE_LIMIT_ENABLED:
    logger.warning("Rate limit DESLIGADO em produção (RATE_LIMIT_ENABLED=false).")
  elif cfg.RATE_LIMIT_STORAGE_URI.startswith("memory://"):
    logger.warning(
      "Rate limit em produção com contador em memória: cada instância conta "
      "separado. Configure RATE_LIMIT_STORAGE_URI com o Redis (SEC-2b)."
    )
