# Bora — Build Plan

| Field | Value |
|---|---|
| Companion to | [`PRD.md`](PRD.md) v1.0 |
| Date | 2026-12-08 |
| Baseline | 3.5.0 · build 30500 (Android) / 350 (iOS) |
| Purpose | Sequence the work needed to take Bora from the 3.5.0 demo to a backend-true, hardened, horizontally complete suite |

This plan turns the PRD requirements (FR-/NFR- IDs) into workstreams, phases and
a backlog. Sizes are **indicative** (S ≤ 1 day, M 2–4 days, L 1–2 weeks, XL
needs breakdown). No calendar dates are asserted — sequence and exit criteria
gate each phase.

---

## 1. Current state at 3.5.0

**Shipped (demo):**

- Marketing site (`index.html`, `about.html`, `apps.html`), merchant console
  (`console.html`), reconciliation workbench (`sync.html`), hosted checkout
  (`pay.html`), steward auth (`signin.html`).
- Consumer wallet PWA (`app.html`, `wallet.html`) + six product flows
  (Bora Pay, BoraLaw, Bora Rewards, Bora Save, Bora Give, Rotary APP).
- **Bora Pay virtual cards** (`cards.html`, `zs-cards.js`): personal
  Visa/Mastercard in KES/USD/EUR/GBP funded from the wallet; dues paid by credit
  card; 1.5% per-transaction + 3.5% forex; freeze; **corporate** staff wallets,
  staff cards, and a receipt-backed expense-claim approval queue; email outbox.
- **Reconcile** statement upload (CSV/OFX/QFX/XLSX/text-PDF, on-device parse,
  auto-match, unmatched review).
- **BoraLaw** marketplace with book+pay rails, 20% client-payment fee, KES
  2,000/month practice subscription, offline cache.
- **Backend** (FastAPI + PostgreSQL): auth, idempotent payments, collections,
  double-entry ledger, HMAC webhooks, rate limits, audit log, AWS RDS template.
- **Mobile** Kotlin WebView + SwiftUI/WKWebView shells, native QR + file chooser,
  fastlane metadata.
- **Versioning** through 3.5.0; `CHANGELOG.md` backfilled to 3.2.0.

**Known gaps (from README "Honest gaps") — carried into this plan:**

| ID | Gap | Impact |
|---|---|---|
| G1 | Console + sync workbench render seeded data; they don't read `/api/collections` | Demo/live divergence |
| G2 | `MockRail` only; no real PSP/Daraja adapter or webhook secret | Cannot collect real money |
| G3 | Virtual cards, corporate wallets and claims are **client-only** (localStorage), no ledger/API persistence | Not auditable, not multi-device |
| G4 | No email verification, OTP, passkeys/WebAuthn or password reset | Weak account lifecycle |
| G5 | Notifications are a local **email outbox**; no real sender | No actual delivery |
| G6 | Fees (card 1.5%/3.5%, BoraLaw 20%) computed client-side only | No server source of truth |
| G7 | No refunds/payouts API; reconciliation matching is client-side | Incomplete money lifecycle |
| G8 | No background workers, connection pooling, or provider fee calculation | Not production-scale |
| G9 | No AWS resources, store builds or production secrets | Demo only (by design) |

By design and **not** gaps to close: no real money movement, no binaries, no
regulatory licence (see PRD §10).

---

## 2. Architecture (working model)

```
Pages (HTML) ── assets/js/*.js ── window.ZS (UI + simulations)
                    └─ zs-cards.js (ZSCards)  zs-parse.js  zs-stk/alt.js  zs-scan.js
                    └─ api.js (ZSApi) ── fetch + cookies + CSRF
                                            │
                                       FastAPI (server/app.py)
                                  auth · payments · collections · ledger · webhooks
                                            │ psycopg 3
                                    PostgreSQL (RDS-ready, double-entry)
```

- Wallet/PWA and both mobile shells load the same `app.html`.
- Money is integer **minor units**; ledger journals must sum to zero.
- The frontend degrades to `localStorage` demo mode when `/api/health` fails.

---

## 3. Workstreams

| WS | Workstream | Requirements |
|---|---|---|
| WS-A | Platform & backend | NFR-01..09, G1, G2, G7, G8 |
| WS-B | Bora Pay (wallet, cards, corporate) | FR-PAY-01..08, FR-CORP-01..08, G3, G6 |
| WS-C | Reconcile | FR-REC-01..06, G7 |
| WS-D | Verticals (Law, Rewards, Save, Give, Rotary) | FR-LAW-01..06, FR-VER-01..05, FR-NOT-01..03 |
| WS-E | Console, checkout, store presence | FR-CHK-01..05, FR-CON-01..03 |
| WS-F | Mobile shells | NFR-02, FR-REC-03 |
| WS-G | Auth & security | NFR-03, G4 |
| WS-H | QA, release, docs | All (verification), §9 |

