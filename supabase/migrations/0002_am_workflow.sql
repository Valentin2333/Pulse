-- Pulse v2: team, stakeholders, renewals pipeline, tasks & reminders, imports, connectors.
-- Run after 0001_init.sql. `npm run seed` reloads all simulated data.

create type member_role as enum ('am', 'lead');
create type tier as enum ('strategic', 'core', 'scale');
create type contact_role as enum (
  'champion', 'decision_maker', 'exec_sponsor', 'technical', 'finance', 'operations'
);
create type sentiment as enum ('positive', 'neutral', 'negative');
create type renewal_stage as enum (
  'not_started', 'discovery', 'proposal', 'negotiation', 'verbal', 'closed_won', 'closed_lost'
);
create type forecast_category as enum ('commit', 'best_case', 'at_risk', 'omitted');
create type task_priority as enum ('low', 'med', 'high');
create type task_status as enum ('open', 'done');
create type task_source as enum ('manual', 'playbook', 'alert', 'import');
create type import_kind as enum ('daily_metrics', 'contacts', 'tasks');
create type import_status as enum ('completed', 'partial', 'failed');
create type connector_kind as enum ('crm', 'warehouse', 'support', 'billing', 'calendar', 'api');
create type connector_status as enum ('connected', 'syncing', 'error', 'disconnected');

alter type note_type add value if not exists 'meeting';
alter type note_type add value if not exists 'internal';

create table team_members (
  id uuid primary key,
  name text not null,
  email text not null unique,
  role member_role not null,
  region region not null,
  title text not null
);

-- Partners: owner + tier replace the free-text account manager.
delete from daily_metrics; delete from escalations; delete from notes;
delete from revenue_monthly; delete from partners;
alter table partners drop column account_manager;
alter table partners add column owner_id uuid not null references team_members (id);
alter table partners add column tier tier not null;
create index partners_owner_idx on partners (owner_id);

-- Notes become the activity log.
alter table notes drop constraint if exists notes_author_id_fkey;
alter table notes add column subject text check (subject is null or char_length(subject) <= 200);
alter table notes drop constraint if exists notes_body_check;
alter table notes add constraint notes_body_check check (char_length(body) between 1 and 5000);
-- author_id now references the acting team member (demo persona), not auth.users.
alter table notes add constraint notes_author_fk foreign key (author_id)
  references team_members (id) on delete set null;

create table contacts (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  title text not null,
  email text not null,
  role contact_role not null,
  sentiment sentiment not null default 'neutral',
  is_primary boolean not null default false,
  last_contacted_at timestamptz
);
create index contacts_partner_idx on contacts (partner_id);

alter table notes add column contact_id uuid references contacts (id) on delete set null;

create table renewals (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null unique references partners (id) on delete cascade,
  renewal_date date not null,
  current_acv_cents bigint not null check (current_acv_cents >= 0),
  proposed_acv_cents bigint check (proposed_acv_cents is null or proposed_acv_cents >= 0),
  stage renewal_stage not null default 'not_started',
  forecast forecast_category not null default 'best_case',
  next_step text check (next_step is null or char_length(next_step) <= 300),
  updated_at timestamptz not null default now()
);
create index renewals_date_idx on renewals (renewal_date);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid references partners (id) on delete cascade,
  owner_id uuid not null references team_members (id),
  title text not null check (char_length(title) between 1 and 200),
  description text check (description is null or char_length(description) <= 2000),
  due_date date not null,
  remind_at timestamptz,
  priority task_priority not null default 'med',
  status task_status not null default 'open',
  source task_source not null default 'manual',
  playbook_key text,
  snoozed_until date,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  check ((status = 'done') = (completed_at is not null))
);
create index tasks_owner_open_idx on tasks (owner_id, due_date) where status = 'open';
create index tasks_partner_idx on tasks (partner_id);
-- A playbook milestone is created at most once per partner.
create unique index tasks_playbook_uniq on tasks (partner_id, playbook_key)
  where playbook_key is not null;

create table import_jobs (
  id uuid primary key default gen_random_uuid(),
  kind import_kind not null,
  filename text not null,
  total_rows integer not null check (total_rows >= 0),
  accepted_rows integer not null check (accepted_rows >= 0),
  rejected_rows integer not null check (rejected_rows >= 0),
  status import_status not null,
  errors jsonb not null default '[]',
  created_by uuid references team_members (id) on delete set null,
  created_at timestamptz not null default now()
);

create table connectors (
  id uuid primary key,
  kind connector_kind not null,
  name text not null,
  description text not null default '',
  status connector_status not null,
  last_sync_at timestamptz,
  records_synced integer not null default 0,
  simulated boolean not null default true
);

-- Row level security. Reads are public (simulated demo data). Writes need a signed-in session
-- (anonymous sign-in is enough); server actions validate every input with zod first.
alter table team_members enable row level security;
alter table contacts enable row level security;
alter table renewals enable row level security;
alter table tasks enable row level security;
alter table import_jobs enable row level security;
alter table connectors enable row level security;

create policy "read team_members" on team_members for select to anon, authenticated using (true);
create policy "read contacts" on contacts for select to anon, authenticated using (true);
create policy "read renewals" on renewals for select to anon, authenticated using (true);
create policy "read tasks" on tasks for select to anon, authenticated using (true);
create policy "read import_jobs" on import_jobs for select to anon, authenticated using (true);
create policy "read connectors" on connectors for select to anon, authenticated using (true);

drop policy if exists "add own notes" on notes;
create policy "write notes" on notes for insert to authenticated with check (true);
create policy "write contacts" on contacts for all to authenticated using (true) with check (true);
create policy "write renewals" on renewals for update to authenticated using (true) with check (true);
create policy "write tasks" on tasks for all to authenticated using (true) with check (true);
create policy "write import_jobs" on import_jobs for insert to authenticated with check (true);
create policy "write connectors" on connectors for update to authenticated using (true) with check (true);
create policy "write daily_metrics" on daily_metrics for all to authenticated using (true) with check (true);
