# Pulse – the Account Manager's operating system

> **Demo – simulated data.** Every partner, person, number and note in this app is invented. No real company, product or vendor is represented.

Pulse is the internal tool an Account Manager at a global stablecoin card-issuing platform opens every morning. It turns a book of B2B partners (neobanks, fintechs, wallets, marketplaces) into one ranked list of what to do next. It covers health, renewals, follow-ups, stakeholders and emails, with every number explained.

**▶ Live demo: [pulse-partner-health-dashboard.vercel.app](https://pulse-partner-health-dashboard.vercel.app/)**

![My Day](docs/screenshots/my-day-light.png)

| Account 360 | Renewal pipeline | Mobile |
|---|---|---|
| ![Account overview](docs/screenshots/account-overview-light.png) | ![Renewals board](docs/screenshots/renewals-board-light.png) | ![My Day on a phone](docs/screenshots/mobile-my-day.png) |

---

## Contents

- [The problem](#the-problem)
- [A day with Pulse](#a-day-with-pulse)
- [Features](#features)
- [Automation and integrations](#automation-and-integrations)
- [Design system](#design-system)
- [Metric definitions](#metric-definitions)
- [Architecture](#architecture)
- [Run it locally](#run-it-locally)
- [Run on Kubernetes (local)](#run-on-kubernetes-local)
- [Quality](#quality)
- [What's new in v2](#whats-new-in-v2)
- [Why I built this](#why-i-built-this)

## The problem

Senior AMs don't lack data. They lack a system. A typical day is spread across a CRM, a BI tool, a support desk, a calendar, an inbox and a spreadsheet of renewals. The same problems keep coming up:

| Pain | What Pulse does |
|---|---|
| "What should I do first today?" | **My Day** ranks overdue tasks, due reminders, new alerts and renewal milestones, and says *why* each item is there |
| Renewals slip because prep starts too late | A **renewal playbook** creates tasks at T-120 / 90 / 60 / 30 / 14 days; a pipeline board and forecast show where every contract stands |
| Follow-ups live in people's heads | **Tasks and reminders** on any account, with snooze, bulk actions and a live calendar feed |
| Writing the same emails again and again | An **email composer** with templates filled from live account data, opened in your own mail app and logged to the timeline |
| Single-threaded relationships | A **stakeholder map** flags gaps: no exec sponsor, cold champion, negative sentiment |
| QBR prep takes half a day | A one-click, printable **account brief** |
| Data is stale or stuck in other tools | A **data hub** with CSV import, an ingestion API and connector status |
| Managers can't see load or risk across the team | A **team view** of book, at-risk ACV and overdue work per AM |

## A day with Pulse

1. **09:00 · My Day.** Maya opens Pulse and sees 6 overdue items, 3 due today and 2 renewals within 30 days. The top item reads "Send renewal proposal · Harbourline Money · T-60 milestone overdue by 20 days · Core · $96K ACV". She creates the task in one click.
2. **09:10 · Account 360.** On Harbourline the health score is **30 / 100**, and the breakdown shows why: spend −46%, active cards −17%, one open high-severity escalation, renewal in 40 days. The stakeholder tab says the champion is negative and the CFO hasn't been reached in 70 days.
3. **09:20 · Email.** *Compose email* suggests the "Performance check-in" template, already filled with Harbourline's real numbers. She edits a line, opens it in her mail app, and Pulse logs it on the timeline.
4. **11:00 · Renewals.** On the forecast call she moves Coralis Market from *Proposal* to *Negotiation*, keeps it *Best case*, and the 120-day forecast updates instantly.
5. **15:00 · QBR prep.** Before the Harbourline call, the account brief prints to one A4 page: KPIs, highlights, risks and a suggested agenda.
6. **17:00 · Wrap-up.** Anything left gets snoozed or rescheduled. Reminders are already in her calendar through the feed.

Switch persona (bottom of the sidebar) to **Sofia Brandt, Head of Account Management**, to see the team view.

## Features

### Work
- **My Day** (`/`): a ranked priority queue grouped into *Needs action now / Today / Coming up*, each item with its reason. Done (with Undo), snooze, create task and open account inline. Beside it: this week's agenda, book KPIs, quick add, and a calendar subscription.
- **Tasks** (`/tasks`): Overdue / Today / Upcoming / Snoozed / Done; Mine or Team; filters for priority, source (manual, playbook, alert, import), owner and search; bulk complete / snooze / reprioritise; an edit panel with validation; `.ics` export.
- **Alerts** (`/alerts`): every churn signal on your book or the whole portfolio, grouped by severity, with *Create task* and *Draft email*.

### Accounts
- **Partners** (`/partners`): *My book* or *All accounts*; quick views (Needs attention, Renewing ≤ 90 days, Expansion signals, Single-threaded); filters and sorting kept in the URL; CSV export of the current view.
- **Account 360** (`/partners/[id]`), with five tabs:
  - **Overview:** explainable health score, alerts, expansion ideas, KPIs, and 12-month charts for spend, active cards, decline rate and funding by stablecoin (with a table view).
  - **Activity:** one timeline of calls, meetings, QBRs, emails, internal notes, escalations and completed tasks, with an inline composer.
  - **Stakeholders:** contacts by role, sentiment, last contact, coverage gaps with one-click fixes.
  - **Renewal:** stage stepper, forecast, proposed ACV and uplift, next step, playbook checklist, risk factors.
  - **Tasks:** the account's open and completed tasks.
- **Account brief** (`/partners/[id]/brief`): a printable QBR one-pager.
- **Renewals** (`/renewals`): 120-day forecast (commit / best case / at risk / expected ACV) shown as a board by stage, a timeline by days left, and a table.
- **Team** (`/team`): workload per AM (accounts, book and at-risk ACV, red accounts, open and overdue tasks, renewals in 90 days), a book vs risk chart, and the top 10 at-risk renewals.

### Workspace
- **Data hub** (`/data`): a 4-step CSV import wizard with row-level validation and an error report; connectors; API docs with copyable `curl` examples; import history.
- **Templates** (`/templates`): 7 email templates with a live preview against any account and a merge-field reference.
- **Design system** (`/design-system`): the living style guide.

### Everywhere
- **Command palette** (`Ctrl/⌘ K`): jump to any partner or page, create a task, log activity, compose an email, switch persona or theme.
- **Notification bell** for due reminders and overdue tasks; **New task** from anywhere (press `C`).
- **Personas**: 5 AMs and 1 team lead; every page adapts to who you are.
- Responsive from 390 px phones (bottom tab bar) to tablets (icon rail) to desktops (collapsible sidebar). Light and dark mode. Keyboard-first.

## Automation and integrations

| | Status | How |
|---|---|---|
| Renewal playbook | **Live** | Daily Vercel Cron → `GET /api/cron/renewal-playbook` creates missing milestone tasks (T-120 kickoff, T-90 QBR, T-60 proposal, T-30 terms, T-14 leadership escalation). Also one click from My Day or the Renewal tab |
| Calendar reminders | **Live** | Subscribe to `/api/calendar/<member-id>.ics` in Google Calendar, Outlook or Apple Calendar: open tasks with reminder alarms plus renewal dates |
| Email | **Live** | Templates are filled from account data, then handed to your own mail client (`mailto:`) or copied, and logged on the timeline. Pulse never sends mail itself |
| CSV import | **Live** | Daily metrics, contacts and tasks; validated row by row before anything is written |
| Ingestion API | **Live** | `POST /api/v1/ingest/daily-metrics` and `GET /api/v1/partners`, Bearer auth |
| CRM, data warehouse, support desk, billing, calendar connectors | *Simulated* | Status, last sync and record counts with Sync / Connect / Disconnect. Real connectors would need vendor accounts and OAuth, which a public demo can't hold |

Try the API on the live demo (fixture mode accepts the documented demo key):

```bash
curl -H "Authorization: Bearer pulse_demo_key" \
  https://pulse-partner-health-dashboard.vercel.app/api/v1/partners
```

## Design system

One token set and one component library, documented at [`/design-system`](https://pulse-partner-health-dashboard.vercel.app/design-system).

- **Tokens** (`src/app/globals.css`, Tailwind 4 `@theme`):
  - surfaces (canvas → overlay), borders and text
  - one accent colour
  - five status tones with soft / line / fg variants, all AA-contrast in light and dark
  - an 8-colour chart palette checked for colour-blind safety
  - type scale (Geist and Geist Mono), radius, elevation and motion (respects `prefers-reduced-motion`)
- **Primitives** (`src/components/ui`): built on Radix for accessibility. Button, Field, Input, Select, Combobox, Checkbox, Switch, SegmentedControl, Badge family, Avatar, Card, StatTile, Table with a phone card fallback, Tabs, Dialog, Sheet, DropdownMenu, Popover, Tooltip, Toast, Timeline, Callout, EmptyState, Skeleton, PageHeader and more.
- **Rules:** pages compose primitives and use tokens only, with no one-off colours. Status is never conveyed by colour alone. Touch targets are at least 40 px. Every interactive element is keyboard-operable with a visible focus ring.

## Metric definitions

"Today" is fixed at **30 Nov 2026** so the demo is identical on every visit. *Last 30 days* = 1–30 Nov; *previous 30 days* = 2–31 Oct.

### Health score (0–100)
The score is the sum of five components, so the breakdown always adds up to the total.

| Component | Max | Full points | Zero points |
|---|---|---|---|
| 30-day spend trend | 30 | ≥ +10% | ≤ −30% |
| Active-card trend (average) | 20 | ≥ +5% | ≤ −20% |
| Decline rate (transaction-weighted, 30 days) | 20 | ≤ 2% | ≥ 8% |
| Open high-severity escalations | 15 | none | 2 or more (1 open = 7) |
| Days to renewal | 15 | ≥ 120 | ≤ 30 |

Values in between score linearly. **Healthy ≥ 70 · Watch 40–69 · At risk < 40.** Churned partners are shown as "Churned" instead of scored.

### Retention (trailing 12 months)
Each partner's revenue in Nov 2026 is compared with Nov 2025. The cohort is every partner with revenue in Nov 2025.
- **NRR** = (start + expansion − contraction − churn) ÷ start
- **GRR** = (start − contraction − churn) ÷ start

### Churn alerts
| Rule | Fires when | Severity |
|---|---|---|
| Spend drop | Last-30-day spend ≥ 30% below the previous 30 days | High |
| Decline rate | 30-day decline rate > 5% | Medium (High above 8%) |
| Renewal with escalations | Renewal within 60 days and an escalation open | High |
| No recent contact | No logged activity in 45 days | Low |

**Risk:** high if the account is red or has a high-severity alert; medium if amber or has a medium alert; otherwise low.

### Expansion signals (hidden while an account is red)
New region (spend up ≥ 15% in a single market) · Physical cards (top-quartile spend without them) · Plan upgrade (Starter above $1.5M / 30 days, Growth above $8M) · EURC funding (EU/UK partner with > 95% of funding in one non-EURC stablecoin).

### My Day ranking
Score = urgency (overdue days, due today, reminder, alert, upcoming milestone) + severity or priority + tier (strategic > core > scale) + ACV (log-scaled) + health. Ties are broken by due date.

### Stakeholder gaps
No exec sponsor · no champion · single-threaded (≤ 1 contact reached in 90 days) · champion not reached in 60 days · negative sentiment. Severity rises with account tier.

### Renewal forecast (next 120 days)
Expected ACV counts commit and closed-won deals at 100%, best case at 50%, and at-risk or omitted deals at 0%.

## Architecture

```
src/
  app/                  routes (Server Components), route handlers under app/api
  components/ui/        design system primitives
  components/shell/     sidebar, top bar, tab bar, command palette, bell, persona switcher
  components/<feature>/ today, tasks, partner, portfolio, renewals, alerts, team, data, templates
  lib/analytics/        health, retention, alerts, expansion, risk (pure, unit-tested)
  lib/domain/           playbook, My Day queue, forecast, templates, CSV, ICS, brief, stakeholders, workload (pure, unit-tested)
  lib/actions/          server actions: zod → repository → revalidate
  lib/data/             repository interface + fixture (in-memory) and Supabase implementations
  lib/portfolio.ts      composes data and analytics for the pages
  seed/                 deterministic data generator (60 partners, 6 team members, 12 months)
supabase/migrations/    0001 core schema, 0002 AM workflow
e2e/                    Playwright tests (desktop + mobile, axe accessibility)
k8s/                    local Kubernetes manifests: Deployment, Service, CronJob, kustomization, kind config
Dockerfile              standalone Next.js image, runs as non-root
```

- **Next.js 16** app router with Server Components; client components only where there's interaction. **React 19** `useOptimistic` and `useTransition` make actions feel instant.
- **zod on every boundary:** env, route and search params, forms, server actions, CSV rows, API bodies, database rows.
- **Pure business logic.** Everything in `lib/analytics` and `lib/domain` is side-effect free and takes "today" as an argument, so it's deterministic and fully unit-tested.
- **Two data sources, one interface.** With no environment variables the app runs on the in-memory seed ("fixture mode"). With Supabase configured, everything persists in Postgres with row-level security.
- **Demo clock and personas.** `AS_OF` replaces the system clock; a cookie selects the acting team member. There are no passwords in the demo.

**Stack:** Next.js 16 · React 19 · TypeScript (strict, no `any`) · Tailwind CSS 4 · Radix UI · cmdk · sonner · Recharts · zod · Supabase (Postgres, RLS, anonymous auth) · vitest · Playwright + axe · Biome · Vercel · Docker · Kubernetes (local).

## Run it locally

Requires Node 24.

```bash
npm install
npm run dev          # http://localhost:3000
```

With no environment variables the app runs in **fixture mode**: the deterministic seed is generated in memory. Anything you change (tasks, notes, imports) lasts until the server restarts.

### Environment variables (all optional)

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Switch to Supabase (persistent) mode |
| `SUPABASE_SERVICE_ROLE_KEY` | `npm run seed`, and API/cron writes in Supabase mode (server only) |
| `DATA_SOURCE` | `fixture` forces fixture mode even when Supabase is configured |
| `INGEST_API_KEY` | Bearer key for `/api/v1/*`. Unset in fixture mode → demo key `pulse_demo_key`; required in Supabase mode |
| `CRON_SECRET` | Bearer secret Vercel Cron sends to `/api/cron/*`. Unset → open in fixture mode only |

### With Supabase

1. Create a Supabase project. In the SQL editor run [`0001_init.sql`](supabase/migrations/0001_init.sql), then [`0002_am_workflow.sql`](supabase/migrations/0002_am_workflow.sql).
2. Under **Authentication → Sign In / Providers**, enable **Anonymous sign-ins**. Pulse signs a visitor in anonymously on their first change.
3. Put the variables above in `.env.local`, run `npm run seed`, then `npm run dev`.
4. On Vercel, add the same variables under **Settings → Environment Variables** and redeploy.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run check` | Type check + Biome + unit tests |
| `npm test` | vitest |
| `npm run e2e` | Playwright on desktop and mobile, including axe accessibility scans |
| `npm run screenshots` | Regenerate the README screenshots |
| `npm run seed` | Write the simulated dataset to Supabase |

## Run on Kubernetes (local)

The live demo stays on Vercel. This is a local cluster setup (kind or minikube) with the manifests in [`k8s/`](k8s).

Requires Docker, kubectl, and kind or minikube.

```bash
kind create cluster --config k8s/kind-config.yaml      # cluster "pulse", NodePort 30080 → localhost:8080
docker build -t pulse:local .
kind load docker-image pulse:local --name pulse
kubectl apply -f k8s/namespace.yaml
kubectl -n pulse create secret generic pulse-secrets \
  --from-literal=CRON_SECRET="$(openssl rand -hex 32)"
kubectl apply -k k8s/
kubectl -n pulse rollout status deploy/pulse
```

Open http://localhost:8080.

If `kind create cluster` fails at "Starting control-plane" with a *cgroup v1 is deprecated* warning, Docker is on cgroup v1, which Kubernetes 1.35+ refuses. On Windows, quit Docker Desktop, run `wsl --update` and `wsl --shutdown`, then start Docker Desktop again (`docker info --format "{{.CgroupVersion}}"` should print `2`). Or add `--image kindest/node:v1.34.0` to the create command.

In PowerShell, generate the secret first, e.g. `$s = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")`, then pass `--from-literal=CRON_SECRET=$s`. Add `--from-literal=INGEST_API_KEY=...` to require your own API key; without it, fixture mode accepts `pulse_demo_key`. [`k8s/secret.example.yaml`](k8s/secret.example.yaml) shows the shape; real values are never committed.

Run the renewal-playbook cron by hand:

```bash
kubectl -n pulse create job --from=cronjob/renewal-playbook manual-1
kubectl -n pulse logs job/manual-1          # {"asOf":"2026-11-30","created":…}
```

**minikube:** `minikube start`, then `minikube image load pulse:local` instead of `kind load`, the same `kubectl` steps, and `minikube service -n pulse pulse` to open it.

| Vercel | Kubernetes |
|---|---|
| Deployment | `Deployment` + `Service` (NodePort) |
| Vercel Cron (`vercel.json`) | `CronJob` `renewal-playbook`, `0 6 * * *` UTC, curl with `Bearer $CRON_SECRET` |
| Environment variables | `ConfigMap` `pulse-config` + `Secret` `pulse-secrets` |
| Health | startup, readiness and liveness probes on `/api/health` |

- **One replica.** In fixture mode the data lives in the pod's memory, so the Deployment stays at `replicas: 1`; a restart resets the demo. Scale out only in Supabase mode.
- **Supabase mode.** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are inlined at build time, so pass them as `docker build --build-arg` values, set `DATA_SOURCE: supabase` in [`k8s/configmap.yaml`](k8s/configmap.yaml), and add `SUPABASE_SERVICE_ROLE_KEY` and `INGEST_API_KEY` to the Secret.
- **Ingress (optional).** [`k8s/ingress.yaml`](k8s/ingress.yaml) serves `pulse.localhost` through ingress-nginx; it needs an ingress controller installed first.

Tear down with `kind delete cluster --name pulse` (or `minikube delete`).

## Quality

- **Unit tests** (vitest) cover every analytics and domain rule (thresholds, boundaries, ordering, CSV quoting, ICS folding, merge fields), plus seed determinism and the repository write paths.
- **End-to-end tests** (Playwright) cover every page on desktop and a Pixel 7: the main flows (tasks, activity, email, renewals, imports, API), an axe WCAG 2.1 AA scan per page, and no horizontal overflow on phones.
- **Strict TypeScript** with `noUncheckedIndexedAccess`; Biome lint and format; real HTTP 404s for unknown accounts.

## What's new in v2

v1 was a health dashboard: portfolio, partner page, renewals buckets and an alerts list. v2 turns it into a workflow tool:

- **New:** My Day, Tasks and reminders, renewal pipeline and forecast, renewal playbook automation, email composer and template library, stakeholder map, account brief, team view, data hub (CSV import, ingestion API, connectors, history), calendar feed, command palette, notification bell, personas, design system and style guide.
- **Data:** 12 → 60 partners across 3 tiers and 5 regions; 6 team members; contacts, renewals, tasks, import jobs and connectors; migration `0002_am_workflow.sql`.
- **Changed:** the portfolio moved from `/` to `/partners`; the partner page became a tabbed Account 360; the visual design was rebuilt on the new token set.

## Why I built this

Partners rarely churn overnight. Spend dips, declines creep up, the last call was weeks ago, and the renewal is close. Each signal is easy to miss on its own, but together they're a conversation that should already have happened.

Pulse is my attempt to catch that moment: who needs attention this week, what to bring to a renewal, and where a partner is ready to grow. Every rule is simple and written down. A score only helps if you can explain it, to the partner and to your own team.
