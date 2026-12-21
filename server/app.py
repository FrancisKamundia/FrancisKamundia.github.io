"""Bora API - auth, payments/collections, double-entry ledger, webhooks.

Run locally:
    server/.venv/bin/python server/migrate.py
    server/.venv/bin/uvicorn app:app --app-dir server --port 8001 --reload
"""
import hmac
import json
import re
import secrets
import threading
import time
import uuid
from datetime import datetime, timedelta, timezone

import psycopg
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import db
import security as sec
from config import redacted_dsn, settings
from rail import RAILS, rail_client

SESSION_COOKIE = "zs_session"
CSRF_COOKIE = "zs_csrf"
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")

app = FastAPI(title="Bora API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-CSRF-Token"],
)

# ---------------------------------------------------------------- utilities

_buckets = {}
_buckets_lock = threading.Lock()


def client_ip(request: Request):
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "0.0.0.0"


def rate_limit(request: Request, bucket, limit, window):
    key = (bucket, client_ip(request))
    now = time.time()
    with _buckets_lock:
        hits = [t for t in _buckets.get(key, []) if now - t < window]
        if len(hits) >= limit:
            raise HTTPException(status_code=429, detail="Too many attempts. Try again shortly.")
        hits.append(now)
        _buckets[key] = hits


def audit(cur, org_id, actor_id, action, entity=None, entity_id=None, ip=None, detail=None):
    cur.execute(
        """insert into audit_log (org_id, actor_user_id, action, entity, entity_id, ip, detail)
           values (%s, %s, %s, %s, %s, %s, %s)""",
        (org_id, actor_id, action, entity, entity_id, ip, json.dumps(detail or {})),
    )


def ip_param(request: Request):
    try:
        return client_ip(request)
    except ValueError:
        return None


def session_from_request(request: Request):
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Not signed in")
    row = db.fetch_one(
        """select s.id as session_id, s.csrf_token,
                  u.id as user_id, u.email, u.full_name, u.role,
                  u.org_id, o.name as org_name, o.currency
             from sessions s
             join users u on u.id = s.user_id
             join organizations o on o.id = u.org_id
            where s.token_hash = %s
              and s.revoked_at is null
              and s.expires_at > now()""",
        (sec.token_hash(token),),
    )
    if not row:
        raise HTTPException(status_code=401, detail="Session expired")
    db.execute("update sessions set last_seen_at = now() where id = %s", (row["session_id"],))
    return row


def require_csrf(request: Request, session):
    header = request.headers.get("x-csrf-token", "")
    if not header or not hmac.compare_digest(header, session["csrf_token"]):
        raise HTTPException(status_code=403, detail="Missing or invalid CSRF token")


def open_session(response: Response, request: Request, cur, user):
    token = sec.new_session_token()
    csrf = sec.new_csrf_token()
    expires = datetime.now(timezone.utc) + timedelta(days=settings.SESSION_TTL_DAYS)
    cur.execute(
        """insert into sessions (user_id, token_hash, csrf_token, ip, user_agent, expires_at)
           values (%s, %s, %s, %s, %s, %s)""",
        (
            user["id"],
            sec.token_hash(token),
            csrf,
            ip_param(request),
            request.headers.get("user-agent", "")[:250],
            expires,
        ),
    )
    response.set_cookie(
        SESSION_COOKIE, token, max_age=settings.SESSION_TTL_DAYS * 86400,
        httponly=True, secure=settings.COOKIE_SECURE, samesite="lax", path="/",
    )
    # Readable by JS on purpose: double-submit CSRF token.
    response.set_cookie(
        CSRF_COOKIE, csrf, max_age=settings.SESSION_TTL_DAYS * 86400,
        httponly=False, secure=settings.COOKIE_SECURE, samesite="lax", path="/",
    )
    return csrf


def user_dto(row, csrf=None):
    body = {
        "user": {
            "id": str(row["user_id"]),
            "email": row["email"],
            "fullName": row["full_name"],
            "role": row["role"],
        },
        "org": {"id": str(row["org_id"]), "name": row["org_name"], "currency": row["currency"]},
    }
    if csrf:
        body["csrfToken"] = csrf
    return body


# ------------------------------------------------------------------- models

class SignupIn(BaseModel):
    orgName: str = Field(min_length=2, max_length=80)
    fullName: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=200)
    password: str = Field(min_length=10, max_length=200)


class LoginIn(BaseModel):
    email: str = Field(min_length=5, max_length=200)
    password: str = Field(min_length=1, max_length=200)


class PaymentIn(BaseModel):
    amountMinor: int = Field(gt=0, le=settings.MAX_PAYMENT_MINOR)
    rail: str
    direction: str = "out"
    currency: str = None
    description: str = Field(default="", max_length=200)
    payerPhone: str = Field(default="", max_length=32)
    idempotencyKey: str = Field(min_length=8, max_length=100)
    autoSettle: bool = True
    metadata: dict = Field(default_factory=dict)


