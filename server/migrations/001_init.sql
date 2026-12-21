-- Bora core schema (PostgreSQL 13+; verified on PostgreSQL 16).
-- gen_random_uuid() is built into core from 13 onward, so no extension is
-- required - which matters on managed RDS instances where contrib is limited.
-- Money is stored as integer minor units. Ledger rows are append-only.

create table organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text        not null,
  slug        text        not null unique,
  currency    char(3)     not null default 'KES'
                          check (currency ~ '^[A-Z]{3}$'),
  created_at  timestamptz not null default now()
);

create table users (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references organizations (id) on delete cascade,
  email             text not null,
  full_name         text not null,
  phone             text,
  password_hash     text not null,
  role              text not null default 'owner'
                    check (role in ('owner', 'admin', 'finance', 'viewer')),
  email_verified_at timestamptz,
  last_login_at     timestamptz,
  created_at        timestamptz not null default now()
);
create unique index users_email_lower_idx on users (lower(email));

create table sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users (id) on delete cascade,
  token_hash   bytea not null unique,
  csrf_token   text not null,
  ip           inet,
  user_agent   text,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at   timestamptz not null,
  revoked_at   timestamptz
);
create index sessions_user_idx on sessions (user_id) where revoked_at is null;

create table customers (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references organizations (id) on delete cascade,
  name       text,
  phone      text,
  email      text,
  created_at timestamptz not null default now()
);
create unique index customers_org_phone_idx on customers (org_id, phone)
  where phone is not null;

create table paylinks (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations (id) on delete cascade,
  slug        text not null unique,
  title       text not null,
  amount_minor bigint check (amount_minor is null or amount_minor > 0),
  currency    char(3) not null default 'KES',
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table payment_intents (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references organizations (id) on delete cascade,
  customer_id     uuid references customers (id) on delete set null,
  paylink_id      uuid references paylinks (id) on delete set null,
  idempotency_key text not null,
  amount_minor    bigint not null check (amount_minor > 0),
  currency        char(3) not null,
  rail            text not null check (rail in ('mpesa', 'airtel', 'card', 'bank')),
  direction       text not null check (direction in ('in', 'out')),
  description     text,
  status          text not null default 'pending'
                  check (status in ('pending', 'succeeded', 'failed', 'expired')),
  metadata        jsonb not null default '{}'::jsonb,
  created_by      uuid references users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (org_id, idempotency_key)
);

create table payments (
  id              uuid primary key default gen_random_uuid(),
  intent_id       uuid not null references payment_intents (id) on delete cascade,
  org_id          uuid not null references organizations (id) on delete cascade,
  provider        text not null,
  provider_ref    text not null,
  provider_receipt text,
  status          text not null default 'pending'
                  check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  failure_code    text,
  failure_reason  text,
  amount_minor    bigint not null,
  currency        char(3) not null,
  payer_phone     text,
  settled_at      timestamptz,
  created_at      timestamptz not null default now(),
  unique (provider, provider_ref)
);
create index payments_org_created_idx on payments (org_id, created_at desc);

-- Append-only double-entry records. Positive = debit, negative = credit.
create table ledger_accounts (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references organizations (id) on delete cascade,
  code       text not null,
  name       text not null,
  kind       text not null
             check (kind in ('asset', 'liability', 'revenue', 'expense', 'equity')),
  created_at timestamptz not null default now(),
  unique (org_id, code)
);

create table ledger_entries (
  id             bigserial primary key,
  org_id         uuid not null references organizations (id) on delete cascade,
  transaction_id uuid not null,
  account_id     uuid not null references ledger_accounts (id),
  payment_id     uuid references payments (id) on delete restrict,
  amount_minor   bigint not null check (amount_minor <> 0),
  currency       char(3) not null,
  memo           text,
  created_at     timestamptz not null default now()
);
create index ledger_entries_tx_idx on ledger_entries (transaction_id);
create index ledger_entries_account_idx on ledger_entries (account_id);

create or replace function ledger_assert_balanced() returns trigger
language plpgsql as $$
declare
  total bigint;
begin
  select coalesce(sum(amount_minor), 0) into total
    from ledger_entries where transaction_id = new.transaction_id;
  if total <> 0 then
    raise exception 'unbalanced ledger transaction %: sum=%', new.transaction_id, total
      using errcode = 'check_violation';
  end if;
  return null;
end $$;

create constraint trigger ledger_balanced
  after insert on ledger_entries
  deferrable initially deferred
  for each row execute function ledger_assert_balanced();

create table webhook_events (
  id           uuid primary key default gen_random_uuid(),
  provider     text not null,
  event_id     text,
  payload      jsonb not null,
  signature_ok boolean not null,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  error        text,
  unique (provider, event_id)
);

create table audit_log (
  id            bigserial primary key,
  org_id        uuid references organizations (id) on delete cascade,
  actor_user_id uuid references users (id) on delete set null,
  action        text not null,
  entity        text,
  entity_id     text,
  ip            inet,
  detail        jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);
create index audit_log_org_idx on audit_log (org_id, created_at desc);
