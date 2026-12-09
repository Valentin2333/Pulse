# Pulse – PLAN (v2: the Account Manager's operating system)

> Portfolio demo. All data is simulated. No real company names, logos or branding, including in the connector catalogue (generic categories only).

Status: **v2 complete – 2026-12-09.** Local commits; not yet pushed or deployed.

## 1. The problem v2 solves

Senior AMs at a global card-issuing platform don't lack data. They lack a **system**. Their day is spread across a CRM, a BI tool, a support desk, a calendar, an inbox and a spreadsheet of renewals. The recurring pain points:

| Pain | What Pulse v2 does |
|---|---|
| "What should I do first today?" | **My Day**: one ranked queue of overdue tasks, due reminders, new alerts on my accounts, renewal milestones and upcoming QBRs, each with a reason |
| Renewals slip because prep starts too late | **Renewal playbook**: T-120 / 90 / 60 / 30 / 14 milestones auto-create tasks; pipeline board by stage; forecast (commit / best case / at risk) |
| Follow-ups live in people's heads | **Tasks & reminders** on any account, with snooze, priorities and a calendar (.ics) export |
| Writing the same emails again and again | **Email composer** with templates (renewal kickoff, QBR invite, risk check-in, escalation update, expansion intro) filled from live account data; open in mail client and log to the timeline |
| Single-threaded relationships | **Stakeholder map** per account with roles, sentiment and coverage gaps (no exec sponsor, champion not reached in 60 days) |
| QBR prep takes half a day | **Account brief**: a printable one-pager generated from the account's data |
| Data is stale or stuck in other tools | **Data hub**: CSV import wizard with row-level validation, an authenticated ingestion API, a connector catalogue with sync status, import history |
| Managers can't see load or risk across the team | **Team view**: book of business, at-risk ARR, overdue work and renewals per AM |
| Context switching | **Command palette** (⌘K / Ctrl+K), persona switcher, notification bell |

## 2. Decisions

1. **Demo clock.** "Today" is `AS_OF = 2026-11-30` everywhere. User-created records are stamped with `nowIso()` = AS_OF's date plus the current time of day, so they appear "today" and stay consistent with the simulated data (fixes the v1 note-after-as-of quirk).
2. **Personas instead of passwords.** A `pulse_persona` cookie selects the current team member (5 AMs + 1 team lead). Default: Maya Lindqvist (AM). Supabase mode still requires a session (anonymous sign-in) for writes.
3. **Scale.** 60 partners across 5 regions, 5 AMs, 3 tiers (strategic / core / scale). The 12 v1 story partners are kept unchanged so their stories and tests still hold.
4. **Persistence.** Fixture mode (default) keeps writes in memory per server instance and says so in the UI. Supabase mode persists everything (migration `0002`).
5. **Connectors are honest.** Working today: CSV import, ingestion REST API (`INGEST_API_KEY`), calendar feed (.ics), mail-client hand-off (mailto). CRM / warehouse / support / billing connectors are simulated (sync status, record counts) and labelled as such.
6. **Unified design system.** One token set (colour, type, radius, spacing, elevation, motion) in `globals.css`; accessible primitives in `src/components/ui` built on Radix; a living style guide at `/design-system`. Pages compose primitives only, no one-off styling.
7. **Business logic stays pure.** Playbook, prioritisation, forecast, templates, CSV validation, ICS, briefs, stakeholder gaps and workload are pure TypeScript with unit tests (`src/lib/domain`). Server actions are thin: zod → repository → revalidate.

## 3. Information architecture

