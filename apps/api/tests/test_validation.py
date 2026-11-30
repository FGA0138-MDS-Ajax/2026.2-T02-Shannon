from datetime import timedelta

from app.auth.schemas import USERNAME_PATTERN
from app.validation import _translate_error_message


def test_traduz_campo_obrigatorio_e_string_vazia() -> None:
  assert _translate_error_message({"type": "missing", "msg": "Field required"}) == (
    "Campo obrigatório."
  )
  assert (
    _translate_error_message(
      {
        "type": "string_too_short",
        "msg": "String should have at least 1 character",
        "ctx": {"min_length": 1},
      }
    )
    == "Campo obrigatório."
  )


def test_traduz_limites_de_tamanho_e_padrao_username() -> None:
  assert (
    _translate_error_message(
      {
        "type": "string_too_short",
        "msg": "String should have at least 8 characters",
        "ctx": {"min_length": 8},
      }
    )
    == "Deve ter pelo menos 8 caracteres."
  )
  assert (
    _translate_error_message(
      {
        "type": "string_too_long",
        "msg": "String should have at most 30 characters",
        "ctx": {"max_length": 30},
      }
    )
    == "Deve ter no máximo 30 caracteres."
  )
  assert (
    _translate_error_message(
      {
        "type": "string_pattern_mismatch",
        "msg": f"String should match pattern '{USERNAME_PATTERN}'",
        "ctx": {"pattern": USERNAME_PATTERN},
      }
    )
    == "Use apenas letras minúsculas, números, ponto e sublinhado."
  )


def test_traduz_email_invalido_e_remove_prefixo_value_error() -> None:
  assert (
    _translate_error_message(
      {
        "type": "value_error",
        "msg": (
          "value is not a valid email address: An email address must have an @-sign."
        ),
      }
    )
    == "Informe um e-mail válido."
  )
  assert (
    _translate_error_message(
      {
        "type": "value_error",
        "msg": "Value error, A confirmação não confere com a nova senha.",
      }
    )
    == "A confirmação não confere com a nova senha."
  )


def test_traduz_limites_numericos_e_duracao() -> None:
  assert (
    _translate_error_message(
      {
        "type": "greater_than",
        "msg": "Input should be greater than PT0S",
        "ctx": {"gt": timedelta(0)},
      }
    )
    == "Deve ser maior que zero."
  )
  assert (
    _translate_error_message(
      {
        "type": "greater_than_equal",
        "msg": "Input should be greater than or equal to 1",
        "ctx": {"ge": 1},
      }
    )
    == "Deve ser no mínimo 1."
  )
  assert (
    _translate_error_message(
      {
        "type": "less_than_equal",
        "msg": "Input should be less than or equal to 28",
        "ctx": {"le": 28},
      }
    )
    == "Deve ser no máximo 28."
  )
