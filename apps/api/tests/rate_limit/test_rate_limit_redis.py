"""SEC-2a: o mesmo rate limit com Redis de verdade (o que a produção usa, SEC-2b).

Sobe um Redis descartável (testcontainers) e confere o que o código usa do
contador: limite por rota com 429 e `Retry-After`, limite por conta no login
(`test`/`hit`/`clear`) e a queda do Redis sem derrubar a API.
"""

import time
from collections.abc import Iterator

import pytest
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from testcontainers.community.redis import RedisContainer

from app import rate_limit
from app.rate_limit import (
  AccountRateLimitedError,
  check_login_account,
  clear_login_failures,
  ip_key,
  rate_limit_exceeded_handler,
  register_login_failure,
)


@pytest.fixture(autouse=True)
def run_before() -> Iterator[None]:
  """Não usa o Postgres: substitui o `run_before` da raiz."""
  yield


@pytest.fixture(scope="module")
def redis_uri() -> Iterator[str]:
  with RedisContainer("redis:7-alpine") as container:
    host = container.get_container_host_ip()
    port = container.get_exposed_port(6379)
    yield f"redis://{host}:{port}"


def _limiter(uri: str) -> Limiter:
  return Limiter(
    key_func=ip_key,
    storage_uri=uri,
    storage_options={"socket_connect_timeout": 2, "socket_timeout": 2},
    key_style="endpoint",
    headers_enabled=False,
    swallow_errors=True,
    in_memory_fallback_enabled=True,
  )


def _app(limiter: Limiter) -> FastAPI:
  app = FastAPI()
  app.state.limiter = limiter
  app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)

  @app.get("/item/{item_id}")
  @limiter.limit("2/minute")
  def item(request: Request, item_id: str) -> str:
    return item_id

  return app


def test_route_limit_with_redis(redis_uri: str) -> None:
  limiter = _limiter(redis_uri)
  limiter.reset()
  client = TestClient(_app(limiter))

  assert client.get("/item/a").status_code == 200
  assert client.get("/item/b").status_code == 200
  blocked = client.get("/item/c")

  assert blocked.status_code == 429
  assert 1 <= int(blocked.headers["Retry-After"]) <= 60
  # Outro IP tem contador próprio.
  assert (
    client.get("/item/d", headers={"X-Forwarded-For": "8.8.8.8"}).status_code == 200
  )


def test_login_account_limit_with_redis(
  redis_uri: str, monkeypatch: pytest.MonkeyPatch
) -> None:
  limiter = _limiter(redis_uri)
  limiter.reset()
  monkeypatch.setattr(rate_limit, "limiter", limiter)
  monkeypatch.setattr(
    rate_limit.settings, "RATE_LIMIT_LOGIN_ACCOUNT", "3/minute;10/hour"
  )

  for _ in range(3):
    check_login_account("maria")
    register_login_failure("maria")

  with pytest.raises(AccountRateLimitedError) as blocked:
    check_login_account("maria")
  assert 1 <= blocked.value.retry_after <= 60

  check_login_account("joao")  # outra conta segue livre

  # O login não vai para o Redis em texto: a chave usa o hash dele.
  keys = [key.decode() for key in limiter._storage.storage.keys("*")]
  assert keys and not any("maria" in key for key in keys)

  clear_login_failures("maria")
  check_login_account("maria")  # zerado pelo login certo
  assert limiter._storage.storage.keys("*") == []


def test_api_keeps_answering_when_redis_is_down(
  monkeypatch: pytest.MonkeyPatch,
) -> None:
  # Porta sem nada escutando: a conexão é recusada na hora.
  limiter = _limiter("redis://127.0.0.1:1")
  monkeypatch.setattr(rate_limit, "limiter", limiter)
  client = TestClient(_app(limiter))

  started = time.monotonic()
  assert [client.get(f"/item/{n}").status_code for n in range(3)] == [200, 200, 429]
  check_login_account("maria")  # sem exceção: login liberado
  register_login_failure("maria")
  assert time.monotonic() - started < 10