---

## 4. Phased roadmap

Each phase has an objective and **exit criteria**; do not start the next until
the exit criteria hold.

### Phase 0 — Ground truth & guardrails
**Objective:** lock the baseline and the safety net before feature work.
- Land `docs/PRD.md` + `docs/BUILD_PLAN.md`; link them from `README.md`.
- Capture the existing verification suite (25 HTTP checks, 5 DB invariants,
  browser walkthroughs) as a runnable script/doc so regressions are visible.
- Confirm the version-bump formula (§9) and the disclaimers checklist (PRD §10).
**Exit:** docs merged; server tests runnable locally; disclaimer checklist exists.
*Req:* PRD/BUILD_PLAN; NFR-09 baseline.

### Phase 1 — Backend truth for money flows (P0)
**Objective:** make the server the source of truth for what today is client-only.
- **G3:** add API + tables for virtual cards, corporate wallets, staff roster,
  claims; persist fund/dues/claim actions; write ledger journals (balanced).
- **G1:** wire `console.html` and `sync.html` to `/api/collections` and a new
  reconciliation endpoint instead of seeded data.
- **G6:** compute card 1.5%/3.5% and BoraLaw 20% **server-side**, echoed to UI.
- **FR-CORP / FR-PAY:** claim approval becomes an atomic server transaction
  (allocate amount+fee, update status, emit notification record).
**Exit:** golden paths read/write the API; every money action yields a balanced
journal (ledger sum = 0); idempotent on retry.

### Phase 2 — Auth & security hardening (P0)
**Objective:** credible account lifecycle.
- **G4:** email verification, password reset, optional OTP for sensitive ops
  (card issuance, claim approval); reserve passkeys/WebAuthn as P2.
- Extend rate limits and audit coverage; document secret management.
**Exit:** verification/reset flows tested; NFR-03 extended and green.

### Phase 3 — Payments depth (P1)
**Objective:** a complete money lifecycle and a real-rail swap point.
- **G7:** refunds/payouts API with ledger entries and idempotency.
- **G2:** define a `Rail`/PSP adapter interface; add an M-Pesa Daraja adapter
  **behind a feature flag** (no secrets in repo); HMAC verification per provider.
- **G7:** server-side reconciliation matching (confidence score + mandatory
  manual review of low-confidence lines) replacing the client-only matcher.
**Exit:** refund/payout tested end to end; adapter swappable without UI change;
matching endpoint returns matches + a never-hidden unmatched list.

### Phase 4 — Vertical depth (P1)
**Objective:** each vertical has one persisted happy path.
- Rewards: earn/redeem voucher ledger. Save: deposits + simulated yield. Give:
  fund ledger + instant receipts. Rotary: dues/points/committees. BoraLaw:
  booking→payment→20% split persisted, practice subscription.
- Keep all vertical disclaimers (PRD §10 / FR-VER-02, FR-VER-04, FR-LAW).
**Exit:** persisted happy path + tests per vertical; disclaimers intact.

### Phase 5 — Mobile parity & store readiness (P1)
**Objective:** new flows work in both shells and metadata is current.
- Verify Phase 1–4 flows in Android/iOS WebViews; confirm native bridges
  (QR, file chooser). Refresh fastlane metadata, screenshots and version.
**Exit:** parity checklist green in both shells; metadata matches release; no
binaries produced or claimed (NFR-02).

### Phase 6 — Scale & operations (P2)
**Objective:** operability.
- **G8:** connection pooling, background worker (webhook retries + real email
  sender replacing the outbox), health/metrics, backup posture.
**Exit:** pool + worker run locally; health/metrics exposed; email sender wired
behind config.

**Dependencies:** Phase 1 underpins 3 & 4 (needs the server ledger). Phase 2 can
start parallel to late Phase 1 but gates release of sensitive ops. Phase 5 runs
after 1–4 for parity. Phase 6 last.

---

## 5. Backlog (epics → stories)

Priority: **P0** next milestone · **P1** next · **P2** later. Size: S/M/L/XL.