# ------------------------------------------------------------------ health

@app.get("/api/health")
def health():
    ok, detail = db.ping()
    public = settings.APP_ENV == "production"
    return {
        "ok": ok,
        "service": "bora-api",
        # Host and driver error text stay out of the public endpoint.
        "db": {"connected": ok, "target": None if public else redacted_dsn(),
               "detail": None if (ok or public) else detail},
        "env": settings.APP_ENV,
    }


# -------------------------------------------------------------------- auth

@app.post("/api/auth/signup", status_code=201)
def signup(payload: SignupIn, request: Request, response: Response):
    rate_limit(request, "signup", settings.AUTH_RATE_LIMIT, settings.AUTH_RATE_WINDOW)
    email = payload.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(status_code=422, detail="Enter a valid email address")
    if not re.search(r"[A-Za-z]", payload.password) or not re.search(r"\d", payload.password):
        raise HTTPException(
            status_code=422, detail="Password needs at least one letter and one number"
        )

    slug = sec.slugify(payload.orgName)
    password_hash = sec.hash_password(payload.password)
    if db.fetch_one("select 1 as hit from users where lower(email) = %s", (email,)):
        raise HTTPException(status_code=409, detail="An account with that email already exists")
    try:
        with db.connection() as conn, conn.cursor() as cur:
            org = None
            for _ in range(4):
                cur.execute(
                    """insert into organizations (name, slug) values (%s, %s)
                       on conflict (slug) do nothing returning *""",
                    (payload.orgName.strip(), slug),
                )
                org = cur.fetchone()
                if org:
                    break
                slug = f"{sec.slugify(payload.orgName)}-{secrets.token_hex(2)}"
            if org is None:
                raise HTTPException(status_code=409, detail="Could not reserve an organization name")
            cur.execute(
                """insert into users (org_id, email, full_name, password_hash, role)
                   values (%s, %s, %s, %s, 'owner') returning *""",
                (org["id"], email, payload.fullName.strip(), password_hash),
            )
            user = cur.fetchone()
            cur.execute("select seed_accounts(%s)", (org["id"],))
            csrf = open_session(response, request, cur, user)
            audit(cur, org["id"], user["id"], "auth.signup", "user", str(user["id"]),
                  ip_param(request))
            body = user_dto(
                {"user_id": user["id"], "email": email, "full_name": user["full_name"],
                 "role": user["role"], "org_id": org["id"], "org_name": org["name"],
                 "currency": org["currency"]},
                csrf,
            )
    except psycopg.errors.UniqueViolation:
        raise HTTPException(status_code=409, detail="An account with that email already exists")
    return body

@app.post("/api/auth/login")
def login(payload: LoginIn, request: Request, response: Response):
    rate_limit(request, "login", settings.AUTH_RATE_LIMIT, settings.AUTH_RATE_WINDOW)
    email = payload.email.strip().lower()
    row = db.fetch_one(
        """select u.*, o.name as org_name, o.currency
             from users u join organizations o on o.id = u.org_id
            where lower(u.email) = %s""",
        (email,),
    )
    if not row or not sec.verify_password(payload.password, row["password_hash"]):
        # Same message for unknown email and wrong password.
        raise HTTPException(status_code=401, detail="Email or password is incorrect")

    with db.connection() as conn, conn.cursor() as cur:
        csrf = open_session(response, request, cur, row)
        cur.execute("update users set last_login_at = now() where id = %s", (row["id"],))
        audit(cur, row["org_id"], row["id"], "auth.login", "user", str(row["id"]),
              ip_param(request))
    return user_dto(
        {"user_id": row["id"], "email": row["email"], "full_name": row["full_name"],
         "role": row["role"], "org_id": row["org_id"], "org_name": row["org_name"],
         "currency": row["currency"]},
        csrf,
    )


@app.post("/api/auth/logout")
def logout(request: Request, response: Response):
    session = session_from_request(request)
    require_csrf(request, session)
    db.execute("update sessions set revoked_at = now() where id = %s", (session["session_id"],))
    response.delete_cookie(SESSION_COOKIE, path="/")
    response.delete_cookie(CSRF_COOKIE, path="/")
    return {"ok": True}


@app.get("/api/auth/me")
def me(session: dict = Depends(session_from_request)):
    return user_dto(session)


# ---------------------------------------------------------------- payments

