# Bora — Product Requirements Document (PRD)

| Field | Value |
|---|---|
| Product | Bora collections, reconciliation and payments suite |
| Document version | 1.0 (draft for review) |
| Date | 2026-12-08 |
| Current release | 3.5.0 · build 30500 (Android) / 350 (iOS) |
| Owner | Bora product |
| Status | Draft — base for the build plan in [`BUILD_PLAN.md`](BUILD_PLAN.md) |

> **Repository ground rules (binding).** This repository is a clean-room demo.
> There is no real money movement, no provider credentials, no store binaries and
> no regulatory licence claimed. Every name, balance, statement, receipt, rating
> and fee is fabricated. These constraints apply to every requirement below and
> are restated in §10.

---

## 1. Overview

Bora is a payments and reconciliation suite for Kenyan cooperatives,
churches, malls, clubs and small merchants. It combines:

- a **merchant console** (dashboard + reconciliation workbench),
- **hosted paylinks/checkout**,
- a **consumer wallet** delivered as a PWA and native mobile shells,
- **Bora Pay** — the finance core that collects, reconciles, holds balances and
  issues **Visa & Mastercard virtual debit/credit cards**, including a corporate
  account for staff, and
- five **vertical products**: Bora Rewards, Bora Save, Bora Give, BoraLaw and the
  Rotary APP.

A small **FastAPI + PostgreSQL** backend can persist accounts, payments and a
double-entry ledger; without it every surface runs on seeded demo data in
`localStorage`.

### 1.1 Problem

Kenyan cooperatives, churches, malls and SMEs collect money across M-Pesa,
Airtel Money, bank, card, PayPal, Pesapal and crypto rails, but reconcile it by
hand. Members, donors and staff have no single wallet view, and corporate spend
(dues, field expenses, staff cards) lacks a clean approval and expensing trail.

### 1.2 Vision

One login that collects, reconciles, holds and spends — for the organisation and
for the people inside it — with an honest audit trail and no spreadsheet
reconciliation.

### 1.3 Goals

- A single reconciliation workspace that turns a bank statement into matched
  collections with an explicit, honest unmatched list.
- A wallet that pays dues, bills, paylinks and (through virtual cards) online and
  foreign-currency spend.
- A corporate Bora Pay that funds staff wallets, issues staff cards and runs a
  receipt-backed expense approval queue.
- Parity of the consumer experience across web PWA, Android and iOS.
- A backend that is honest about what is simulated and easy to swap onto a real
  PSP.

### 1.4 Non-goals (this phase)

- Real money movement, real card issuance or PSP/Daraja credentials.
- Building, signing or publishing APK/AAB/IPA binaries.
- A regulatory licence or claims of one.
- Becoming a full AR/accounting suite (see positioning note in §9.3).

---

## 2. Personas

| Persona | Context | Primary jobs |
|---|---|---|
| **Coop finance steward** | Runs collections for a SACCO/cooperative | Send paylinks, upload bank statements, reconcile, chase dues, approve expenses |
| **Corporate Bora Pay admin** | Finance lead on a Bora Corporate account | Fund staff wallets, issue staff cards, approve receipt-backed claims, allocate funds |
| **Employee / retail customer** | Staff or customer under a corporate account | Hold a wallet, spend on an issued card, submit expenses with receipts and narrations, get notified |
| **Member / donor** | Cooperative member or church giver | Pay dues/tithes/offerings, get instant receipts, see history |
| **Mall shopper (Bora Rewards)** | Earns and redeems at mall stores and Jaza | Earn points, redeem vouchers |
| **Saver (Bora Save)** | Puts money into money-market/fixed savings | Deposit, track yield (custody narrative only) |
| **Client & advocate (BoraLaw)** | Seeks or provides legal counsel | Book and pay for counsel; manage a practice subscription |
| **Club admin / member (Rotary APP)** | Club operations | Track attendance, dues, points, committees |
| **Merchant/developer** | Integrates or operates | Use the ledger API, configure webhooks |