### WS-A — Platform & backend
| Story | Pri | Size | Req |
|---|---|---|---|
| A1 Card/corporate/claim schema + migrations | P0 | L | G3, FR-CORP-01..07 |
| A2 Ledger journals for fund/dues/claim-approval | P0 | L | NFR-04, FR-PAY-02/03, FR-CORP-06 |
| A3 Console + sync read `/api/collections` | P0 | M | G1, FR-CON-01 |
| A4 Recon endpoint (matches + unmatched) | P1 | L | G7, FR-REC-02/05 |
| A5 Refunds/payouts API | P1 | L | G7, FR-CHK |
| A6 PSP `Rail` adapter interface + Daraja stub behind flag | P1 | L | G2, NFR-03 |
| A7 Provider + platform fee calculation server-side | P0 | M | G6, FR-PAY-05, FR-LAW-03 |
| A8 Connection pooling + worker + metrics | P2 | L | G8, NFR-08 |

### WS-B — Bora Pay
| Story | Pri | Size | Req |
|---|---|---|---|
| B1 Persist personal card funding + dues via API | P0 | M | FR-PAY-02/03 |
| B2 Issue/freeze personal cards against API | P1 | M | FR-PAY-06/07 |
| B3 Corporate wallet + staff roster persistence | P0 | M | FR-CORP-01 |
| B4 Fund staff wallet / issue card / fund debit card (API) | P0 | L | FR-CORP-02/03/04 |
| B5 Claim submit (narration + file) → API | P0 | M | FR-CORP-05 |
| B6 Approval queue + atomic allocate/reject | P0 | L | FR-CORP-06/07 |
| B7 Email notifications tied to sign-up address (outbox→record) | P0 | M | FR-NOT-01..03 |

### WS-C — Reconcile
| Story | Pri | Size | Req |
|---|---|---|---|
| C1 Harden parser tests (CSV/OFX/QFX/XLSX/PDF edge cases) | P0 | M | FR-REC-01 |
| C2 Accept/reject matches UI + post accepted | P1 | M | FR-REC-05 |
| C3 Persist reconciled batches | P1 | M | FR-REC-06, G1 |

### WS-D — Verticals
| Story | Pri | Size | Req |
|---|---|---|---|
| D1 BoraLaw booking→payment→20% split persisted | P1 | L | FR-LAW-01..05, G6 |
| D2 Rewards earn/redeem voucher ledger | P1 | M | FR-VER-01 |
| D3 Save deposits + simulated yield | P1 | M | FR-VER-02 |
| D4 Give fund ledger + instant receipt | P1 | M | FR-VER-03 |
| D5 Rotary dues/points/committees persisted | P1 | M | FR-VER-04 |
| D6 Wallet "More from Bora" linkage audited | P1 | S | FR-VER-05 |

### WS-E — Console, checkout, store presence
| Story | Pri | Size | Req |
|---|---|---|---|
| E1 Console dashboard API-backed KPIs | P0 | M | FR-CON-01, G1 |
| E2 Checkout receipts + ledger on success | P0 | S | FR-CHK-03 |
| E3 Dues reminders (batched, opt-out) | P1 | M | FR-CHK-05 |
| E4 `apps.html` accuracy + about leadership | P1 | S | FR-CON-02/03 |

### WS-F — Mobile
| Story | Pri | Size | Req |
|---|---|---|---|
| F1 Parity checklist across new flows in both shells | P1 | M | NFR-02 |
| F2 Native file chooser + QR bridges regression | P1 | S | FR-REC-03 |
| F3 fastlane metadata + screenshots refresh | P1 | S | FR-CON-02 |

### WS-G — Auth & security
| Story | Pri | Size | Req |
|---|---|---|---|
| G1a Email verification | P0 | M | G4, NFR-03 |
| G1b Password reset | P0 | M | G4 |
| G1c OTP for card issue / claim approval | P1 | M | G4 |
| G1d Passkeys/WebAuthn | P2 | L | G4 |
| G1e Rate-limit + audit coverage pass | P0 | S | NFR-03, NFR-08 |

*(WS-G story IDs G1a–G1e are distinct from the gap IDs G1–G9.)*

### WS-H — QA, release, docs
| Story | Pri | Size | Req |
|---|---|---|---|
| H1 Extend HTTP suite (cards, claims, refunds, payouts, matching) | P0 | L | §8 |
| H2 Extend DB invariants (card journals, atomic claims, fee accounts) | P0 | M | NFR-04 |
| H3 Browser golden-path sweep per product | P0 | M | §8 |
| H4 `CHANGELOG.md` + fastlane metadata per release | P0 | S | §9 |
| H5 Accessibility + offline/PWA regression | P1 | M | NFR-01, NFR-07 |