def post_ledger(cur, org_id, payment, direction=None):
    """Two balanced legs: collections debit cash/credit revenue; outbound
    payments debit payouts/credit cash. The deferred constraint trigger
    rejects any transaction that does not sum to zero."""
    direction = direction or payment["direction"]
    debit_code, credit_code = ("cash", "revenue") if direction == "in" else ("payouts", "cash")
    tx = uuid.uuid4()
    memo = f"payment {payment['provider_receipt'] or payment['provider_ref']}"
    for code, amount in ((debit_code, payment["amount_minor"]), (credit_code, -payment["amount_minor"])):
        cur.execute(
            """insert into ledger_entries
                 (org_id, transaction_id, account_id, payment_id, amount_minor, currency, memo)
               select %s, %s, a.id, %s, %s, %s, %s
                 from ledger_accounts a
                where a.org_id = %s and a.code = %s""",
            (org_id, tx, payment["id"], amount, payment["currency"], memo, org_id, code),
        )
    return tx


def settle_payment(cur, payment, direction):
    cur.execute(
        """update payments
              set status = 'succeeded', provider_receipt = %s, settled_at = now()
            where id = %s and status = 'pending'
            returning *""",
        (payment["provider_receipt"], payment["id"]),
    )
    settled = cur.fetchone()
    if settled:
        post_ledger(cur, settled["org_id"], settled, direction)
        cur.execute(
            "update payment_intents set status = 'succeeded', updated_at = now() where id = %s",
            (settled["intent_id"],),
        )
    return settled


def payment_dto(payment, intent=None):
    body = {
        "id": str(payment["id"]),
        "intentId": str(payment["intent_id"]),
        "status": payment["status"],
        "provider": payment["provider"],
        "providerRef": payment["provider_ref"],
        "receipt": payment["provider_receipt"],
        "amountMinor": payment["amount_minor"],
        "currency": payment["currency"],
        "createdAt": payment["created_at"],
        "settledAt": payment["settled_at"],
    }
    if intent is not None:
        body.update({
            "rail": intent["rail"],
            "direction": intent["direction"],
            "description": intent["description"],
        })
    return body


@app.post("/api/payments", status_code=201)
def create_payment(payload: PaymentIn, request: Request, session: dict = Depends(session_from_request)):
    require_csrf(request, session)
    rate_limit(request, "payments:" + str(session["org_id"]),
               settings.PAYMENTS_PER_HOUR, 3600)
    if payload.rail not in RAILS:
        raise HTTPException(status_code=422, detail="Unsupported rail")
    if payload.direction not in ("in", "out"):
        raise HTTPException(status_code=422, detail="direction must be 'in' or 'out'")
    currency = (payload.currency or session["currency"]).upper()
    if not re.match(r"^[A-Z]{3}$", currency):
        raise HTTPException(status_code=422, detail="currency must be a 3-letter code")

    org_id = session["org_id"]
    with db.connection() as conn, conn.cursor() as cur:
        cur.execute(
            """insert into payment_intents
                 (org_id, idempotency_key, amount_minor, currency, rail, direction,
                  description, metadata, created_by)
               values (%s, %s, %s, %s, %s, %s, %s, %s, %s)
               on conflict (org_id, idempotency_key) do nothing
               returning *""",
            (org_id, payload.idempotencyKey, payload.amountMinor, currency, payload.rail,
             payload.direction, payload.description, json.dumps(payload.metadata),
             session["user_id"]),
        )
        intent = cur.fetchone()
        if intent is None:
            cur.execute(
                """select * from payment_intents
                    where org_id = %s and idempotency_key = %s""",
                (org_id, payload.idempotencyKey),
            )
            intent = cur.fetchone()
            cur.execute("select * from payments where intent_id = %s", (intent["id"],))
            existing = cur.fetchone()
            if not existing:
                raise HTTPException(status_code=409, detail="Payment in progress, retry shortly")
            return payment_dto(existing, intent)

        rail_result = rail_client.create_payment(
            payload.rail, payload.amountMinor, currency, payload.payerPhone,
            payload.description,
        )
        receipt = None
        cur.execute(
            """insert into payments
                 (intent_id, org_id, provider, provider_ref, provider_receipt,
                  amount_minor, currency, payer_phone)
               values (%s, %s, %s, %s, %s, %s, %s, %s) returning *""",
            (intent["id"], org_id, rail_result["provider"], rail_result["provider_ref"],
             receipt, payload.amountMinor, currency, payload.payerPhone or None),
        )
        payment = cur.fetchone()

        if payload.autoSettle:
            payment["provider_receipt"] = rail_client.receipt_for(rail_result["provider_ref"])
            settled = settle_payment(cur, payment, payload.direction)
            if settled:
                payment = settled

        audit(cur, org_id, session["user_id"], "payment.create", "payment", str(payment["id"]),
              ip_param(request), {"amountMinor": payload.amountMinor, "rail": payload.rail})
        body = payment_dto(payment, intent)
    return body


