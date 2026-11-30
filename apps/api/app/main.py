from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded

from app.auth.router import auth_router
from app.checkins.router import check_ins_router
from app.config import Settings, settings
from app.goals.router import goals_router
from app.group.feed import feed_router
from app.group.habits import group_habits_router
from app.group.ranking import ranking_router
from app.group.responses import EXAMPLE_GROUP_STATS_EMPTY
from app.group.router import group_router
from app.group.stats import stats_router
from app.habits.router import habit_router
from app.photos.router import photos_router
from app.rate_limit import (
  AccountRateLimitedError,
  limiter,
  rate_limit_exceeded_handler,
  warn_about_unsafe_setup,
)
from app.statistics.router import statistics_router
from app.validation import validation_exception_handler


@asynccontextmanager
async def lifespan(app: FastAPI):
  yield


def docs_urls(cfg: Settings) -> dict[str, str | None]:
  """Argumentos do FastAPI que desligam a documentação em produção.

  Em produção `/docs`, `/redoc` e `/openapi.json` ficam fechados, a menos que
  `ENABLE_DOCS=true` (ex.: apresentações). Fora de produção, mantém o padrão.
  """
  if cfg.is_production and not cfg.ENABLE_DOCS:
    return {"docs_url": None, "redoc_url": None, "openapi_url": None}
  return {}


def cors_options(cfg: Settings) -> dict[str, Any]:
  """Argumentos do `CORSMiddleware`.

  A API autentica por `Authorization: Bearer`, sem cookies, então não há
  credenciais. Métodos e cabeçalhos ficam restritos ao que o app usa.
  """
  return {
    "allow_origins": cfg.cors_origins_list,
    "allow_credentials": False,
    "allow_methods": ["GET", "POST", "PUT", "PATCH", "DELETE"],
    "allow_headers": ["Authorization", "Content-Type"],
    # O navegador só deixa o JS ler cabeçalhos fora da lista básica se o
    # servidor liberar; o 429 manda o `Retry-After`.
    "expose_headers": ["Retry-After"],
    "max_age": 600,
  }


app = FastAPI(lifespan=lifespan, **docs_urls(settings))

# Rate limit (SEC-2a) e validação em português. As respostas dos handlers passam pelo CORS abaixo.
app.state.limiter = limiter
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)
app.add_exception_handler(AccountRateLimitedError, rate_limit_exceeded_handler)
warn_about_unsafe_setup(settings)

# Middlewares

# CORS
app.add_middleware(CORSMiddleware, **cors_options(settings))

# Routers

app.include_router(auth_router)
app.include_router(habit_router)
app.include_router(check_ins_router)
app.include_router(goals_router)
app.include_router(statistics_router)
app.include_router(group_router)
app.include_router(group_habits_router)
app.include_router(feed_router)
app.include_router(ranking_router)
app.include_router(stats_router)
app.include_router(photos_router)


_default_openapi = app.openapi
_openapi_patched = False


def custom_openapi() -> dict[str, Any]:
  """OpenAPI padrão, com os `null` dos exemplos reinseridos.

  O FastAPI monta o OpenAPI com `exclude_none=True` e apaga todo valor `null`,
  inclusive dentro dos exemplos. Sem isto, o Swagger do `/stats` mostraria o
  exemplo sem as chaves `most_consistent` e `best_record`, escondendo que elas
  podem ser `null`.
  """
  global _openapi_patched
  schema = _default_openapi()
  if not _openapi_patched:
    examples = schema["paths"]["/groups/{group_id}/stats"]["get"]["responses"]["200"][
      "content"
    ]["application/json"]["examples"]
    examples["sem_pontuacao"]["value"] = EXAMPLE_GROUP_STATS_EMPTY
    _openapi_patched = True
  return schema


app.openapi = custom_openapi  # type: ignore[method-assign]


@app.get("/")
async def root():
  return "OK"