Pronouns are neutral throughout; personas are illustrative.

---

## 3. Product map

| # | Product | Surface(s) | Status at 3.5.0 |
|---|---|---|---|
| P0 | **Platform** — runtime, data, backend, PWA, mobile shells | `zs-core.js`, `server/`, `sw.js`, `mobile/` | Shipped (demo + optional live API) |
| P1 | **Bora Pay** — wallet, paylinks, dues, **virtual cards**, corporate | `borapay.html`, `cards.html`, `wallet.html`, `app.html`, `zs-cards.js` | Shipped |
| P2 | **Reconcile** — statement upload + matching workbench | `sync.html`, `zs-parse.js`, `sync.js` | Shipped (client-side) |
| P3 | **Merchant console** — dashboard | `console.html`, `console.js` | Shipped (seeded data) |
| P4 | **Checkout** — hosted paylink + steward auth | `pay.html`, `signin.html`, `signin.js` | Shipped |
| P5 | **BoraLaw** — legal marketplace | `boralaw.html`, `boralaw.js` | Shipped |
| P6 | **Bora Rewards** — mall & Jaza loyalty | `loyalty.html`, `loyalty.js` | Shipped |
| P7 | **Bora Save** — savings | `savings.html`, `savings.js` | Shipped |
| P8 | **Bora Give** — church giving | `church.html`, `church.js` | Shipped |
| P9 | **Rotary APP** | `rotary.html`, `rotary.js` | Shipped |
| P10 | **Store presence** — listing + apps | `apps.html`, `mobile/*/fastlane` | Shipped (no binaries) |

Reference copy for each product lives in `index.html` (product grid, lines
427–470). Requirement IDs below are the traceability anchor for the build plan.

---

## 4. Functional requirements

Legend: **P0** must-have for the next milestone · **P1** next · **P2** later.
Each requirement is written so it can become a test.

### 4.1 Bora Pay — wallet & personal virtual cards

| ID | Pri | Requirement |
|---|---|---|
| FR-PAY-01 | P0 | A user can hold a wallet balance in KES and see balance and recent activity; balance persists across reload. |
| FR-PAY-02 | P0 | A user can fund a **virtual debit card** from the wallet; the wallet is debited by amount + fee and the card credited. |
| FR-PAY-03 | P0 | A user can **pay dues** with a **virtual credit card**; the card is charged amount + fee (+ forex when non-KES) funded from the wallet. |
| FR-PAY-04 | P0 | Cards are issued as **Visa or Mastercard** in **KES, USD, EUR or GBP**. Card numbers are masked to the last four before storage. |
| FR-PAY-05 | P0 | A **1.5% per-transaction fee** applies to card transactions; a **3.5% forex markup** applies to foreign-currency spend; both are shown **before** the user confirms. |
| FR-PAY-06 | P0 | A user can freeze/unfreeze a personal card; freeze is reflected in card status. |
| FR-PAY-07 | P1 | A user can issue a new personal card (network, type, currency, label) subject to validation. |
| FR-PAY-08 | P1 | Wallet/card funding writes a transaction row and a line to the email outbox (§4.6). |

**Acceptance (FR-PAY-02):** Given wallet KES 96,480.75 and a KES debit card at
24,000, funding 1,000 debits the wallet by 1,015 (1,000 + 15 fee) and credits the
card to 25,000; a "Debit card funded" email is queued; state survives reload.

### 4.2 Bora Pay — corporate account, staff & expense claims

