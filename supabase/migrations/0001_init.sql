-- Pulse – Partner Health Dashboard: initial schema.
-- Money is stored as integer cents; rates as fractions (0.0450 = 4.5%).

create type partner_type as enum ('neobank', 'fintech', 'wallet', 'marketplace');
create type region as enum ('EU', 'UK', 'US', 'LATAM', 'APAC');
create type plan as enum ('starter', 'growth', 'enterprise');
create type partner_status as enum ('onboarding', 'live', 'paused', 'churned');
create type funding_asset as enum ('USDC', 'EURC', 'USDT');
create type severity as enum ('low', 'med', 'high');
create type team as enum ('Engineering', 'Compliance', 'Finance', 'Product');
create type note_type as enum ('call', 'QBR', 'email', 'escalation');

create table partners (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 120),
  type partner_type not null,
  region region not null,
  markets region[] not null check (cardinality(markets) >= 1),
  plan plan not null,
  contract_start date not null,
  renewal_date date not null,
  annual_contract_value_cents bigint not null check (annual_contract_value_cents >= 0),
  account_manager text not null,
  status partner_status not null,
  physical_cards_enabled boolean not null default false
);

create table daily_metrics (
  partner_id uuid not null references partners (id) on delete cascade,
  date date not null,
  card_spend_usd_cents bigint not null check (card_spend_usd_cents >= 0),
  active_cards integer not null check (active_cards >= 0),
  transactions integer not null check (transactions >= 0),
  decline_rate numeric(6, 4) not null check (decline_rate between 0 and 1),
  stablecoin_funding_usd_cents bigint not null check (stablecoin_funding_usd_cents >= 0),
  funding_asset funding_asset not null,
  physical_card_spend_share numeric(6, 4) not null default 0
    check (physical_card_spend_share between 0 and 1),
  primary key (partner_id, date)
);

create table escalations (
  id uuid primary key,
  partner_id uuid not null references partners (id) on delete cascade,
  opened_at timestamptz not null,
  resolved_at timestamptz,
  severity severity not null,
  team team not null,
  summary text not null check (char_length(summary) between 1 and 500),
  check (resolved_at is null or resolved_at >= opened_at)
);
create index escalations_open_idx on escalations (partner_id) where resolved_at is null;

create table notes (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners (id) on delete cascade,
  created_at timestamptz not null default now(),
  type note_type not null,
  body text not null check (char_length(body) between 1 and 2000),
  author_id uuid references auth.users (id) on delete set null
);
create index notes_partner_created_idx on notes (partner_id, created_at desc);

create table revenue_monthly (
  partner_id uuid not null references partners (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  revenue_usd_cents bigint not null check (revenue_usd_cents >= 0),
  primary key (partner_id, month)
);

-- Row level security: everything is readable (it's a public demo of simulated data);
-- only signed-in users (incl. anonymous sign-in) can add notes, as themselves.
alter table partners enable row level security;
alter table daily_metrics enable row level security;
alter table escalations enable row level security;
alter table notes enable row level security;
alter table revenue_monthly enable row level security;

create policy "read partners" on partners for select to anon, authenticated using (true);
create policy "read daily_metrics" on daily_metrics for select to anon, authenticated using (true);
create policy "read escalations" on escalations for select to anon, authenticated using (true);
create policy "read notes" on notes for select to anon, authenticated using (true);
create policy "read revenue_monthly" on revenue_monthly for select to anon, authenticated using (true);
create policy "add own notes" on notes for insert to authenticated
  with check (author_id = (select auth.uid()));
