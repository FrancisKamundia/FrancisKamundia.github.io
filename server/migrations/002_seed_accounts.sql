-- Chart of accounts created for every organization by seed_accounts().
-- Called on signup; safe to call again.

create or replace function seed_accounts(p_org uuid) returns void
language sql as $$
  insert into ledger_accounts (org_id, code, name, kind) values
    (p_org, 'cash',       'Provider wallet',  'asset'),
    (p_org, 'receivable', 'Receivables',      'asset'),
    (p_org, 'revenue',    'Collections',      'revenue'),
    (p_org, 'payouts',    'Payouts and bills','expense'),
    (p_org, 'fees',       'Provider fees',    'expense')
  on conflict (org_id, code) do nothing;
$$;