| ID | Pri | Requirement |
|---|---|---|
| FR-CORP-01 | P0 | A **Bora Corporate** account holds a corporate wallet and a roster of employee/retail-customer profiles (name, role, dept, email, phone, wallet). |
| FR-CORP-02 | P0 | The corporate account can **fund a staff/retail wallet** from the corporate wallet; both parties are emailed. |
| FR-CORP-03 | P0 | The corporate account can **issue virtual debit/credit cards** to staff/retail profiles from the corporate wallet. |
| FR-CORP-04 | P0 | The corporate account can **fund a staff debit card** from the corporate wallet (amount + fee), with the correct email trail. |
| FR-CORP-05 | P0 | A staff profile can **submit an expense claim** for a credit-card spend with a **narration** and an attached **receipt/proof-of-payment**; claims only apply to credit cards owned by that profile. |
| FR-CORP-06 | P0 | Submitted claims enter a **corporate Bora Pay approval queue**; the approver can **approve** (allocating amount + fee from the corporate wallet to the staff wallet) or **reject** (with a reason). |
| FR-CORP-07 | P0 | Claims display merchant, narration, amount/currency, a computed quote (amount, fee, forex, total), file name/size and status (`pending → approved / rejected`). |
| FR-CORP-08 | P1 | Corporate transactions appear in a corporate activity feed (funding, settlement, deposits). |

**Acceptance (FR-CORP-06):** Approving claim CLM-2041 (KES 3,200) allocates KES
3,248 from the corporate wallet, reduces the pending queue by one, and queues an
"Expense approved and funded" email to the staff profile plus an "Expense
approved" email to the finance mailbox.

### 4.3 Reconcile — statement upload & matching

| ID | Pri | Requirement |
|---|---|---|
| FR-REC-01 | P0 | A user can upload a bank statement as **CSV, OFX/QFX, XLSX or text-based PDF**; it parses **on the device** (no server round-trip). |
| FR-REC-02 | P0 | Each parsed line is matched to a member or pledge **automatically**; unmatched lines are shown in an explicit, reviewable list before posting. |
| FR-REC-03 | P0 | The upload control opens the **system file picker** inside both the browser and mobile shells. |
| FR-REC-04 | P0 | The workbench top bar shows the **file name and line count** once a statement is loaded. |
| FR-REC-05 | P1 | The user can accept/reject suggested matches line by line and post accepted matches. |
| FR-REC-06 | P1 | Reconciled batches are persisted (client store today; server later — see gap G1). |

### 4.4 Checkout & paylinks

| ID | Pri | Requirement |
|---|---|---|
| FR-CHK-01 | P0 | A hosted paylink collects a payment in KES with an amount, payer identity and cause. |
| FR-CHK-02 | P0 | Simulated rails: **M-Pesa (STK), Airtel Money, card, bank, PayPal, Pesapal, crypto**, each with a PIN/confirmation step where applicable. |
| FR-CHK-03 | P0 | A successful payment produces a receipt and, with the API running, an `in` collection row and a balanced ledger journal. |
| FR-CHK-04 | P0 | Payments are **idempotent** by a client-supplied key; CSRF and session are enforced server-side. |
| FR-CHK-05 | P1 | Reminders for unpaid dues without nagging (batched, opt-out). |

### 4.5 BoraLaw — legal marketplace

| ID | Pri | Requirement |
|---|---|---|
| FR-LAW-01 | P0 | Browse KSL-registered advocates across **24 areas of law**, filter by speciality, ranking and price. |
| FR-LAW-02 | P0 | **Book a consultation and pay** via M-Pesa, Airtel, bank, card or crypto. |
| FR-LAW-03 | P0 | Every client receipt shows the **20% service fee** and the advocate's share. |
| FR-LAW-04 | P0 | Advocates can join for **KES 2,000/month** with a verified profile. |
| FR-LAW-05 | P0 | BoraLaw is one tap from the wallet home and **cached for offline reading**. |
| FR-LAW-06 | P1 | Practice dashboard: manage availability, bookings and payouts overview (all simulated). |

### 4.6 Notifications (email outbox)

