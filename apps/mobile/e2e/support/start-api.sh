#!/usr/bin/env bash
# Sobe a API real para os testes E2E do app (Playwright).
#
# Usa um banco só dos testes (`habbit_e2e` por padrão), recriado do zero a cada
# execução, para não misturar com os dados de desenvolvimento. O Postgres é o
# mesmo do `docker compose up postgresql` (ou o service do CI).
#
# Variáveis aceitas:
#   E2E_DATABASE_URL  banco dos testes (padrão: postgresql://habbit:habbit@localhost:5432/habbit_e2e)
#   E2E_API_PORT      porta da API (padrão: 8100)
set -euo pipefail

API_DIR="$(cd "$(dirname "$0")/../../../api" && pwd)"
cd "$API_DIR"

export DATABASE_URL="${E2E_DATABASE_URL:-postgresql://habbit:habbit@localhost:5432/habbit_e2e}"
export DIRECT_DATABASE_URL=""
export JWT_SECRET_KEY="e2e-only-secret-key-with-at-least-32-bytes"
export CORS_ORIGINS=""
export VERCEL_ENV=""
export STORAGE_BACKEND="memory"
# Cada teste cria a sua conta e faz login: o rate limit só atrapalharia
export RATE_LIMIT_ENABLED="false"

uv run --frozen python - <<'PY'
import os
from urllib.parse import urlparse, urlunparse

import psycopg
from psycopg import sql

url = urlparse(os.environ["DATABASE_URL"].replace("postgres://", "postgresql://", 1))
name = url.path.lstrip("/")
admin = urlunparse(url._replace(path="/postgres"))

with psycopg.connect(admin, autocommit=True) as conn:
  conn.execute(sql.SQL("DROP DATABASE IF EXISTS {} WITH (FORCE)").format(sql.Identifier(name)))
  conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
print(f"Banco {name} recriado.")
PY

uv run --frozen alembic upgrade head
exec uv run --frozen uvicorn app.main:app --host 127.0.0.1 --port "${E2E_API_PORT:-8100}" --no-access-log
