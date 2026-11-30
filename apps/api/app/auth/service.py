from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app.auth import repository as auth_repository
from app.auth import security, tokens
from app.auth.exceptions import (
  EmailTakenError,
  InvalidCredentialsError,
  UsernameTakenError,
  WrongCurrentPasswordError,
)
from app.auth.models import User
from app.auth.schemas import (
  AccountDelete,
  PasswordChange,
  SignupRequest,
  SignupResponse,
  TokenResponse,
  UserPublic,
  UserUpdate,
)
from app.auth.security import hash_password
from app.auth.session import repository as session_repository
from app.auth.session.service import start_session
from app.auth.tokens import TokenExpiredError, TokenInvalidError
from app.checkins import repository as checkins_repository
from app.config import settings
from app.group.members import leave_all_groups
from app.photos.cleanup import delete_objects_safely
from app.photos.repository import list_photo_keys
from app.storage.dependencies import get_storage


def _ensure_available(db: Session, username: str | None, email: str | None) -> None:
  """Levanta `UsernameTakenError` ou `EmailTakenError` se já estiverem em uso.

  `None` pula a consulta daquele campo (na edição, o valor não mudou).
  """
  if username is not None and (
    auth_repository.get_user_by_username(db, username) is not None
  ):
    raise UsernameTakenError
  if email is not None and auth_repository.get_user_by_email(db, email) is not None:
    raise EmailTakenError


def register_user(db: Session, data: SignupRequest) -> SignupResponse:
  """Cria a conta e a primeira sessão no mesmo commit.

  A checagem prévia dá a mensagem certa no caso comum. Se outro cadastro igual
  for gravado entre a checagem e o INSERT, o UNIQUE do banco gera
  `IntegrityError` (no flush ou no commit): desfaz tudo e checa de novo.
  """
  _ensure_available(db, data.username, data.email)

  user = User(
    name=data.name,
    username=data.username,
    email=data.email,
    password_hash=hash_password(data.password),
  )

  try:
    db.add(user)
    db.flush()
    token = start_session(db, user.id)
    db.commit()
  except IntegrityError:
    db.rollback()
    _ensure_available(db, data.username, data.email)
    raise

  return SignupResponse(user=UserPublic.model_validate(user), token=token)


def refresh_session(db: Session, refresh_token: str) -> TokenResponse:
  """Renova o par de tokens trocando o jti da sessão.

  Se o refresh não for o atual da sessão (reuso), apaga a sessão e
  levanta `TokenInvalidError`.
  """
  payload = tokens.decode_token(refresh_token, "refresh")

  sid = UUID(payload["sid"])
  jti = UUID(payload["jti"])

  new_jti = uuid4()
  new_expires_at = datetime.now(UTC) + timedelta(
    days=settings.REFRESH_TOKEN_EXPIRE_DAYS
  )

  user_id = session_repository.rotate_session(db, sid, jti, new_jti, new_expires_at)

  if user_id:
    user_id_str = str(user_id)
    sid_str = str(sid)
    new_jti_str = str(new_jti)

    token_response = tokens.create_token_pair(user_id_str, sid_str, new_jti_str)
    db.commit()
    return token_response

  else:
    session_repository.delete_session(db, sid)
    db.commit()
    raise TokenInvalidError


_DUMMY_HASH = hash_password("senha-ficticia-para-igualar-tempo")


def login(db: Session, username: str, password: str) -> TokenResponse:
  """Autentica por username ou e-mail e cria uma sessão nova.

  Levanta `InvalidCredentialsError` se o usuário não existir ou a senha
  estiver errada.
  """
  if "@" in username:
    user = auth_repository.get_user_by_email(db, username)

  else:
    user = auth_repository.get_user_by_username(db, username)

  if user is None:
    security.verify_password(password, _DUMMY_HASH)
    raise InvalidCredentialsError

  response_verify = security.verify_password(password, user.password_hash)

  if response_verify:
    token = start_session(db, user.id)
    db.commit()
    return token

  else:
    raise InvalidCredentialsError


