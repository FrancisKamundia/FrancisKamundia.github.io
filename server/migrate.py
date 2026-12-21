#!/usr/bin/env python3
"""Apply migrations in order, tracked in schema_migrations."""
import os
import sys

import db

HERE = os.path.dirname(os.path.abspath(__file__))
MIGRATIONS = os.path.join(HERE, "migrations")


def main():
    with db.connection() as conn, conn.cursor() as cur:
        cur.execute(
            """create table if not exists schema_migrations (
                 version text primary key,
                 applied_at timestamptz not null default now()
               )"""
        )
        cur.execute("select version from schema_migrations")
        applied = {row["version"] for row in cur.fetchall()}

    pending = sorted(f for f in os.listdir(MIGRATIONS) if f.endswith(".sql") and f not in applied)
    if not pending:
        print("Nothing to apply.")
        return 0

    for name in pending:
        path = os.path.join(MIGRATIONS, name)
        with open(path, "r", encoding="utf-8") as fh:
            sql = fh.read()
        print(f"Applying {name} ...", end=" ", flush=True)
        with db.connection() as conn, conn.cursor() as cur:
            cur.execute(sql)
            cur.execute("insert into schema_migrations (version) values (%s)", (name,))
        print("ok")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001
        print(f"\nMigration failed: {exc}", file=sys.stderr)
        sys.exit(1)
