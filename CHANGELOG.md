# Changelog

All notable changes to Bora are documented here. This is a clean-room demo:
no real money moves and no legal service is offered.

Versions map to the Android `versionCode` and the iOS build, so 3.5.0 ships as
build 30500 on Android and build 350 on iOS. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Bora Law ERP, a practice management workspace for law firms:
  - Matters with a stage pipeline, conflict checks against existing clients and
    adverse parties, hearings, filings and task tracking.
  - Clients, prospects and conflict issues with conversion of a prospect into
    a client and matter.
  - Document register with versions, upload, analysis flags and redaction.
  - Billing with proforma and tax invoices, 16% VAT, 5% withholding, KRA eTIMS
    submission, M-PESA STK Push collection and receipts.
  - Trust accounting: client ledgers, receipt and payment posting, overdraw
    guard, pro-rata interest, three-way reconciliation and a hash-chained
    audit trail that can be verified, tampered with in the demo and resealed.
  - Double-entry journals and a chart of accounts with a live trial balance.
  - AI legal operations: document analysis, legal research assistant, draft
    notes and matter risk scoring, all behind human review gates and prompt
    injection screening.
  - Reports with accounts-receivable aging, client revenue, matter
    profitability and CSV exports.
  - Team roles and permissions (managing partner, partner, advocate,
    accountant, clerk) with a view-as switch, integrations (M-PESA, eTIMS,
    Microsoft 365, Google Workspace, QuickBooks, Zoho, Claude) and CSV data
    migration with validation preview.
  - Client portal: firm-side link manager (one-time sign-in links scoped to
    one client, 7-day expiry, single use, revocable) plus a client-facing
    portal page where clients see their matters and timelines, view and
    download documents shared by the firm, upload documents, view and pay
    issued invoices by M-PESA STK Push or bank transfer, check their trust
    ledger and message the firm — every portal action posts the matching
    receipt, journal and audit-chain entry in the firm workspace.
  - Two-factor authentication: TOTP authenticator setup with QR code, ten
    hashed single-use backup codes shown once, code regeneration, disable
    with verification, and a second sign-in step on the Law ERP sign-in page
    recorded in the audit trail.
  - Time & expenses: log time entries (fee earner, matter, narrative, hourly
    rate) and expenses (category, amount) against matters, see unbilled work
    in progress, turn selected unbilled entries into a proforma invoice with
    optional VAT, and return entries to unbilled when a draft proforma is
    deleted. Includes a Time & expenses CSV export.
  - Ethical walls: partners and the managing partner can screen selected staff
    from a matter with a note. Screened staff no longer see the matter, its
    documents, calendar entries and tasks, time and expenses, invoices, AI
    review queue, reports, exports or related audit entries; the managing
    partner always retains oversight. Seeded wall screens Grace Njeri from
    M-2026-045.
  - Accounts & statements: profit and loss (all time, this month, last
    month), balance sheet with a balanced check, monthly VAT return summary
    from issued invoices and credit notes (output VAT only, with an explicit
    in-app note), and an operating bank reconciliation with deposits in
    transit, outstanding payments and statement comparison.
  - HR & payroll: staff register and a monthly payroll run using a simplified,
    illustrative Kenyan statutory model (NSSF, SHIF, Housing Levy, PAYE bands
    and personal relief — labelled as a demo, not tax advice), posting an
    accrual journal and a net-salary payment journal.
  - Branches: offices with staff and managers, matters and invoices tagged to
    a branch, branch cards and a performance table (matters, billed,
    collected, outstanding, unbilled WIP), and adding new branches.
  - New permissions for time & expenses, accounts, payroll, branches and
    ethical walls across the role set, with updated navigation for time,
    accounts, HR and branches.

## [3.5.0] - 2026-12-02

### Added

- Virtual debit and credit cards under Bora Pay: issue Visa or Mastercard in
  KES, USD, EUR or GBP.
- Fund a virtual debit card straight from the wallet.
- Pay club dues with a virtual credit card, funded from the wallet.
- Corporate Bora Pay: fund employee and retail-customer wallets, issue staff
  debit and credit cards from the corporate wallet, and route receipt-backed
  expense claims to a single approval queue that allocates funds on approval.
- Staff profiles can upload receipts and proof-of-payment documents with
  narrations for expenses run from their virtual credit cards.
- Email receipts and alerts on every transaction, sent to the address used at
  sign-up.
- About page with leadership org structure and profiles.
- Narrated full product tour video.

### Changed

- A 1.5% per-transaction fee and a 3.5% forex markup on foreign-currency spend,
  both shown before the customer confirms.
- Bora Pay marketing pages, app listings, store metadata and mobile app version
  strings now describe virtual cards.

## [3.4.0] - 2026-12-01

### Added

- Reconcile: upload a bank statement straight into the workbench — pick a CSV,
  OFX/QFX, XLSX or text-based PDF and it parses on the device.
- Each statement line is matched to a member or pledge automatically, with an
  honest unmatched list you can review before you post.
- The upload button opens the system file picker inside the app, and the top bar
  shows the file name and line count once a statement lands.
- Rotary app — "Powered by Bora" — as a product.
- Per-product sign-in pages and the Bora Pay app surface.

## [3.3.0] - 2026-12-01

### Added

- BoraLaw legal marketplace: find KSL-registered advocates by speciality,
  ranking and price, then book a consultation and pay by M-Pesa, Airtel, bank,
  card or crypto.
- Lawyers can join for KES 2,000 a month with a verified profile.
- BoraLaw is one tap from the wallet home and cached for offline reading.
- PostgreSQL ledger API, wired into the app.
- Walkthrough video.

### Changed

- Every BoraLaw receipt shows the 20% service fee and the advocate's share.

### Fixed

- Wallet transaction row layout.

## [3.2.0] - 2026-11-19

### Added

- Bora demo suite with QR scanning for the wallet, dues and paylinks.
- Installable app with a full-screen layout.
- Offline receipts for the last synced statement.
- Next due date on the dues reminder.

### Changed

- Card freeze now reaches all three rails immediately.
