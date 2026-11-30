"""Exclusão de conta (LGPD): rota DELETE /auth/session/me.

Apaga a conta e tudo o que é só do usuário. Nos grupos, aplica a mesma regra de
"Sair do grupo" (`/groups/{id}/leave`) em cada um. Dados das outras pessoas ficam.
"""

from collections.abc import Iterator
from datetime import date
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import Engine
from sqlmodel import Session, func, select

from app.auth import service as auth_service
from app.auth.models import User
from app.auth.security import hash_password
from app.auth.session.models import AuthSession
from app.auth.session.service import start_session
from app.checkins import service as checkins_service
from app.checkins.models import CheckIn, CheckInHabit
from app.goals.models import Goal
from app.group.models import Group, GroupRole, Member
from app.habits.models import Habit
from app.photos import service as photos_service
from app.photos.models import CheckInPhoto
from app.storage.fake import FakeStorage
from tests.conftest import _auth_headers, _create_user
from tests.group.fixtures import _add_member, _make_group, _make_group_habit, _sp

URL = "/auth/session/me"
PASSWORD = "senha-atual-123"


# --- apoio


@pytest.fixture
def fake_storage(monkeypatch: pytest.MonkeyPatch) -> FakeStorage:
  """`FakeStorage` isolado mesmo com `.env` em R2.

  O service da conta deve importar `get_storage` no módulo, para ser trocado aqui.
  """
  storage = FakeStorage()
  for module in (auth_service, photos_service, checkins_service):
    monkeypatch.setattr(module, "get_storage", lambda: storage, raising=False)
  return storage


@pytest.fixture
def me(test_engine: Engine, user: User) -> User:
  """O `user` com uma senha de verdade, para conferir na exclusão."""
  return _set_password(test_engine, user)


def _set_password(engine: Engine, user: User) -> User:
  with Session(engine) as session:
    db_user = session.get(User, user.id)
    db_user.password_hash = hash_password(PASSWORD)
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    return db_user


def _delete(client: TestClient, user: User, password: str = PASSWORD):
  return client.request(
    "DELETE", URL, headers=_auth_headers(user), json={"current_password": password}
  )


def _count(engine: Engine, model, *where) -> int:
  with Session(engine) as session:
    return session.exec(select(func.count()).select_from(model).where(*where)).one()


def _get(engine: Engine, model, key):
  with Session(engine) as session:
    return session.get(model, key)


def _jpeg() -> bytes:
  buffer = BytesIO()
  Image.new("RGB", (64, 64), (20, 120, 200)).save(buffer, "JPEG")
  return buffer.getvalue()


def _upload_photo(client: TestClient, check_in: CheckIn, owner: User) -> None:
  response = client.put(
    f"/check-ins/{check_in.id}/photo",
    headers=_auth_headers(owner),
    files={"photo": ("foto.jpg", _jpeg(), "image/jpeg")},
  )
  assert response.status_code == 200, response.text


def _photo_keys(engine: Engine, check_in: CheckIn) -> set[str]:
  with Session(engine) as session:
    photo = session.get(CheckInPhoto, check_in.id)
    return {photo.full_key, photo.thumbnail_key}


@pytest.fixture
def no_storage(fake_storage: FakeStorage) -> Iterator[None]:
  """Para os testes que não envolvem fotos, mas não podem tocar no R2."""
  yield


# --- caminho feliz


@pytest.mark.usefixtures("no_storage")
def test_deletes_account_without_data_and_answers_204(client, test_engine, me):
  response = _delete(client, me)

  assert response.status_code == 204
  assert response.content == b""
  assert _get(test_engine, User, me.id) is None


@pytest.mark.usefixtures("no_storage")
def test_deletes_personal_habits_goals_and_check_ins(
  client, test_engine, me, habit_factory, goal_factory, check_in_factory
):
  habit = habit_factory(author=me)
  finished = habit_factory(author=me, finished=True)
  goal = goal_factory(habit)
  check_in = check_in_factory([habit, finished], user=me)

  assert _delete(client, me).status_code == 204

  assert _count(test_engine, Habit, Habit.author_user_id == me.id) == 0
  assert _get(test_engine, Goal, goal.id) is None
  assert _count(test_engine, CheckIn, CheckIn.user_id == me.id) == 0
  assert _count(test_engine, CheckInHabit, CheckInHabit.check_in_id == check_in.id) == 0


@pytest.mark.usefixtures("no_storage")
def test_ends_all_sessions(client, test_engine, me):
  with Session(test_engine) as session:
    tokens = [start_session(session, me.id) for _ in range(2)]
    session.commit()

  assert _delete(client, me).status_code == 204

  assert _count(test_engine, AuthSession, AuthSession.user_id == me.id) == 0
  for token in tokens:
    refresh = client.post("/auth/refresh", json={"refresh_token": token.refresh_token})
    assert refresh.status_code == 401


