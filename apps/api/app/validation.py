"""Tradução das mensagens de validação do FastAPI/Pydantic (422) para português.

Mantém o formato padrão do FastAPI (`{"detail": [...]}` com `type`, `loc` e `msg`)
para preservar compatibilidade com o app e com os testes, trocando apenas o
texto em inglês gerado pelo Pydantic por mensagens claras em português.
"""

from datetime import timedelta
from typing import Any

from fastapi import Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.auth.schemas import USERNAME_PATTERN

_VALUE_ERROR_PREFIX = "Value error, "

_SIMPLE_MESSAGES: dict[str, str] = {
  "missing": "Campo obrigatório.",
  "string_type": "Deve ser um texto.",
  "int_type": "Deve ser um número inteiro.",
  "int_parsing": "Deve ser um número inteiro.",
  "float_type": "Deve ser um número.",
  "float_parsing": "Deve ser um número.",
  "bool_type": "Deve ser verdadeiro ou falso.",
  "bool_parsing": "Deve ser verdadeiro ou falso.",
  "uuid_type": "Identificador inválido.",
  "uuid_parsing": "Identificador inválido.",
  "date_type": "Data inválida.",
  "date_parsing": "Data inválida.",
  "date_from_datetime_parsing": "Data inválida.",
  "datetime_type": "Data e hora inválidas.",
  "datetime_parsing": "Data e hora inválidas.",
  "datetime_from_date_parsing": "Data e hora inválidas.",
  "time_delta_type": "Duração inválida.",
  "time_delta_parsing": "Duração inválida.",
  "literal_error": "Valor inválido.",
  "enum": "Valor inválido.",
  "json_invalid": "Corpo da requisição inválido.",
  "extra_forbidden": "Campo não permitido.",
  "none_required": "Campo deve ser nulo.",
}


def _strip_value_error_prefix(msg: str) -> str:
  if msg.startswith(_VALUE_ERROR_PREFIX):
    return msg[len(_VALUE_ERROR_PREFIX) :]
  return msg


def _is_zero_value(value: Any) -> bool:
  return value in (0, 0.0, "PT0S", timedelta(0))


def _translate_error_message(error: dict[str, Any]) -> str:
  err_type = error.get("type", "")
  msg = str(error.get("msg", ""))
  ctx = error.get("ctx") or {}

  if err_type in _SIMPLE_MESSAGES:
    return _SIMPLE_MESSAGES[err_type]

  if err_type == "string_too_short":
    min_length = ctx.get("min_length")
    if min_length == 1:
      return "Campo obrigatório."
    if isinstance(min_length, int):
      return f"Deve ter pelo menos {min_length} caracteres."
    return "Texto muito curto."

  if err_type == "string_too_long":
    max_length = ctx.get("max_length")
    if max_length == 1:
      return "Deve ter no máximo 1 caractere."
    if isinstance(max_length, int):
      return f"Deve ter no máximo {max_length} caracteres."
    return "Texto muito longo."

  if err_type == "string_pattern_mismatch":
    if ctx.get("pattern") == USERNAME_PATTERN:
      return "Use apenas letras minúsculas, números, ponto e sublinhado."
    return "Formato inválido."

  if err_type == "greater_than":
    gt = ctx.get("gt")
    if _is_zero_value(gt):
      return "Deve ser maior que zero."
    if gt is not None:
      return f"Deve ser maior que {gt}."
    return "Valor muito baixo."

  if err_type == "greater_than_equal":
    ge = ctx.get("ge")
    if ge is not None:
      return f"Deve ser no mínimo {ge}."
    return "Valor muito baixo."

  if err_type == "less_than":
    lt = ctx.get("lt")
    if lt is not None:
      return f"Deve ser menor que {lt}."
    return "Valor muito alto."

  if err_type == "less_than_equal":
    le = ctx.get("le")
    if le is not None:
      return f"Deve ser no máximo {le}."
    return "Valor muito alto."

  if err_type == "too_short":
    min_length = ctx.get("min_length")
    if min_length == 1:
      return "Informe pelo menos 1 item."
    if isinstance(min_length, int):
      return f"Informe pelo menos {min_length} itens."
    return "Lista muito curta."

  if err_type == "too_long":
    max_length = ctx.get("max_length")
    if max_length == 1:
      return "Informe no máximo 1 item."
    if isinstance(max_length, int):
      return f"Informe no máximo {max_length} itens."
    return "Lista muito longa."

  if err_type == "value_error":
    cleaned = _strip_value_error_prefix(msg)
    if "not a valid email address" in cleaned.lower():
      return "Informe um e-mail válido."
    return cleaned

  return _strip_value_error_prefix(msg)


def validation_exception_handler(
  request: Request, exc: RequestValidationError
) -> JSONResponse:
  """Responde 422 com as mensagens de validação traduzidas para português."""
  translated = []
  for error in exc.errors():
    item = dict(error)
    item["msg"] = _translate_error_message(item)
    translated.append(item)

  return JSONResponse(
    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
    content={"detail": jsonable_encoder(translated)},
  )
