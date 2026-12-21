# Bora

An interactive demo of a collections and reconciliation suite for Kenyan
cooperatives, churches, malls and small merchants: a marketing site, a merchant
console, an AI-style reconciliation workbench, a hosted-paylink checkout, a
consumer wallet PWA, four vertical product flows, and a small PostgreSQL
backend that can persist accounts, payments and a double-entry ledger.

Everything here is a demo. No real money moves, no provider credentials are
used, and the payments are simulated by in-browser and server-side adapters.

## Ground rules for this repository

- **Clean-room build.** Original layouts, copy and assets. Not derived from and
  carries no naming, code or imagery from any other product.
- **Demo data only.** Names, balances, statements and receipts are fabricated.
- **Simulated payments.** "M-Pesa", "Airtel Money", card, bank, PayPal, Pesapal
  and crypto rails are simulated. The server uses `MockRail`; there is no Daraja
  or PSP integration wired in.
- **No store binaries.** The Android (Kotlin) and iOS (SwiftUI) wrappers are
  source projects. No APK, AAB or IPA is built, committed or published here.
- **Disclaimers.** Jaza and the mall names are illustrative and not affiliated
  with Bora. The savings flow mentions Tradium as custodian for narrative
  purposes only — no licence number is claimed and no custody arrangement
  exists. BoraLaw lawyers, firms, ratings, fees, user counts and any
  Kenya School of Law approval or "anchor project" status are fabricated for
  the demo; the 20% service fee deducted from client payments and remitted
  balance, the bank-collection details and every receipt are simulated — no
  money moves. No mandate or retainer is created, and card details are reduced
  to the last four digits before anything is stored. No regulatory licence is
  claimed anywhere in the UI. The Rotary APP uses the Rotary Club of
  Nairobi-Lang'ata name, logo, officials, members, meeting history and figures
  as demo data only — it is not an official Rotary International product and no
  affiliation or endorsement is claimed.

## What is in the box

| Surface | Pages |
|---|---|
| Marketing site | `index.html`, `about.html` (company + leadership), `apps.html` (store listing) |
| Merchant console | `console.html` (dashboard), `sync.html` (reconciliation workbench) |
| Checkout | `pay.html` (hosted paylink), `signin.html` (steward auth) |
| Consumer wallet | `app.html` (PWA shell), `wallet.html` (wallet) |
| Vertical flows | `loyalty.html` (mall rewards), `savings.html` (savings + Tradium custody copy), `church.html` (giving), `boralaw.html` (lawyer marketplace + KES 2,000/month practice subscription, 20% fee on client payments), `rotary.html` (Rotary APP - Powered by Bora: club attendance, dues, points, committees) |
| Mobile shells | `mobile/android` (Kotlin WebView), `mobile/ios` (SwiftUI + WKWebView) |
| Backend | `server/` (FastAPI + PostgreSQL) |
| Asset | `demo/bora-walkthrough.mp4` (1:01 screen walkthrough) |

## Quick start — static demo only

No build step and no dependencies. Serve the repository root over HTTP (the
service worker and module loading require an `http://` origin, not `file://`):

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000/index.html>. The sign-in card is pre-filled; the
wallet, paylink, scanner and every payment simulator work entirely offline using
`localStorage` (namespace `bora.`). With no backend running the app shows a
"Demo mode" chip and nothing is persisted to a database.

## Quick start — with the database

The API is a FastAPI app on port 8001 against PostgreSQL 13+. The frontend
detects it automatically: when the page is served from `localhost:8000` the
client base defaults to `http://localhost:8001`, otherwise it is same-origin.

### Option A — embedded PostgreSQL (no install)

`pgserver` ships PostgreSQL binaries, so this works without Homebrew or a
system Postgres:

```bash
python3 -m venv server/.venv
server/.venv/bin/pip install -r server/requirements.txt -r server/requirements-dev.txt
server/.venv/bin/python server/dev.py          # migrates, then serves :8001
```