| Route | Purpose |
|---|---|
| `/` **My Day** | Ranked work queue, today's agenda, quick-add task, my book at a glance |
| `/partners` | Portfolio (my book / all), KPIs, filterable table |
| `/partners/[id]` | Account 360 with tabs: Overview · Activity · Stakeholders · Renewal · Tasks; actions: log activity, compose email, add task/reminder, account brief |
| `/partners/[id]/brief` | Printable account / QBR brief |
| `/tasks` | All tasks: mine / team, overdue / today / upcoming / done; snooze, complete, .ics export |
| `/renewals` | Pipeline board by stage, timeline buckets, forecast, playbook progress |
| `/alerts` | Alerts inbox with "create task" and acknowledge |
| `/team` | Team-lead view: workload, book, at-risk ARR per AM |
| `/data` | Data hub: CSV import wizard, connectors, ingestion API docs, import history |
| `/templates` | Email template library with live preview |
| `/design-system` | Living style guide |
| `/api/v1/ingest/daily-metrics` | POST, bearer `INGEST_API_KEY`, zod-validated upsert |
| `/api/v1/partners` | GET, bearer key, partner list with health |
| `/api/calendar/[memberId].ics` | Calendar feed of a member's open tasks and renewal milestones |
| `/api/cron/renewal-playbook` | Vercel Cron: creates due playbook tasks (`CRON_SECRET`) |

## 4. Data model additions (`supabase/migrations/0002_am_workflow.sql`)

- `team_members` (id, name, email, role am|lead, region, title)
- `partners` + `owner_id → team_members`, `tier` (strategic|core|scale); `account_manager` text dropped
- `contacts` (partner, name, title, email, role champion|decision_maker|exec_sponsor|technical|finance|operations, sentiment positive|neutral|negative, is_primary, last_contacted_at)
- `renewals` (partner, renewal_date, current_acv, proposed_acv, stage not_started|discovery|proposal|negotiation|verbal|closed_won|closed_lost, forecast commit|best_case|at_risk|omitted, next_step, updated_at)
- `tasks` (partner?, owner, title, description, due_date, remind_at, priority low|med|high, status open|done, source manual|playbook|alert|import, playbook_key, snoozed_until, created_at, completed_at)
- `notes` → activity log: + `meeting`, `internal` types, `subject`, `contact_id`
- `import_jobs` (kind, filename, row counts, status, errors json, created_by, created_at)
- `connectors` (kind, name, status, last_sync_at, records_synced, simulated)

## 5. Team and ownership

| Phase | Agent | Owns |
|---|---|---|
| 0 | Lead | PLAN, `src/lib/{schemas,types,clock,session,as-of}.ts`, `src/lib/data/repository.ts`, `src/lib/actions/**`, migration 0002, domain stubs |
| 1 | Backend & data | `src/seed/**`, `src/lib/data/{fixture,supabase}.ts`, `scripts/**`, `src/app/api/**` |
| 1 | Domain logic | `src/lib/domain/**`, `src/lib/analytics/**` |
| 1 | Design system | `src/app/globals.css`, `src/components/ui/**`, `src/components/shell/**`, `src/app/design-system/**`, `src/app/layout.tsx` |
| 2 | My Day & tasks | `src/app/(today)/**`, `src/app/tasks/**`, `src/components/today/**`, `src/components/tasks/**` |
| 2 | Account 360 | `src/app/partners/[id]/**`, `src/components/partner/**` |
| 2 | Portfolio & pipeline | `src/app/partners/page.tsx` + siblings, `src/app/renewals/**`, `src/app/alerts/**`, `src/app/team/**`, `src/components/{portfolio,renewals,alerts,team}/**` |
| 2 | Data hub & templates | `src/app/data/**`, `src/app/templates/**`, `src/components/{data,templates}/**` |
| 3 | QA | `e2e/**`, `docs/screenshots/**` |
| 3 | Lead | README, review, merge |

## 6. Quality gates

`npm run check` (tsc strict + Biome + vitest) · `npm run e2e` (desktop + mobile, axe accessibility scan per page) · `npm run build` · visual review at 1440 / 834 / 390 px in light and dark.

## Progress

| Step | Status |
|---|---|
| v1 dashboard | ✅ shipped |
| Phase 0 foundations | ✅ committed (schemas, repository v2, actions, migration 0002, domain contracts) |
| Phase 1 data/backend, domain logic, design system | ✅ committed (266 tests) |
| Phase 2 features | ✅ My Day & tasks, Account 360, portfolio & pipeline, data hub & templates |
| Phase 3 QA, README | ✅ 152 e2e (desktop + mobile, axe: 0 serious/critical, no allowlist), 334 unit tests, README v2 |
