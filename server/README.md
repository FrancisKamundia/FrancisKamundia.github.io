# Bora API

Persistence layer for the Bora demo: accounts, sessions, payments and a
double-entry ledger in PostgreSQL. The static site keeps working untouched when
this service is not running — pages probe `/api/health` and fall back to the
local demo behaviour.

## What is implemented

| Area | Detail |
|---|---|
| Sign-up / sign-in | Email + password, PBKDF2-SHA256 (600k) or scrypt where available, DB-backed sessions in `HttpOnly` cookies, CSRF double-submit on writes |
| Payments | Idempotent `POST /api/payments` (`idempotencyKey` body field stored per organisation), state machine `pending → succeeded / failed` |
| Collections | Inbound payments queryable via `GET /api/collections` with totals |
| Ledger | Append-only double-entry; a deferred constraint trigger rejects any journal that does not sum to zero |
| Webhooks | HMAC-SHA256 signature check, raw event persisted before processing, replay-safe, forged callbacks audited |
| Rails | `MockRail` adapter (deterministic receipts). Swap for a Daraja adapter implementing the same three methods |
| Ops | `/api/health` reports DB connectivity, rate limits on auth and payments, audit log for auth and payment actions |

Not implemented yet: email verification, OTP, passkeys/WebAuthn, password reset,
refunds/payouts API, reconciliation matching, background workers, connection
pooling (add `psycopg_pool`), and real provider credentials.

## Run locally

No PostgreSQL installed? Use the embedded dev server (downloads nothing at
runtime; `pgserver` ships the binaries):

```bash
python3 -m venv server/.venv
server/.venv/bin/pip install -r server/requirements.txt -r server/requirements-dev.txt
server/.venv/bin/python server/dev.py          # migrates, then serves :8001
```

With your own PostgreSQL 13+:

```bash
export DATABASE_URL="postgresql://bora:bora@localhost:5432/bora"
server/.venv/bin/python server/migrate.py
server/.venv/bin/uvicorn app:app --app-dir server --port 8001 --reload
```

Then serve the site on port 8000 (the client defaults to `http://localhost:8001`
when the page itself is on `localhost:8000`):

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000/signin.html> — the card shows "Live database
connected" and you can create an account. Payments made in the wallet or on a
paylink checkout are then written to the database.

## Deploy on AWS (RDS for PostgreSQL)

1. **Create the database** with the included template (private subnets, TLS
   enforced, encrypted storage, credentials generated in Secrets Manager):

   ```bash
   aws cloudformation deploy \
     --template-file server/aws/rds.yaml \
     --stack-name bora-db \
     --parameter-overrides VpcId=vpc-xxxx SubnetIds=subnet-a,subnet-b \
       AppSecurityGroupId=sg-app-prod
   ```

2. **Fetch the certificate bundle** so `sslmode=verify-full` can verify the RDS
   host:

   ```bash
   curl -o global-bundle.pem https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
   ```

   Bake it into the API image (e.g. `/etc/ssl/rds/global-bundle.pem`).

3. **Run the API** — ECS Fargate (image from `server/Dockerfile`), Elastic
   Beanstalk, or Lambda behind an API Gateway. Environment:

   | Variable | Value |
   |---|---|
   | `APP_ENV` | `production` |
   | `PGHOST` / `PGPORT` / `PGDATABASE` | stack outputs `Endpoint`, `Port`, `DatabaseName` |
   | `PGUSER` / `PGPASSWORD` | from Secrets Manager `bora/db` (task definition `secrets:` block, never plain env) |
   | `DB_SSLMODE` | `verify-full` |
   | `DB_SSLROOTCERT` | `/etc/ssl/rds/global-bundle.pem` |
   | `ALLOWED_ORIGINS` | your site origin, e.g. `https://bora.app` |
   | `COOKIE_SECURE` | `true` |
   | `WEBHOOK_SECRET` | random 32+ bytes from Secrets Manager |

4. **Migrate** — run once per deploy, from a task with the same environment:

   ```bash
   python server/migrate.py
   ```

5. **Front the site** with CloudFront/S3 and route `/api/*` to the service (or
   set `<meta name="zs-api" content="https://api.bora.app">` on the pages).
   Same-origin is simplest: cookies stay first-party and CORS is not needed.

Treat the API and the RDS instance as private: the security group only accepts
5432 from the API's security group, and `PubliclyAccessible` is false.

## Endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/api/health` | none | DB probe, redacted target |
| POST | `/api/auth/signup` | none | org + owner user, seeds chart of accounts |
| POST | `/api/auth/login` | none | sets `zs_session` + `zs_csrf` cookies |
| POST | `/api/auth/logout` | session + CSRF | revokes session |
| GET | `/api/auth/me` | session | current user and organisation |
| POST | `/api/payments` | session + CSRF | idempotent; `autoSettle: false` leaves it pending for a webhook |
| GET | `/api/payments` | session | latest 200 |
| GET | `/api/collections` | session | inbound succeeded + totals |
| GET | `/api/ledger/balance` | session | per-account balances and ledger sum (must be 0) |
| POST | `/api/webhooks/{provider}` | HMAC | `X-ZS-Signature: sha256=...` |

Money is always integer minor units (`amountMinor`), never floats.

## Security notes

- Passwords: scrypt where `hashlib` exposes it (standard OpenSSL builds, i.e.
  the Linux runtime); PBKDF2-SHA256 at 600k iterations otherwise. Stored hashes
  are self-describing so both verify side by side.
- Sessions: 32-byte random token, only its SHA-256 is stored; cookies are
  `HttpOnly`, `SameSite=Lax`, `Secure` outside development.
- The browser never decides that money arrived: settlement happens in the API
  transaction, driven by a signature-verified provider callback.
- Webhook events are written before signature validation so forged attempts are
  retained for the audit trail.
- Rate limits are in-process. On more than one task, move them to Redis or WAF.

## Tests

`server/` was verified against PostgreSQL 16 with 25 HTTP-level checks and 5
database invariants (idempotency replay, unbalanced-journal rejection, session
revocation, forged-webhook audit, ledger sum). The harness is not committed;
the checks map 1:1 to the behaviour listed above.