@pytest.mark.usefixtures("no_storage")
def test_access_token_stops_working(client, me):
  headers = _auth_headers(me)

  assert _delete(client, me).status_code == 204

  assert client.get(URL, headers=headers).status_code == 401
  assert client.get("/habits", headers=headers).status_code == 401


@pytest.mark.usefixtures("no_storage")
def test_username_and_email_become_available(client, me):
  assert _delete(client, me).status_code == 204

  response = client.post(
    "/auth/signup",
    json={
      "name": "Outra pessoa",
      "username": me.username,
      "email": me.email,
      "password": PASSWORD,
    },
  )
  assert response.status_code == 201, response.text


# --- fotos


def test_deletes_photos_from_database_and_storage(
  client, test_engine, me, habit_factory, check_in_factory, fake_storage
):
  check_in = check_in_factory(habit_factory(author=me), user=me)
  _upload_photo(client, check_in, me)
  assert len(fake_storage.objects) == 2

  assert _delete(client, me).status_code == 204

  assert _get(test_engine, CheckInPhoto, check_in.id) is None
  assert fake_storage.objects == {}


def test_keeps_photos_of_other_users(
  client, test_engine, me, other_user, habit_factory, check_in_factory, fake_storage
):
  mine = check_in_factory(habit_factory(author=me), user=me)
  theirs = check_in_factory(habit_factory(author=other_user), user=other_user)
  _upload_photo(client, mine, me)
  _upload_photo(client, theirs, other_user)
  their_keys = _photo_keys(test_engine, theirs)

  assert _delete(client, me).status_code == 204

  assert set(fake_storage.objects) == their_keys
  assert _get(test_engine, CheckInPhoto, theirs.id) is not None


def test_storage_failure_does_not_block_the_deletion(
  client, test_engine, me, habit_factory, check_in_factory, fake_storage
):
  check_in = check_in_factory(habit_factory(author=me), user=me)
  _upload_photo(client, check_in, me)
  fake_storage.fail_on_delete = True

  response = _delete(client, me)

  # A conta já saiu do banco; os objetos viram órfãos para o varredor.
  assert response.status_code == 204
  assert _get(test_engine, User, me.id) is None
  assert len(fake_storage.objects) == 2


# --- grupos: a mesma regra de "Sair do grupo"


@pytest.mark.usefixtures("no_storage")
def test_group_where_user_is_the_only_member_is_deleted(client, test_engine, me):
  group = _make_group(test_engine, admin=me)
  group_habit = _make_group_habit(test_engine, group)

  assert _delete(client, me).status_code == 204

  assert _get(test_engine, Group, group.id) is None
  assert _get(test_engine, Habit, group_habit.id) is None


@pytest.mark.usefixtures("no_storage")
def test_sole_admin_passes_the_role_to_the_oldest_member(
  client, test_engine, me, other_user
):
  newer = _create_user(test_engine, "novato")
  group = _make_group(test_engine, admin=me)
  _add_member(test_engine, group, newer, joined_at=_sp(date(2026, 10, 20)))
  _add_member(test_engine, group, other_user, joined_at=_sp(date(2026, 10, 5)))

  assert _delete(client, me).status_code == 204

  assert _get(test_engine, Group, group.id) is not None
  assert _get(test_engine, Member, (group.id, other_user.id)).role == GroupRole.ADMIN
  assert _get(test_engine, Member, (group.id, newer.id)).role == GroupRole.MEMBER
  assert _count(test_engine, Member, Member.group_id == group.id) == 2


@pytest.mark.usefixtures("no_storage")
def test_admin_with_another_admin_just_leaves(client, test_engine, me, other_user):
  plain = _create_user(test_engine, "comum")
  group = _make_group(test_engine, admin=me)
  _add_member(test_engine, group, other_user, role=GroupRole.ADMIN)
  _add_member(test_engine, group, plain)

  assert _delete(client, me).status_code == 204

  assert _get(test_engine, Member, (group.id, other_user.id)).role == GroupRole.ADMIN
  assert _get(test_engine, Member, (group.id, plain.id)).role == GroupRole.MEMBER
  assert _count(test_engine, Member, Member.group_id == group.id) == 2


@pytest.mark.usefixtures("no_storage")
def test_plain_member_just_leaves(client, test_engine, me, other_user):
  group = _make_group(test_engine, admin=other_user)
  _add_member(test_engine, group, me)

  assert _delete(client, me).status_code == 204

  assert _get(test_engine, Group, group.id) is not None
  assert _get(test_engine, Member, (group.id, me.id)) is None
  assert _get(test_engine, Member, (group.id, other_user.id)).role == GroupRole.ADMIN


