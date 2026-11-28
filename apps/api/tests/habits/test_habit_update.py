"""`PATCH /habits/{id}`: o próprio hábito, o de outra pessoa e dados inválidos."""

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from app.habits.models import Habit


def test_edita_o_proprio_habito(
  client: TestClient, auth_headers, habit_factory, test_engine
):
  habito = habit_factory(name="Correr", description="Todo dia")

  resposta = client.patch(
    f"/habits/{habito.id}",
    headers=auth_headers,
    json={"name": "Correr de manhã", "category": "corrida"},
  )

  assert resposta.status_code == 200, resposta.text
  corpo = resposta.json()
  assert corpo["name"] == "Correr de manhã"
  assert corpo["category"] == "corrida"
  # Só muda o que foi enviado.
  assert corpo["description"] == "Todo dia"
  with Session(test_engine) as session:
    salvo = session.get(Habit, habito.id)
    assert salvo.name == "Correr de manhã"
    assert salvo.description == "Todo dia"


@pytest.mark.parametrize("publico", [False, True])
def test_habito_de_outro_usuario_nao_e_editado(
  client: TestClient,
  auth_headers,
  other_user,
  habit_factory,
  test_engine,
  publico,
):
  habito = habit_factory(author=other_user, name="Do outro", is_public=publico)

  resposta = client.patch(
    f"/habits/{habito.id}", headers=auth_headers, json={"name": "Invadido"}
  )

  assert resposta.status_code in (403, 404), resposta.text
  with Session(test_engine) as session:
    assert session.get(Habit, habito.id).name == "Do outro"


@pytest.mark.parametrize(
  "corpo",
  [
    {"name": None},
    {"name": ""},
    {"category": None},
    {"category": "categoria-que-nao-existe"},
    {"is_public": None},
    {"target_end_date": "amanhã"},
  ],
)
def test_dados_invalidos_retornam_422(
  client: TestClient, auth_headers, habit_factory, test_engine, corpo
):
  habito = habit_factory(name="Correr")

  resposta = client.patch(f"/habits/{habito.id}", headers=auth_headers, json=corpo)

  assert resposta.status_code == 422, resposta.text
  with Session(test_engine) as session:
    assert session.get(Habit, habito.id).name == "Correr"
