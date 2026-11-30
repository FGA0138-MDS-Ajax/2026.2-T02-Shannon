"""Saída do grupo sem commit, usada pela exclusão de conta.

- `leave_group_no_commit(db, group, member)`: os 3 casos de "Sair do grupo", sem
  commit. Quem chama já travou o grupo.
- `leave_all_groups(db, user_id)`: aplica a regra em todos os grupos do usuário,
  sem commit, travando os grupos em ordem de id e ignorando grupo ou vínculo que
  sumiu entre a listagem e o lock.
"""

from collections.abc import Callable
from uuid import UUID

import pytest
from sqlmodel import Session, select

from app.auth.models import User
from app.group import members
from app.group import repository as group_repository
from app.group.models import Group, GroupRole, Member
from app.group.schemas import LeaveResult


def _snapshot(engine, group: Group) -> list[tuple[UUID, str]]:
  with Session(engine) as session:
    rows = session.exec(select(Member).where(Member.group_id == group.id)).all()
    return sorted((m.user_id, m.role) for m in rows)


def _leave_locked(db: Session, group: Group, user: User) -> LeaveResult:
  locked = group_repository.get_group_for_update(db, group.id)
  member = group_repository.get_member(db, group.id, user.id)
  return members.leave_group_no_commit(db, locked, member)


# --- leave_group_no_commit: os mesmos 3 casos da rota /leave


def test_last_member_deletes_the_group(test_engine, user, group_factory):
  group = group_factory(admin=user)

  with Session(test_engine) as db:
    result = _leave_locked(db, group, user)
    db.commit()

  assert result == LeaveResult(group_deleted=True, promoted_user_id=None)
  with Session(test_engine) as session:
    assert session.get(Group, group.id) is None


def test_sole_admin_promotes_the_oldest_member(
  test_engine, user, other_user, group_factory, member_factory
):
  group = group_factory(admin=user)
  member_factory(group, other_user)

  with Session(test_engine) as db:
    result = _leave_locked(db, group, user)
    db.commit()

  assert result == LeaveResult(group_deleted=False, promoted_user_id=other_user.id)
  assert _snapshot(test_engine, group) == [(other_user.id, GroupRole.ADMIN)]


def test_plain_member_just_leaves(
  test_engine, user, other_user, group_factory, member_factory
):
  group = group_factory(admin=other_user)
  member_factory(group, user)

  with Session(test_engine) as db:
    result = _leave_locked(db, group, user)
    db.commit()

  assert result == LeaveResult(group_deleted=False, promoted_user_id=None)
  assert _snapshot(test_engine, group) == [(other_user.id, GroupRole.ADMIN)]


@pytest.mark.parametrize("case", ["ultimo", "admin_unico", "membro"])
def test_does_not_commit(
  test_engine, user, other_user, group_factory, member_factory, case
):
  if case == "ultimo":
    group = group_factory(admin=user)
  elif case == "admin_unico":
    group = group_factory(admin=user)
    member_factory(group, other_user)
  else:
    group = group_factory(admin=other_user)
    member_factory(group, user)
  before = _snapshot(test_engine, group)

  with Session(test_engine) as db:
    _leave_locked(db, group, user)
    db.rollback()

  with Session(test_engine) as session:
    assert session.get(Group, group.id) is not None
  assert _snapshot(test_engine, group) == before


# --- leave_all_groups


def test_leaves_every_group_with_the_right_rule(
  test_engine, user, other_user, make_users, group_factory, member_factory
):
  ((plain, _),) = make_users(1)
  alone = group_factory(admin=user)
  sole_admin = group_factory(admin=user)
  member_factory(sole_admin, other_user)
  two_admins = group_factory(admin=user)
  member_factory(two_admins, other_user, GroupRole.ADMIN)
  member_factory(two_admins, plain)
  as_member = group_factory(admin=other_user)
  member_factory(as_member, user)

  with Session(test_engine) as db:
    members.leave_all_groups(db, user.id)
    db.commit()

  with Session(test_engine) as session:
    assert session.get(Group, alone.id) is None
  assert _snapshot(test_engine, sole_admin) == [(other_user.id, GroupRole.ADMIN)]
  assert _snapshot(test_engine, two_admins) == sorted(
    [(other_user.id, GroupRole.ADMIN), (plain.id, GroupRole.MEMBER)]
  )
  assert _snapshot(test_engine, as_member) == [(other_user.id, GroupRole.ADMIN)]


def test_user_without_groups_is_a_no_op(test_engine, user, other_user, group_factory):
  untouched = group_factory(admin=other_user)

  with Session(test_engine) as db:
    members.leave_all_groups(db, user.id)
    db.commit()

  assert _snapshot(test_engine, untouched) == [(other_user.id, GroupRole.ADMIN)]


def test_leave_all_groups_does_not_commit(
  test_engine, user, other_user, group_factory, member_factory
):
  alone = group_factory(admin=user)
  shared = group_factory(admin=user)
  member_factory(shared, other_user)
  before = _snapshot(test_engine, shared)

  with Session(test_engine) as db:
    members.leave_all_groups(db, user.id)
    db.rollback()

  with Session(test_engine) as session:
    assert session.get(Group, alone.id) is not None
  assert _snapshot(test_engine, shared) == before


def test_locks_groups_in_ascending_id_order(
  test_engine, user, group_factory, monkeypatch: pytest.MonkeyPatch
):
  """Ordem fixa: duas exclusões com grupos em comum não se travam (deadlock)."""
  groups = [group_factory(admin=user) for _ in range(5)]
  locked: list[UUID] = []
  real_lock: Callable = group_repository.get_group_for_update

  def spy(db, group_id):
    locked.append(group_id)
    return real_lock(db, group_id)

  monkeypatch.setattr(group_repository, "get_group_for_update", spy)

  with Session(test_engine) as db:
    members.leave_all_groups(db, user.id)
    db.rollback()

  assert locked == sorted(g.id for g in groups)


def test_skips_group_or_membership_gone_after_listing(
  test_engine, user, other_user, group_factory, member_factory, monkeypatch
):
  """A lista de grupos é lida antes do lock e pode ficar velha."""
  removed = group_factory(admin=other_user)
  member_factory(removed, user)
  deleted = group_factory(admin=other_user)
  member_factory(deleted, user)
  normal = group_factory(admin=user)
  real_list = group_repository.list_group_ids_of_user

  def stale_list(db, user_id):
    ids = real_list(db, user_id)
    # Entre a listagem e o lock, outra transação muda os grupos.
    with Session(test_engine) as other:
      other.delete(other.get(Member, (removed.id, user.id)))
      other.delete(other.get(Group, deleted.id))
      other.commit()
    return ids

  monkeypatch.setattr(group_repository, "list_group_ids_of_user", stale_list)

  with Session(test_engine) as db:
    members.leave_all_groups(db, user.id)
    db.commit()

  with Session(test_engine) as session:
    assert session.get(Group, normal.id) is None
    assert session.get(Group, removed.id) is not None
  assert _snapshot(test_engine, removed) == [(other_user.id, GroupRole.ADMIN)]
