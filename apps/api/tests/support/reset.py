"""Limpeza de estado entre os testes, compartilhada pelos conftests."""

from collections.abc import Iterator
from contextlib import contextmanager

from sqlmodel import SQLModel

from app.storage.dependencies import get_storage
from tests.support.db import db_connection


@contextmanager
def clean_database(connection_url: str) -> Iterator[None]:
  """Cria as tabelas antes do teste e esvazia todas depois dele."""
  engine = db_connection(connection_url)
  SQLModel.metadata.create_all(engine)
  try:
    yield
  finally:
    tables = ", ".join(
      engine.dialect.identifier_preparer.format_table(table)
      for table in SQLModel.metadata.sorted_tables
    )
    if tables:
      with engine.begin() as connection:
        connection.exec_driver_sql(f"TRUNCATE TABLE {tables} RESTART IDENTITY CASCADE")
    engine.dispose()


def clear_memory_storage() -> None:
  """Esvazia o armazenamento em memória, se o backend em uso for esse."""
  storage = get_storage()
  if hasattr(storage, "clear"):
    storage.clear()