@pytest.mark.usefixtures("no_storage")
def test_ended_group_also_gets_a_new_admin(client, test_engine, me, other_user):
  group = _make_group(
    test_engine, admin=me, starts_on=date(2026, 10, 1), ends_on=date(2026, 10, 15)
  )
  _add_member(test_engine, group, other_user)

  assert _delete(client, me).status_code == 204

  assert _get(test_engine, Member, (group.id, other_user.id)).role == GroupRole.ADMIN


@pytest.mark.usefixtures("no_storage")
def test_handles_every_group_of_the_user(client, test_engine, me, other_user):
  alone = _make_group(test_engine, admin=me)
  shared = _make_group(test_engine, admin=me)
  _add_member(test_engine, shared, other_user)
  as_member = _make_group(test_engine, admin=other_user)
  _add_member(test_engine, as_member, me)

  assert _delete(client, me).status_code == 204

  assert _count(test_engine, Member, Member.user_id == me.id) == 0
  assert _get(test_engine, Group, alone.id) is None
  assert _get(test_engine, Member, (shared.id, other_user.id)).role == GroupRole.ADMIN
  assert _get(test_engine, Group, as_member.id) is not None


@pytest.mark.usefixtures("no_storage")
def test_keeps_group_habits_and_check_ins_of_other_members(
  client, test_engine, me, other_user, check_in_factory
):
  group = _make_group(test_engine, admin=me)
  _add_member(test_engine, group, other_user)
  group_habit = _make_group_habit(test_engine, group)
  mine = check_in_factory(group_habit, user=me)
  theirs = check_in_factory(group_habit, user=other_user)

  assert _delete(client, me).status_code == 204

  assert _get(test_engine, Habit, group_habit.id) is not None
  assert _get(test_engine, CheckIn, mine.id) is None
  assert _get(test_engine, CheckIn, theirs.id) is not None
  assert _count(test_engine, CheckInHabit, CheckInHabit.check_in_id == theirs.id) == 1


# --- recusas: nada muda


def test_wrong_password_answers_400_and_changes_nothing(
  client, test_engine, me, other_user, habit_factory, check_in_factory, fake_storage
):
  group = _make_group(test_engine, admin=me)
  _add_member(test_engine, group, other_user)
  habit = habit_factory(author=me)
  check_in = check_in_factory(habit, user=me)
  _upload_photo(client, check_in, me)

  response = _delete(client, me, password="senha-errada-123")

  assert response.status_code == 400
  assert response.json() == {"detail": "Senha atual incorreta."}
  assert _get(test_engine, User, me.id) is not None
  assert _get(test_engine, Habit, habit.id) is not None
  assert _get(test_engine, Member, (group.id, me.id)).role == GroupRole.ADMIN
  assert _get(test_engine, Member, (group.id, other_user.id)).role == GroupRole.MEMBER
  assert len(fake_storage.objects) == 2


@pytest.mark.usefixtures("no_storage")
def test_password_keeps_its_spaces(client, test_engine, me):
  response = _delete(client, me, password=f" {PASSWORD} ")

  assert response.status_code == 400
  assert _get(test_engine, User, me.id) is not None


@pytest.mark.usefixtures("no_storage")
@pytest.mark.parametrize(
  ("headers", "detail"),
  [
    ({}, "Não autenticado."),
    ({"Authorization": "Bearer token-invalido"}, "Token inválido."),
  ],
)
def test_requires_authentication(client, test_engine, me, headers, detail):
  response = client.request(
    "DELETE", URL, headers=headers, json={"current_password": PASSWORD}
  )

  assert response.status_code == 401
  assert response.json() == {"detail": detail}
  assert _get(test_engine, User, me.id) is not None


@pytest.mark.usefixtures("no_storage")
@pytest.mark.parametrize(
  "body",
  [
    None,
    {},
    {"current_password": ""},
    {"current_password": None},
    {"current_password": 123},
    {"current_password": "senha\x00nul"},
  ],
  ids=["sem-corpo", "vazio", "senha-vazia", "senha-nula", "senha-numero", "senha-nul"],
)
def test_invalid_body_answers_422_and_changes_nothing(client, test_engine, me, body):
  kwargs = {} if body is None else {"json": body}
  response = client.request("DELETE", URL, headers=_auth_headers(me), **kwargs)

  assert response.status_code == 422, response.text
  assert _get(test_engine, User, me.id) is not None


# --- documentação


def test_openapi_documents_the_route(client):
  spec = client.get("/openapi.json").json()
  operation = spec["paths"][URL]["delete"]

  assert operation["summary"] == "Excluir conta"
  assert set(operation["responses"]) == {"204", "400", "401", "422"}
  ref = operation["requestBody"]["content"]["application/json"]["schema"]["$ref"]
  body = spec["components"]["schemas"][ref.rsplit("/", 1)[-1]]
  assert body["required"] == ["current_password"]
