"""SEC-2a: peças do rate limit que não precisam de banco."""

import logging
from datetime import timedelta
from typing import Any

import pytest
from pydantic import ValidationError
from starlette.requests import Request

from app.auth.tokens import create_access_token
from app.config import Settings
from app.rate_limit import (
  FALLBACK_RETRY_AFTER_SECONDS,
  client_ip,
  rate_limit_exceeded_handler,
  user_key,
  warn_about_unsafe_setup,
)


def _request(headers: dict[str, str] | None = None, client: Any = ("9.9.9.9", 1)):
  scope = {
    "type": "http",
    "method": "GET",
    "path": "/",
    "headers": [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()],
    "client": client,
  }
  return Request(scope)


def _settings(**overrides: Any) -> Settings:
  values: dict[str, Any] = {
    "DATABASE_URL": "postgresql://x:x@localhost/x",
    "JWT_SECRET_KEY": "x" * 32,
    "CORS_ORIGINS": "https://habbit.vercel.app",
    "VERCEL_ENV": "",
  }
  values.update(overrides)
  return Settings(_env_file=None, **values)  # type: ignore[call-arg]


# IP do cliente


def test_client_ip_uses_first_forwarded_value() -> None:
  request = _request({"X-Forwarded-For": " 1.1.1.1 , 2.2.2.2"})
  assert client_ip(request) == "1.1.1.1"


def test_client_ip_falls_back_to_connection_and_then_unknown() -> None:
  assert client_ip(_request()) == "9.9.9.9"
  assert client_ip(_request({"X-Forwarded-For": " "})) == "9.9.9.9"
  assert client_ip(_request(client=None)) == "unknown"


# Chave por usuário


def test_user_key_uses_the_token_subject() -> None:
  token, _ = create_access_token("user-123")
  request = _request({"Authorization": f"Bearer {token}"})
  assert user_key(request) == "user:user-123"


@pytest.mark.parametrize(
  "authorization",
  [
    "",
    "Bearer",
    "Basic abc",
    "Bearer token-inventado",
  ],
)
def test_user_key_falls_back_to_ip_without_a_valid_token(authorization: str) -> None:
  request = _request({"Authorization": authorization, "X-Forwarded-For": "5.5.5.5"})
  assert user_key(request) == "ip:5.5.5.5"


def test_user_key_rejects_expired_and_forged_tokens() -> None:
  expired, _ = create_access_token("user-123", expires_delta=timedelta(seconds=-1))
  forged = create_access_token("user-123")[0][:-4] + "abcd"
  for token in (expired, forged):
    request = _request({"Authorization": f"Bearer {token}"})
    assert user_key(request) == "ip:9.9.9.9"


# Configuração


def test_settings_accepts_the_default_and_compound_limits() -> None:
  cfg = _settings(RATE_LIMIT_LOGIN_ACCOUNT="5/minute;20/hour")
  assert cfg.RATE_LIMIT_PASSWORD == "5/15minutes"


@pytest.mark.parametrize("raw", ["", "cinco por minuto", "5/fortnight", "5"])
def test_settings_rejects_invalid_limits(raw: str) -> None:
  with pytest.raises(ValidationError, match="Limite inválido"):
    _settings(RATE_LIMIT_SIGNUP=raw)


@pytest.fixture
def rate_limit_log(
  caplog: pytest.LogCaptureFixture, monkeypatch: pytest.MonkeyPatch
) -> pytest.LogCaptureFixture:
  """`caplog` do logger do rate limit.

  O `fileConfig` do Alembic (rodado pelo `test_migrations.py`) desativa os
  loggers já criados; sem religar, o aviso não seria capturado.
  """
  monkeypatch.setattr(logging.getLogger("app.rate_limit"), "disabled", False)
  caplog.set_level(logging.WARNING, logger="app.rate_limit")
  return caplog


def test_warns_in_production_with_memory_storage(
  rate_limit_log: pytest.LogCaptureFixture,
) -> None:
  warn_about_unsafe_setup(_settings(VERCEL_ENV="production"))
  assert "contador em memória" in rate_limit_log.text


def test_warns_in_production_with_rate_limit_disabled(
  rate_limit_log: pytest.LogCaptureFixture,
) -> None:
  warn_about_unsafe_setup(_settings(VERCEL_ENV="production", RATE_LIMIT_ENABLED=False))
  assert "DESLIGADO" in rate_limit_log.text


@pytest.mark.parametrize(
  "overrides",
  [
    {"VERCEL_ENV": "production", "RATE_LIMIT_STORAGE_URI": "rediss://u:p@h:6379"},
    {"VERCEL_ENV": "preview"},
    {"VERCEL_ENV": ""},
  ],
)
def test_no_warning_when_setup_is_fine_or_not_production(
  rate_limit_log: pytest.LogCaptureFixture, overrides: dict[str, str]
) -> None:
  warn_about_unsafe_setup(_settings(**overrides))
  assert rate_limit_log.text == ""


# Handler do 429


def test_handler_falls_back_to_default_retry_after() -> None:
  response = rate_limit_exceeded_handler(_request(), Exception("limite"))
  assert response.status_code == 429
  assert response.headers["Retry-After"] == str(FALLBACK_RETRY_AFTER_SECONDS)
  assert b"Muitas tentativas" in response.body
