"""Small PostgreSQL access layer for saved concept comparisons."""

import os
import time
from typing import Any

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

DATABASE_URL = os.environ.get("DATABASE_URL", "")


def connect() -> psycopg.Connection[Any]:
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL must be configured")
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def initialize_schema() -> None:
    with connect() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS evaluations (
                id BIGSERIAL PRIMARY KEY,
                design_name VARCHAR(60) NOT NULL,
                inputs JSONB NOT NULL,
                score DOUBLE PRECISION NOT NULL,
                score_band VARCHAR(40) NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )


def wait_for_database(attempts: int = 30, delay_seconds: float = 1.0) -> None:
    last_error: Exception | None = None
    for _ in range(attempts):
        try:
            initialize_schema()
            return
        except psycopg.OperationalError as error:
            last_error = error
            time.sleep(delay_seconds)
    raise RuntimeError("Database did not become available during startup") from last_error


def save_evaluation(
    design_name: str, inputs: dict[str, float], score: float, band: str
) -> dict[str, Any]:
    with connect() as connection:
        row = connection.execute(
            """
            INSERT INTO evaluations (design_name, inputs, score, score_band)
            VALUES (%s, %s, %s, %s)
            RETURNING id, design_name, inputs, score, score_band, created_at
            """,
            (design_name, Jsonb(inputs), score, band),
        ).fetchone()
    return _serialize(row)


def list_evaluations(limit: int = 20) -> list[dict[str, Any]]:
    with connect() as connection:
        rows = connection.execute(
            """
            SELECT id, design_name, inputs, score, score_band, created_at
            FROM evaluations
            ORDER BY created_at DESC, id DESC
            LIMIT %s
            """,
            (limit,),
        ).fetchall()
    return [_serialize(row) for row in rows]


def get_evaluation(evaluation_id: int) -> dict[str, Any] | None:
    with connect() as connection:
        row = connection.execute(
            """
            SELECT id, design_name, inputs, score, score_band, created_at
            FROM evaluations WHERE id = %s
            """,
            (evaluation_id,),
        ).fetchone()
    return _serialize(row) if row else None


def _serialize(row: dict[str, Any]) -> dict[str, Any]:
    result = dict(row)
    result["created_at"] = result["created_at"].isoformat()
    return result