---

## 6. Testing & verification strategy

- **Unit:** `zs-parse.js` per format incl. malformed input; `zs-cards` quote math
  (1.5%/3.5%, KES/USD/EUR/GBP); BoraLaw 20% split.
- **HTTP (extend the existing 25):** card funding + claim approval idempotency,
  refunds/payouts, matching, email verification/reset, CSRF and rate limits.
- **DB invariants (extend the existing 5):** card-funding journals balance;
  claim approval is atomic; platform fee accounts are correct; ledger sums to 0.
- **Browser (browser-use):** golden path per product; zero console errors
  (document expected `/api/health` 404 in demo mode); offline PWA; scanner.
- **Mobile:** parity smoke in Android/iOS shells (emulator/simulator when
  available); native bridges.
- **Regression:** API-down demo-mode fallback (NFR-09); service-worker cache
  busting.

---

## 7. Backlog sizing summary

Indicative counts by priority (not a schedule):

| Priority | Stories | Rough size mix |
|---|---|---|
| P0 | ~20 | mostly M/L |
| P1 | ~18 | mostly M |
| P2 | 2 | L |

P0 = Phases 1–2 + docs/tests; P1 = Phases 3–5; P2 = Phase 6.

---

## 8. Release & versioning process

**Version formula (observed convention):**
- Android `versionCode = major*10000 + minor*100 + patch` → `3.5.0 = 30500`.
- iOS `CURRENT_PROJECT_VERSION = major*100 + minor*10 + patch` → `3.5.0 = 350`;
  `MARKETING_VERSION = 3.5.0` (semver).

**Per release:**
1. Bump `mobile/android/app/build.gradle.kts` (`versionCode`, `versionName`) and
   `mobile/ios/Bora.xcodeproj/project.pbxproj` (`CURRENT_PROJECT_VERSION`,
   `MARKETING_VERSION`); update the WebView user-agent string.
2. Add `mobile/android/fastlane/.../changelogs/<versionCode>.txt`; rewrite iOS
   `release_notes.txt`; refresh store `keywords`/`subtitle`/descriptions.
3. Update `CHANGELOG.md` and bump `sw.js` `VERSION` + shell `?v=` query strings.
4. Verify: server tests, browser golden paths, mobile parity, console clean.
5. Tag annotated (`git tag -a 3.6.0`) and record the release line.

**Git hygiene:** commits use per-command identity
`-c user.name="Bora" -c user.email="dev@bora.demo"`; commit, push and tag
are **separate, explicit** steps — never bundled or proactive. No secrets, no
binaries.

---

## 9. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Scope creep across six products | Phase gates; P0 first; explicit non-goals (PRD §11) |
| Demo/live divergence (localStorage vs API) | Phase 1 makes server the source of truth; NFR-09 fallback tested |
| Client-only state today (G3) | Prioritise card/corporate/claim persistence in Phase 1 |
| Regulatory/clean-room framing drift | Disclaimers checklist enforced in DoD; PRD §10 |
| PSP integration realism/security | Adapter interface + feature flag + HMAC; no secrets committed |
| PWA cache staleness | `sw.js` VERSION + `?v=` bump on every asset change |
| Browser API support (BarcodeDetector) | Manual code fallback already present; test Chrome + Safari |
| Fabricated PII perception | Clear demo labels; no real identities implied |
| Email is outbox-only (G5) | Label as demo; real sender in Phase 6 |
| Test coverage lag as API grows | H1/H2 in Phase 1–3 gate, not after |

---

## 10. Definition of Done (per story)

- The PRD requirement + its acceptance criteria are met.
- Works in **demo mode**; where applicable, also in **live API mode**.
- Browser verification with **zero unexpected console errors** (documented
  `/api/health` 404 in demo is acceptable).
- Unit/HTTP/DB tests added or extended and green.
- `CHANGELOG.md` + fastlane metadata updated; version bumped per §8.
- PRD §10 disclaimers intact; no secrets; **no binaries**.
- Linked docs (PRD/build plan/README/server README) updated if behaviour or
  endpoints changed.

---

## 11. Suggested reading order

1. `docs/PRD.md` — what and why (requirements FR-/NFR-).
2. This file — when and how (phases, backlog, DoD).
3. `README.md` — architecture, backend, mobile, verification, honest gaps.
4. `server/README.md` — endpoint reference and deployment.
5. `CHANGELOG.md` — what shipped to date.
