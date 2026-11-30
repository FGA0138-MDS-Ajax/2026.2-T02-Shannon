"""SEC-2a: limites por rota e limite por conta no login, pela API de verdade."""

from collections.abc import Callable
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.rate_limit import limiter

pytestmark = pytest.mark.usefixtures("rate_limit")

WRONG_PASSWORD = "senha-errada-123"

LimitSetter = Callable[..., None]


@pytest.fixture
def set_limits(monkeypatch: pytest.MonkeyPatch) -> LimitSetter:
  """Troca limites só neste teste. Ex.: `set_limits(signup="2/minute")`."""

  def apply(**limits: str) -> None:
    for name, value in limits.items():
      monkeypatch.setattr(settings, f"RATE_LIMIT_{name.upper()}", value)

  return apply


def _ip(n: int) -> dict[str, str]:
  return {"X-Forwarded-For": f"10.0.0.{n}"}


def _signup(client: TestClient, ip: int = 200) -> dict:
  payload = {
    "name": "Usuario Teste",
    "username": f"user_{uuid4().hex[:10]}",
    "email": f"{uuid4().hex[:10]}@example.com",
    "password": "SenhaSegura123",
  }
  response = client.post("/auth/signup", json=payload, headers=_ip(ip))
  assert response.status_code == 201, response.text
  return {**payload, **response.json()}


def _login(client: TestClient, login: str, password: str, ip: int = 1):
  return client.post(
    "/auth/login", json={"login": login, "password": password}, headers=_ip(ip)
  )


def _assert_429(response) -> int:
  assert response.status_code == 429, response.text
  assert response.json()["detail"].startswith("Muitas tentativas.")
  retry_after = int(response.headers["Retry-After"])
  assert retry_after >= 1
  return retry_after


# Login: limite por conta


def test_login_blocks_account_after_five_wrong_passwords_from_any_ip(
  client: TestClient,
) -> None:
  account = _signup(client)
  for attempt in range(5):
    response = _login(client, account["username"], WRONG_PASSWORD, ip=attempt)
    assert response.status_code == 401

  retry_after = _assert_429(_login(client, account["username"], WRONG_PASSWORD, 99))
  assert retry_after <= 60


def test_login_blocked_account_rejects_even_the_right_password(
  client: TestClient,
) -> None:
  account = _signup(client)
  for _ in range(5):
    _login(client, account["username"], WRONG_PASSWORD)

  _assert_429(_login(client, account["username"], account["password"]))


def test_login_success_clears_the_account_counter(client: TestClient) -> None:
  account = _signup(client)
  for _ in range(4):
    assert _login(client, account["username"], WRONG_PASSWORD).status_code == 401
  assert _login(client, account["username"], account["password"]).status_code == 200

  # Sem o reset, a 2ª tentativa abaixo já seria 429 (4 + 2 > 5).
  for _ in range(5):
    assert _login(client, account["username"], WRONG_PASSWORD).status_code == 401
  _assert_429(_login(client, account["username"], WRONG_PASSWORD))


def test_login_account_limit_does_not_affect_other_accounts(
  client: TestClient,
) -> None:
  blocked, other = _signup(client), _signup(client)
  for _ in range(5):
    _login(client, blocked["username"], WRONG_PASSWORD)
  _assert_429(_login(client, blocked["username"], WRONG_PASSWORD))

  assert _login(client, other["username"], WRONG_PASSWORD).status_code == 401
  assert _login(client, other["username"], other["password"]).status_code == 200


def test_login_account_limit_also_applies_to_unknown_accounts(
  client: TestClient,
) -> None:
  for _ in range(5):
    assert _login(client, "ninguem_aqui", WRONG_PASSWORD).status_code == 401
  _assert_429(_login(client, "ninguem_aqui", WRONG_PASSWORD))


def test_login_account_hour_window_gives_retry_after_above_a_minute(
  client: TestClient, set_limits: LimitSetter
) -> None:
  set_limits(login_account="100/minute;3/hour")
  account = _signup(client)
  for _ in range(3):
    assert _login(client, account["username"], WRONG_PASSWORD).status_code == 401

  assert _assert_429(_login(client, account["username"], WRONG_PASSWORD)) > 60


# Limites por IP


def test_login_ip_limit_blocks_the_ip_but_not_other_ips(
  client: TestClient, set_limits: LimitSetter
) -> None:
  set_limits(login_ip="2/minute")
  for n in range(2):
    assert _login(client, f"conta_{n}", WRONG_PASSWORD, ip=7).status_code == 401

  _assert_429(_login(client, "conta_2", WRONG_PASSWORD, ip=7))
  assert _login(client, "conta_2", WRONG_PASSWORD, ip=8).status_code == 401


def test_signup_ip_limit(client: TestClient, set_limits: LimitSetter) -> None:
  set_limits(signup="2/minute")
  _signup(client, ip=5)
  _signup(client, ip=5)

  response = client.post(
    "/auth/signup",
    json={
      "name": "Terceira",
      "username": f"user_{uuid4().hex[:10]}",
      "email": f"{uuid4().hex[:10]}@example.com",
      "password": "SenhaSegura123",
    },
    headers=_ip(5),
  )
  _assert_429(response)
  _signup(client, ip=6)


def test_refresh_ip_limit(client: TestClient, set_limits: LimitSetter) -> None:
  set_limits(refresh="2/minute")
  for _ in range(2):
    response = client.post(
      "/auth/refresh", json={"refresh_token": "invalido"}, headers=_ip(3)
    )
    assert response.status_code == 401

  _assert_429(
    client.post("/auth/refresh", json={"refresh_token": "invalido"}, headers=_ip(3))
  )