| ID | Pri | Requirement |
|---|---|---|
| FR-NOT-01 | P0 | **Every transaction** produces an email notification to the address **used at sign-up**, plus internal finance/operations recipients where relevant. |
| FR-NOT-02 | P0 | Emails are captured in a local outbox (`bora.mailbox`, newest-first) in the demo; a real sender is a later integration (gap G5). |
| FR-NOT-03 | P1 | Subjects/details are human-readable and consistent across products. |

### 4.7 Verticals — Rewards, Save, Give, Rotary

| ID | Pri | Requirement |
|---|---|---|
| FR-VER-01 | P1 | **Bora Rewards:** earn at mall stores and Jaza, redeem vouchers from one pass. |
| FR-VER-02 | P1 | **Bora Save:** money-market and fixed savings with Tradium custody **copy only** (no licence claimed, no custody exists). |
| FR-VER-03 | P1 | **Bora Give:** tithes/offerings with an instant receipt and a fund ledger (Catholic Church of Kenya, C3 as demo audiences). |
| FR-VER-04 | P1 | **Rotary APP:** attendance, dues, points and committees for the Rotary Club of Nairobi-Lang'ata as **demo data** — not an official Rotary product. |
| FR-VER-05 | P1 | Each vertical is linked from the landing grid, footer and wallet "More from Bora". |

### 4.8 Merchant console & apps listing

| ID | Pri | Requirement |
|---|---|---|
| FR-CON-01 | P0 | Console dashboard shows collections, dues and activity (seeded data today; API-backed later — gap G1). |
| FR-CON-02 | P1 | Store listing (`apps.html`) accurately describes the app; **no binaries** are offered or claimed. |
| FR-CON-03 | P1 | `about.html` shows company and leadership org structure. |

---

## 5. Non-functional requirements

| ID | Pri | Category | Requirement |
|---|---|---|---|
| NFR-01 | P0 | Offline/PWA | The wallet PWA installs, precaches its shell, and serves cached pages offline; `/api/` is never cached. |
| NFR-02 | P0 | Mobile parity | Android (Kotlin WebView) and iOS (SwiftUI/WKWebView) load the same `app.html`; native QR (and statement file chooser) bridge works. |
| NFR-03 | P0 | Security | Server: PBKDF2/scrypt password hashing, hashed session tokens, HMAC-verified webhooks, CSRF on state changes, per-route rate limits, audit log. |
| NFR-04 | P0 | Money integrity | Amounts are integer **minor units** (bigint) end to end; ledger is append-only double-entry that **must sum to zero** (deferred constraint). |
| NFR-05 | P0 | Data minimisation | Card details are reduced to the last four digits before anything is stored. |
| NFR-06 | P1 | Performance | Pages are static and dependency-free; interaction (fund, approve, upload) responds without a build step. |
| NFR-07 | P1 | Accessibility | Keyboard-operable controls, labelled inputs, sufficient contrast, focus states. |
| NFR-08 | P1 | Observability | `GET /api/health` reports DB connectivity; auth and payment actions are audited. |
| NFR-09 | P1 | Resilience | With the API down, the frontend shows a "Demo mode" chip and keeps working on `localStorage`. |
| NFR-10 | P2 | i18n | Copy is centralised enough to add locales (Swahili) later. |

---

## 6. Data & architecture summary

- **Frontend runtime:** `window.ZS` (`zs-core.js`) — DOM, money, toasts,
  drawers, charts, `bora.` localStorage store, QR encoder.
- **Domain modules:** `zs-cards.js` (`window.ZSCards`: wallet, personal cards,
  corporate cards, claims, quotes, email notifications), `zs-parse.js`
  (statement parsing), `zs-stk.js` / `zs-alt.js` (payment simulators),
  `zs-scan.js` (scanner), `api.js` (`window.ZSApi`).
