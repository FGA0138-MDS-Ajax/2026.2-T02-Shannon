"""Base dos testes de ponta a ponta (E2E) da API.

Um teste E2E faz o que uma pessoa faria no app, em sequência, usando só dados
devolvidos pela própria API: o token vem do `/auth/signup`, o id do hábito vem
do `POST /habits`, e assim por diante. Nada de factory gravando no banco e nada
de token fabricado.

Os mesmos fluxos rodam em dois modos, escolhidos pela variável `E2E_BASE_URL`:
  sem ela: em processo, pelo `TestClient`, com o Postgres do testcontainers e o
           armazenamento em memória (é o que o CI faz);
  com ela: pela rede, contra uma API já publicada (smoke test). Nada local é
           criado: nem container, nem banco, nem limpeza de storage.

Comandos:
  uv run pytest -m e2e                          # fluxos E2E, em processo
  uv run pytest -m "not e2e"                    # a suíte rápida, sem os fluxos
  E2E_BASE_URL=https://... uv run pytest -m e2e # os fluxos contra um deploy
"""

from __future__ import annotations

import os
import time
from collections.abc import Iterator

import httpx
import pytest

from tests.support.reset import clean_database, clear_memory_storage

E2E_DIR = "tests/e2e"
ESPERA_MAXIMA_429 = 65  # segundos: cobre a janela de 1 minuto do rate limit


def _base_url() -> str | None:
  """A URL da API publicada, sem a barra final; `None` no modo em processo."""
  url = os.environ.get("E2E_BASE_URL", "").strip().rstrip("/")
  return url or None


def pytest_collection_modifyitems(items: list[pytest.Item]) -> None:
  """Põe o marcador `e2e` em todo teste desta pasta.

  Assim ninguém precisa lembrar de marcar cada arquivo, e `-m "not e2e"`
  nunca deixa um fluxo escapar para a suíte rápida.
  """
  for item in items:
    if E2E_DIR in item.path.as_posix():
      item.add_marker(pytest.mark.e2e)


class ClienteRemoto(httpx.Client):
  """`httpx.Client` que respeita o `Retry-After` de um 429, uma vez só.

  Uma API publicada pode ter rate limit; os fluxos não devem falhar só porque
  o limite da janela foi atingido. Se a segunda tentativa também vier com 429,
  o 429 é devolvido e o passo falha mostrando a resposta.
  """

  def send(self, request: httpx.Request, **kwargs) -> httpx.Response:
    try:
      resposta = super().send(request, **kwargs)
    except httpx.TransportError as erro:
      pytest.fail(
        f"Sem resposta de {self.base_url} em {request.method} {request.url.path}: "
        f"{type(erro).__name__}: {erro}. Confira a E2E_BASE_URL e se a API está no ar.",
        pytrace=False,
      )
    if resposta.status_code != 429:
      return resposta
    try:
      espera = float(resposta.headers.get("Retry-After", ""))
    except ValueError:
      return resposta
    resposta.close()
    time.sleep(min(max(espera, 0), ESPERA_MAXIMA_429))
    return super().send(request, **kwargs)


@pytest.fixture(autouse=True)
def run_before(request: pytest.FixtureRequest) -> Iterator[None]:
  """Banco limpo em volta de cada fluxo, só no modo em processo.

  No modo URL o banco é o do ambiente testado: não há o que criar nem apagar.
  """
  if _base_url():
    yield
    return
  with clean_database(request.getfixturevalue("connection_url")):
    yield


@pytest.fixture(autouse=True)
def clear_storage() -> Iterator[None]:
  """Esvazia o storage em memória, só no modo em processo."""
  yield
  if not _base_url():
    clear_memory_storage()


@pytest.fixture
def api(request: pytest.FixtureRequest) -> Iterator[httpx.Client]:
  """Cliente HTTP dos fluxos E2E, em processo ou contra a API publicada.

  Cada função de teste é um fluxo. Em processo, o `run_before` apaga o banco
  depois dela, então um fluxo nunca enxerga os dados do outro. Contra uma API
  publicada, os fluxos se isolam por usar cadastros com nomes únicos.
  """
  base_url = _base_url()
  if base_url is None:
    yield request.getfixturevalue("client")
    return
  with ClienteRemoto(base_url=base_url, timeout=30) as cliente:
    yield cliente