@app.get("/api/payments")
def list_payments(limit: int = 50, session: dict = Depends(session_from_request)):
    rows = db.fetch_all(
        """select p.*, i.rail, i.direction, i.description
             from payments p join payment_intents i on i.id = p.intent_id
            where p.org_id = %s
            order by p.created_at desc
            limit %s""",
        (session["org_id"], min(max(limit, 1), 200)),
    )
    return {"payments": [payment_dto(r, r) for r in rows]}


@app.get("/api/collections")
def list_collections(limit: int = 50, session: dict = Depends(session_from_request)):
    rows = db.fetch_all(
        """select p.*, i.rail, i.direction, i.description
             from payments p join payment_intents i on i.id = p.intent_id
            where p.org_id = %s and i.direction = 'in' and p.status = 'succeeded'
            order by p.settled_at desc
            limit %s""",
        (session["org_id"], min(max(limit, 1), 200)),
    )
    total = db.fetch_one(
        """select coalesce(sum(p.amount_minor), 0) as total_minor, count(*) as count
             from payments p join payment_intents i on i.id = p.intent_id
            where p.org_id = %s and i.direction = 'in' and p.status = 'succeeded'""",
        (session["org_id"],),
    )
    return {
        "collections": [payment_dto(r, r) for r in rows],
        "totalMinor": total["total_minor"],
        "count": total["count"],
    }


@app.get("/api/ledger/balance")
def ledger_balance(session: dict = Depends(session_from_request)):
    rows = db.fetch_all(
        """select a.code, a.name, a.kind,
                  coalesce(sum(e.amount_minor), 0) as balance_minor
             from ledger_accounts a
             left join ledger_entries e on e.account_id = a.id
            where a.org_id = %s
            group by a.id
            order by a.code""",
        (session["org_id"],),
    )
    check = db.fetch_one(
        """select coalesce(sum(amount_minor), 0) as total
             from ledger_entries where org_id = %s""",
        (session["org_id"],),
    )
    return {"accounts": rows, "ledgerSumMinor": check["total"]}


# ---------------------------------------------------------------- webhooks

@app.post("/api/webhooks/{provider}")
async def provider_webhook(provider: str, request: Request):
    raw = await request.body()
    signature = request.headers.get("x-zs-signature", "")
    ok = sec.verify_webhook(settings.WEBHOOK_SECRET, raw, signature)

    payload = None
    try:
        payload = json.loads(raw or b"{}")
    except json.JSONDecodeError:
        pass

    event_id = payload.get("eventId") if isinstance(payload, dict) else None

    # Record first, in its own transaction: even a forged callback is kept
    # for the audit trail, and a rejected signature cannot erase the row.
    already_processed = False
    with db.connection() as conn, conn.cursor() as cur:
        cur.execute(
            """insert into webhook_events (provider, event_id, payload, signature_ok)
               values (%s, %s, %s, %s)
               on conflict (provider, event_id) do nothing
               returning id""",
            (provider, event_id, json.dumps(payload or {}), ok),
        )
        inserted = cur.fetchone() is not None
        if not inserted and event_id:
            cur.execute(
                "select processed_at from webhook_events where provider = %s and event_id = %s",
                (provider, event_id),
            )
            row = cur.fetchone()
            already_processed = bool(row and row["processed_at"])

    if not ok:
        raise HTTPException(status_code=401, detail="Invalid signature")
    if payload is None:
        raise HTTPException(status_code=400, detail="Malformed payload")
    if event_id and not inserted and already_processed:
        return {"ok": True, "duplicate": True}

    ref = payload.get("providerRef")
    if not ref:
        raise HTTPException(status_code=422, detail="providerRef is required")

    with db.connection() as conn, conn.cursor() as cur:
        cur.execute("select * from payments where provider = %s and provider_ref = %s", (provider, ref))
        payment = cur.fetchone()
        if not payment:
            raise HTTPException(status_code=404, detail="Unknown payment reference")

        cur.execute("select * from payment_intents where id = %s", (payment["intent_id"],))
        intent = cur.fetchone()

        if payload.get("status") == "succeeded" and payment["status"] == "pending":
            payment["provider_receipt"] = payload.get("receipt") or rail_client.receipt_for(ref)
            settle_payment(cur, payment, intent["direction"])
        elif payload.get("status") == "failed" and payment["status"] == "pending":
            cur.execute(
                """update payments set status = 'failed', failure_code = %s, failure_reason = %s
                    where id = %s""",
                (payload.get("code"), payload.get("reason"), payment["id"]),
            )
            cur.execute(
                "update payment_intents set status = 'failed', updated_at = now() where id = %s",
                (intent["id"],),
            )

        cur.execute(
            """update webhook_events
                  set processed_at = now(),
                      signature_ok = signature_ok or %s
                where provider = %s and event_id = %s""",
            (ok, provider, event_id),
        )
    return {"ok": True}