def logout_session(db: Session, refresh_token: str) -> None:
  """Encerra a sessão do refresh token. Nunca falha (logout é idempotente).

  Token inválido ou expirado não apaga nada. A sessão é apagada pelo `sid`,
  sem conferir o `jti`: um refresh antigo da mesma sessão também a encerra.
  """
  try:
    payload = tokens.decode_token(refresh_token, "refresh")
    sid = UUID(payload["sid"])
  except (TokenExpiredError, TokenInvalidError, KeyError, ValueError, TypeError):
    return

  session_repository.delete_session(db, sid)
  db.commit()


def change_password(db: Session, user: User, data: PasswordChange) -> TokenResponse:
  """Troca a senha, encerra todas as sessões e abre uma nova para este aparelho.

  Levanta `WrongCurrentPasswordError` se a senha atual não conferir; nesse caso
  nada muda. O access token não diz qual é a sessão deste aparelho, então todas
  são apagadas, inclusive a atual, e uma nova é aberta. Tudo sai num commit só:
  ou a senha mudou e as sessões foram trocadas, ou nada mudou.
  """
  if not security.verify_password(data.current_password, user.password_hash):
    raise WrongCurrentPasswordError

  try:
    user.password_hash = hash_password(data.new_password)
    db.add(user)
    session_repository.delete_user_sessions(db, user.id)
    token = start_session(db, user.id)
    db.commit()
  except Exception:
    db.rollback()
    raise

  return token


def update_account(db: Session, user: User, data: UserUpdate) -> User:
  """Altera nome, username e e-mail do usuário logado; só os campos enviados.

  Levanta `WrongCurrentPasswordError` se o e-mail vier com a senha atual errada
  (conferida antes da unicidade, para não revelar quais e-mails existem), e
  `UsernameTakenError` ou `EmailTakenError` se o valor for de outra conta. Valor
  igual ao atual não gera consulta nem escrita. Os tokens continuam válidos: o
  `sub` é o `id`, que não muda.
  """
  fields = data.model_dump(exclude_unset=True, exclude={"current_password"})

  if "email" in fields and not security.verify_password(
    data.current_password, user.password_hash
  ):
    raise WrongCurrentPasswordError

  changes = {
    field: value for field, value in fields.items() if value != getattr(user, field)
  }
  if not changes:
    return user

  # Checa antes de alterar o objeto: com ele alterado, o autoflush das consultas
  # gravaria o valor novo e o erro de UNIQUE sairia daqui, não do commit.
  _ensure_available(db, changes.get("username"), changes.get("email"))

  for field, value in changes.items():
    setattr(user, field, value)

  # Outra conta pode gravar o mesmo valor entre a checagem e o commit: o UNIQUE
  # do banco recusa, desfazemos e checamos de novo para dar o 409 certo.
  try:
    db.add(user)
    db.commit()
  except IntegrityError:
    db.rollback()
    _ensure_available(db, changes.get("username"), changes.get("email"))
    raise

  db.refresh(user)
  return user


def delete_account(db: Session, user: User, data: AccountDelete) -> None:
  """Apaga a conta e todos os dados só do usuário (LGPD).

  Levanta `WrongCurrentPasswordError` se a senha não conferir; nesse caso nada
  muda, nem nos grupos. Em cada grupo vale a regra de "Sair do grupo": o último
  integrante apaga o grupo e o admin único passa o papel ao membro mais antigo.
  Sessões, hábitos, metas, check-ins e fotos saem em cascata no banco. Tudo sai
  num commit só. Os objetos das fotos no bucket só são apagados depois do commit;
  se o bucket falhar, a conta continua apagada e as sobras ficam para o varredor.
  """
  if not security.verify_password(data.current_password, user.password_hash):
    raise WrongCurrentPasswordError

  # Antes de apagar: a cascata leva as linhas das fotos junto com os check-ins.
  check_in_ids = checkins_repository.list_check_in_ids_by_user(db, user.id)
  photo_keys = list_photo_keys(db, check_in_ids)

  try:
    leave_all_groups(db, user.id)
    db.delete(user)
    db.commit()
  except Exception:
    db.rollback()
    raise

  delete_objects_safely(get_storage(), photo_keys)