- **Backend:** FastAPI (`server/app.py`) + PostgreSQL. Implemented endpoints:
  `/api/health`, `/api/auth/{signup,login,logout,me}`, `POST/GET /api/payments`,
  `/api/collections`, `/api/ledger/balance`, `POST /api/webhooks/{provider}`.
- **Money model:** double-entry ledger, balanced-journal trigger, minor units.
- **Mobile:** `mobile/android`, `mobile/ios`; shared `app.html`; fastlane
  metadata; version 3.5.0.

Full detail is in [`README.md`](../README.md) and [`server/README.md`](../server/README.md).

---

## 7. Success metrics

| Area | Metric (demo-appropriate) |
|---|---|
| Reconcile | % of uploaded statement lines auto-matched; unmatched lines always reviewable (target: 100% surfaced, never hidden) |
| Bora Pay | Fund/dues/claims flows complete without console errors; fee math correct to the shilling |
| Corporate | Pending claims fully cleared through the queue; every action emits an email |
| Parity | Same flows work in browser, Android and iOS shells |
| Quality | Zero console errors on golden paths; backend invariants (idempotency, balance, CSRF, webhook) hold |
| Honesty | No surface claims a licence, binary or real money movement |

---

## 8. Release scope

| Version | Theme | Headline |
|---|---|---|
| 3.2.0 | Baseline | Installable app, offline receipts, card freeze across rails |
| 3.3.0 | BoraLaw | Marketplace, book+pay, 20% fee, KES 2,000/mo, offline |
| 3.4.0 | Reconcile + Rotary | Statement upload (CSV/OFX/XLSX/PDF), Rotary app, per-product auth |
| 3.5.0 | **Bora Pay cards** | Virtual debit/credit (Visa/Mastercard, 4 currencies, 1.5%/3.5%), corporate staff cards + claims, email notifications |
| next | **Backend truth** | Wire console/sync to API, persist cards/claims server-side (see build plan Phase 1) |

---

## 9. Assumptions, positioning & open questions

### 9.1 Assumptions
- "Upload/share/downloadable" means a verbatim local copy in the project
  directory; attached pictures live in `~/Downloads`.
- Store presence = PWA + native **source** + listing pages; no binaries.
- Demo data is fabricated and must stay clearly labelled.

### 9.2 Open questions
- Should the corporate card/claims model move to the **server ledger** before or
  after auth hardening? (build plan sequences it as Phase 1 → Phase 2.)
- Which single PSP should the first **real adapter** target behind a feature
  flag — M-Pesa Daraja, or a card processor? (Recommend Daraja for collections.)
- Should BoraLaw's 20% fee and the card 1.5%/3.5% fees be **calculated
  server-side** as the source of truth? (Recommend yes — see gap G6.)

### 9.3 Positioning
Bora is a **niche collection and reconciliation layer** for Kenyan
cooperatives, churches, malls and small merchants — not an AR-suite competitor.
Depth is in the rails, reconciliation and the corporate wallet/card flow, not in
enterprise AR breadth.

---

## 10. Constraints & compliance (binding)

- **Clean-room:** original layouts, copy and assets; no other product's naming,
  code or imagery.
- **Demo only:** fabricated names, balances, statements, receipts, ratings, fees;
  simulated rails (`MockRail`); no Daraja/PSP secrets.
- **No binaries:** no APK/AAB/IPA built, committed or published. Store pages
  describe source and PWA only.
- **Disclaimers:** Jaza/mall names illustrative; Tradium custody narrative only —
  no licence claimed; BoraLaw lawyers/ratings/fees/approval status fabricated,
  20% fee and receipts simulated, no retainer created; Rotary name/figures used
  as demo data, no affiliation claimed; card details reduced to last four.
- **No regulatory licence** is claimed anywhere in the UI.

---

## 11. Out of scope

- Real KYC/AML, real card issuing/processing, real settlement.
- Real email delivery, real OTP/SMS gateways.
- Signed app binaries and app-store submission.
- Accounting/tax filing, payroll, lending.