In a second terminal:

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000/signin.html> — the card reads *"Live database
connected"*. Create an account, then pay from the wallet or a paylink and watch
the rows land via `GET /api/collections`.

### Option B — your own PostgreSQL

```bash
export DATABASE_URL="postgresql://bora:bora@localhost:5432/bora"
server/.venv/bin/python server/migrate.py
server/.venv/bin/uvicorn app:app --app-dir server --port 8001 --reload
```

Migrations live in `server/migrations/` and are applied in order by
`server/migrate.py`, tracked in a `schema_migrations` table.

### Point a page at a different API

Set `<meta name="zs-api" content="https://api.example.com">` on the page, or
define `window.ZS_API_BASE` before loading `assets/js/api.js`. Both the PWA and
the mobile shells use the same client.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│ Browser / PWA / Android WebView / iOS WKWebView                  │
│                                                                  │
│  HTML pages ── assets/js/*.js ── window.ZS (UI + simulations)    │
│                    │                                             │
│                    └── assets/js/api.js (window.ZSApi)           │
│                          health probe → demo mode or live mode   │
│                          same-origin or <meta zs-api> base       │
└───────────────────────────────┬─────────────────────────────────┘
                                │ fetch, cookies, CSRF header
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│ FastAPI  (server/app.py)                                         │
│  /api/auth/*        signup, login, logout, me                    │
│  /api/payments      idempotent create + settle                   │
│  /api/collections   inbound succeeded + totals                   │
│  /api/ledger/*      per-account balances                         │
│  /api/webhooks/*    HMAC-verified provider callbacks             │
│                    │                                             │
│  security.py       PBKDF2 / scrypt, token hashing, HMAC          │
│  rail.py           MockRail (swap for a Daraja adapter)          │
│  db.py             psycopg 3 connection helpers                  │
└───────────────────────────────┬─────────────────────────────────┘
                                │ psycopg 3
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│ PostgreSQL 13+  (RDS-ready)                                      │
│  organizations · users · sessions · customers · paylinks         │
│  payment_intents · payments · ledger_accounts · ledger_entries   │
│  webhook_events · audit_log                                      │
│  deferred constraint trigger enforces balanced journals          │
└─────────────────────────────────────────────────────────────────┘
```

### Frontend runtime

Every page loads `assets/js/zs-icons.js` (inline SVG sprite) and
`assets/js/zs-core.js` first. Core exposes `window.ZS`: DOM helpers, money
formatting, toasts, drawers/modals, charts, reveal-on-scroll, a localStorage
store factory, and small utilities used by every page module.

| Module | Purpose |
|---|---|
| `zs-core.js` | Shared runtime, QR encoder (`ZS.qrSvg`), `bora.` storage namespace |
| `zs-data.js` | Seeded demo data (`ZS.seed`) for all surfaces |
| `zs-stk.js` | Simulated STK push (Safaricom M-Pesa, Airtel Money) with PIN keypad |
| `zs-alt.js` | Simulated alternative payments (card, bank, PayPal, Pesapal, crypto) |
| `zs-scan.js` | Camera scanner overlay (BarcodeDetector) with manual code entry |
| `api.js` | `window.ZSApi`: health probe, auth, payments, collections, balances |
| Page modules | `landing.js`, `console.js`, `sync.js`, `pay.js`, `wallet.js`, `signin.js`, `apps.js`, `loyalty.js`, `savings.js`, `church.js`, `boralaw.js`, `rotary.js`, `pwa.js` |

The service worker (`sw.js`) precaches the PWA shell and never caches `/api/`
requests, so live data always goes to the network. Same-origin GETs are
cache-first with a network fallback; navigation is network-first.

### Money model

Amounts are integer **minor units** (cents) end to end. The browser passes
`amountMinor` (KES × 100); the API stores `bigint`. Ledger entries are
append-only and double-entry: a positive amount is a debit, a negative amount a
credit, and every journal must sum to zero. A `CONSTRAINT TRIGGER ... DEFERRABLE
INITIALLY DEFERRED` checks the sum at commit time and rejects unbalanced batches.

### Payment and webhook flow

1. Client `POST /api/payments` with an `idempotencyKey` in the body, a CSRF
   header and the session cookie. Duplicate keys return the existing payment.
2. API creates a `payment_intents` row and a `payments` row via `MockRail`
   (`status: pending`).
3. When the intent auto-settles (or a webhook arrives), the API moves it to
   `succeeded`/`failed` and, on success, writes a balanced journal to
   `ledger_entries` inside the same transaction.
4. Provider webhooks hit `POST /api/webhooks/{provider}`. The raw event is
   persisted in its own committed transaction *before* signature validation, so
   forged calls are audited; replays are deduplicated by `(provider, event_id)`;
   unprocessed events are resumed on the next delivery.

## Deployment (AWS)

`server/aws/rds.yaml` is a CloudFormation template for RDS for PostgreSQL 16.4:
private subnets only, TLS forced (`rds.force_ssl=1`), gp3 encrypted storage,
credentials generated in Secrets Manager, deletion protection and snapshots.
`server/Dockerfile` builds the API for ECS Fargate. Use `DB_SSLMODE=verify-full`
with the RDS global CA bundle, then run `migrate.py` as a one-off task.

Full steps, environment variables and the endpoint reference are in
[`server/README.md`](server/README.md). No AWS resources have been created for
this repository.

## Mobile shells

Both wrappers load the same `app.html` — nothing is duplicated for mobile. The
wallet home links to BoraLaw and the other verticals under **More from
Bora**, and `boralaw.html` plus its assets are in the service-worker
precache, so the marketplace works inside either app and offline after install.

- `mobile/android` — Kotlin WebView, adaptive icon, splash, hardware back and a
  native QR bridge (`ZsNative.scan`). Build with JDK 17 + Android SDK 34.
- `mobile/ios` — SwiftUI + WKWebView with a native AVFoundation scanner sheet,
  privacy manifest and Fastlane metadata. Build with Xcode 15.

Store copy, changelogs and release notes in both `fastlane/` trees describe the
BoraLaw marketplace, the 20% client-payment fee, on-device statement upload in
Reconcile (CSV, OFX/QFX, XLSX, text PDF) and the Bora Pay virtual debit/credit
cards (Visa &amp; Mastercard in KES, USD, EUR or GBP at 1.5% per transaction and
3.5% forex). Version 3.5.0 / build 350.

See `mobile/android/README.md` and `mobile/ios/README.md`. No signed binaries are
produced or distributed.

## Verification

- 25 HTTP-level checks exercised against the real API and database: signup,
  duplicate email, login, session and CSRF enforcement, idempotent payments,
  collections totals, ledger balance, forged and replayed webhooks.
- 5 database invariants: idempotency replay returns the same payment,
  unbalanced journals are rejected at commit, session revocation takes effect,
  forged webhooks are recorded and refused, and the ledger sums to zero.
- Browser walkthroughs through browser-use: UI signup creates org + user +
  sessions + seeded ledger accounts; a wallet STK send and a paylink payment
  persist as `out` and `in` rows; stopping the API returns the pages to demo
  mode without breaking them.

## Honest gaps

- The merchant console and sync workbench still render seeded demo data; they
  do not read `/api/collections` yet.
- `MockRail` only. A Daraja adapter implementing the same three methods is the
  intended swap point; no real PSP or webhook secret is configured.
- Not implemented: email verification, OTP, passkeys/WebAuthn, password reset,
  refunds/payouts API, reconciliation matching, background workers, connection
  pooling, and provider fee calculation.
- No AWS resources, store builds or production secrets exist in this repo.
