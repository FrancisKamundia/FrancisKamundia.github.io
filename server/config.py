"""Runtime configuration, read from the environment (never hard-coded).

Local dev: server/.env. Production (ECS / Elastic Beanstalk / Lambda):
environment variables injected from SSM Parameter Store or Secrets Manager.
"""
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def _load_env_file(path):
    if not os.path.exists(path):
        return
    with open(path, "r", encoding="utf-8") as fh:
        for raw in fh:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("'\""))


_load_env_file(os.path.join(BASE_DIR, ".env"))


def _bool(name, default):
    value = os.environ.get(name)
    if value is None:
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")


def _list(name, default):
    value = os.environ.get(name)
    if not value:
        return default
    return [item.strip() for item in value.split(",") if item.strip()]


class Settings:
    APP_ENV = os.environ.get("APP_ENV", "development")

    # Explicit URL wins; otherwise standard PG* variables (RDS-friendly).
    DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
    PGHOST = os.environ.get("PGHOST", "localhost")
    PGPORT = int(os.environ.get("PGPORT", "5432"))
    PGUSER = os.environ.get("PGUSER", "bora")
    PGPASSWORD = os.environ.get("PGPASSWORD", "")
    PGDATABASE = os.environ.get("PGDATABASE", "bora")
    # RDS requires TLS. "require" encrypts without identity check; use
    # "verify-full" plus DB_SSLROOTCERT=/etc/ssl/rds/global-bundle.pem in prod.
    DB_SSLMODE = os.environ.get("DB_SSLMODE", "")
    DB_SSLROOTCERT = os.environ.get("DB_SSLROOTCERT", "")

    ALLOWED_ORIGINS = _list(
        "ALLOWED_ORIGINS",
        ["http://localhost:8000", "http://127.0.0.1:8000"],
    )
    COOKIE_SECURE = _bool("COOKIE_SECURE", APP_ENV != "development")
    SESSION_TTL_DAYS = int(os.environ.get("SESSION_TTL_DAYS", "14"))

    # Keyed by provider name; override per rail in production.
    WEBHOOK_SECRET = os.environ.get("WEBHOOK_SECRET", "dev-webhook-secret")
    AUTH_RATE_LIMIT = int(os.environ.get("AUTH_RATE_LIMIT", "12"))
    AUTH_RATE_WINDOW = int(os.environ.get("AUTH_RATE_WINDOW", "300"))
    PAYMENTS_PER_HOUR = int(os.environ.get("PAYMENTS_PER_HOUR", "120"))
    MAX_PAYMENT_MINOR = int(os.environ.get("MAX_PAYMENT_MINOR", "500000000"))


settings = Settings()


def conninfo():
    if settings.DATABASE_URL:
        return settings.DATABASE_URL
    parts = {
        "host": settings.PGHOST,
        "port": str(settings.PGPORT),
        "dbname": settings.PGDATABASE,
        "user": settings.PGUSER,
    }
    if settings.PGPASSWORD:
        parts["password"] = settings.PGPASSWORD
    if settings.DB_SSLROOTCERT:
        parts["sslrootcert"] = settings.DB_SSLROOTCERT
    if settings.DB_SSLMODE:
        parts["sslmode"] = settings.DB_SSLMODE
    return " ".join(f"{k}={v}" for k, v in parts.items())


def redacted_dsn():
    """Connection target for /api/health without leaking credentials."""
    if settings.DATABASE_URL:
        tail = settings.DATABASE_URL.rsplit("@", 1)[-1]
        return tail
    return f"{settings.PGHOST}:{settings.PGPORT}/{settings.PGDATABASE}"
