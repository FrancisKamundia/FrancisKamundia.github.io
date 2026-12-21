#!/usr/bin/env python3
"""Dev only: boot an embedded PostgreSQL (no local install needed), migrate,
then serve the API on :8001. Production uses Amazon RDS - see README.md.
"""
import os
import pathlib
import subprocess
import sys
import tempfile

import pgserver

HERE = pathlib.Path(__file__).resolve().parent
DATA = os.environ.get("ZS_PGDATA") or str(pathlib.Path(tempfile.gettempdir()) / "bora-pgdata")

srv = pgserver.get_server(DATA, cleanup_mode=None)
os.environ["DATABASE_URL"] = srv.get_uri()
os.environ.setdefault("APP_ENV", "development")
os.environ.setdefault("COOKIE_SECURE", "false")
print("embedded postgres:", DATA)

subprocess.run([sys.executable, str(HERE / "migrate.py")], check=True)

port = os.environ.get("API_PORT", "8001")
os.execv(sys.executable, [
    sys.executable, "-m", "uvicorn", "app:app",
    "--app-dir", str(HERE), "--host", "127.0.0.1", "--port", port,
])