def test_refresh_token_still_works_after_a_429(
  client: TestClient, set_limits: LimitSetter
) -> None:
  """O 429 sai antes do serviço: o token não é rotacionado nem invalidado."""
  set_limits(refresh="1/minute")
  refresh_token = _signup(client)["token"]["refresh_token"]
  body = {"refresh_token": refresh_token}

  assert client.post("/auth/refresh", json={"refresh_token": "x"}).status_code == 401
  _assert_429(client.post("/auth/refresh", json=body))

  limiter.reset()
  assert client.post("/auth/refresh", json=body).status_code == 200

  # A detecção de reuso continua: o mesmo token de novo derruba a sessão.
  limiter.reset()
  assert client.post("/auth/refresh", json=body).status_code == 401


# Limites por usuário (rotas autenticadas)


def test_password_change_limit_per_user(
  client: TestClient, set_limits: LimitSetter
) -> None:
  set_limits(password="2/minute")
  headers = {
    "Authorization": f"Bearer {_signup(client)['token']['access_token']}",
  }
  body = {
    "current_password": "nao-e-a-senha",
    "new_password": "NovaSenha123",
    "new_password_confirmation": "NovaSenha123",
  }
  for _ in range(2):
    response = client.put("/auth/session/me/password", json=body, headers=headers)
    assert response.status_code == 400

  _assert_429(client.put("/auth/session/me/password", json=body, headers=headers))


def test_delete_account_limit_per_user(
  client: TestClient, set_limits: LimitSetter
) -> None:
  set_limits(password="2/minute")
  headers = {
    "Authorization": f"Bearer {_signup(client)['token']['access_token']}",
  }
  body = {"current_password": "nao-e-a-senha"}
  for _ in range(2):
    response = client.request("DELETE", "/auth/session/me", json=body, headers=headers)
    assert response.status_code == 400

  _assert_429(client.request("DELETE", "/auth/session/me", json=body, headers=headers))


def test_delete_account_and_password_change_count_separately(
  client: TestClient, set_limits: LimitSetter
) -> None:
  set_limits(password="2/minute")
  headers = {
    "Authorization": f"Bearer {_signup(client)['token']['access_token']}",
  }
  change = {
    "current_password": "nao-e-a-senha",
    "new_password": "NovaSenha123",
    "new_password_confirmation": "NovaSenha123",
  }
  for _ in range(2):
    client.put("/auth/session/me/password", json=change, headers=headers)
  _assert_429(client.put("/auth/session/me/password", json=change, headers=headers))

  response = client.request(
    "DELETE",
    "/auth/session/me",
    json={"current_password": "nao-e-a-senha"},
    headers=headers,
  )
  assert response.status_code == 400


def test_photo_limit_counts_per_user_across_check_ins(
  client: TestClient,
  set_limits: LimitSetter,
  auth_headers: dict[str, str],
  other_auth_headers: dict[str, str],
) -> None:
  set_limits(photo="2/minute")

  def upload(headers: dict[str, str]):
    return client.put(
      f"/check-ins/{uuid4()}/photo",
      files={"photo": ("foto.jpg", b"nao-e-imagem", "image/jpeg")},
      headers={**headers, **_ip(1)},
    )

  # Check-ins diferentes, mesmo usuário: um contador só.
  assert upload(auth_headers).status_code != 429
  assert upload(auth_headers).status_code != 429
  _assert_429(upload(auth_headers))

  # Mesmo IP, outro usuário: contador próprio.
  assert upload(other_auth_headers).status_code != 429


def test_invite_preview_limit_counts_different_codes_together(
  client: TestClient, set_limits: LimitSetter, auth_headers: dict[str, str]
) -> None:
  set_limits(group_invite="2/minute")
  for code in ("AAAA2222", "BBBB3333"):
    response = client.get(f"/groups/invite/{code}", headers=auth_headers)
    assert response.status_code == 404

  _assert_429(client.get("/groups/invite/CCCC4444", headers=auth_headers))


def test_join_limit_counts_different_codes_together(
  client: TestClient, set_limits: LimitSetter, auth_headers: dict[str, str]
) -> None:
  set_limits(group_invite="2/minute")
  for code in ("AAAA2222", "BBBB3333"):
    response = client.post("/groups/join", json={"code": code}, headers=auth_headers)
    assert response.status_code == 404

  _assert_429(
    client.post("/groups/join", json={"code": "CCCC4444"}, headers=auth_headers)
  )


# Resposta 429


def test_429_has_cors_headers_and_exposes_retry_after(
  client: TestClient, set_limits: LimitSetter
) -> None:
  set_limits(refresh="1/minute")
  origin = {"Origin": "https://habbit.vercel.app"}
  client.post("/auth/refresh", json={"refresh_token": "x"}, headers=origin)

  response = client.post("/auth/refresh", json={"refresh_token": "x"}, headers=origin)
  _assert_429(response)
  assert response.headers.get("access-control-allow-origin")
  assert "retry-after" in response.headers["access-control-expose-headers"].lower()


def test_limiter_disabled_lets_everything_through(client: TestClient) -> None:
  """`RATE_LIMIT_ENABLED=false` também desliga o limite por conta já estourado."""
  for _ in range(5):
    _login(client, "ninguem_aqui", WRONG_PASSWORD)
  _assert_429(_login(client, "ninguem_aqui", WRONG_PASSWORD))

  limiter.enabled = False
  for _ in range(3):
    assert _login(client, "ninguem_aqui", WRONG_PASSWORD).status_code == 401
