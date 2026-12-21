"""PostgreSQL access layer (Amazon RDS for PostgreSQL in production)."""
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row

from config import conninfo


@contextmanager
def connection():
    conn = psycopg.connect(conninfo(), row_factory=dict_row, connect_timeout=8)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def fetch_all(sql, params=None):
    with connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params or ())
            return cur.fetchall()


def fetch_one(sql, params=None):
    with connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params or ())
            return cur.fetchone()


def execute(sql, params=None):
    with connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params or ())
            return cur.rowcount


def ping():
    """True when the database answers; used by /api/health."""
    try:
        row = fetch_one("select 1 as ok, current_setting('server_version') as v")
        return bool(row and row["ok"] == 1), row["v"] if row else None
    except Exception as exc:  # noqa: BLE001 - health probe reports, never raises
        return False, str(exc)
