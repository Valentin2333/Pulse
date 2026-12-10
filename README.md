# Pulse – the Account Manager's operating system

> **Demo – simulated data.** Every partner, person, number and note in this app is invented. No real company, product or vendor is represented.

Pulse is the tool an Account Manager at a stablecoin card-issuing platform opens every morning. It turns a book of B2B partners into one ranked list of what to do next: health, renewals, follow-ups, stakeholders and emails, with every number explained.

**▶ Live demo: [pulse-partner-health-dashboard.vercel.app](https://pulse-partner-health-dashboard.vercel.app/)**

![My Day](docs/screenshots/my-day-light.png)

| Account 360 | Renewal pipeline | Mobile |
|---|---|---|
| ![Account overview](docs/screenshots/account-overview-light.png) | ![Renewals board](docs/screenshots/renewals-board-light.png) | ![My Day on a phone](docs/screenshots/mobile-my-day.png) |

## Features

- **My Day** (`/`): a ranked queue of overdue tasks, reminders, alerts and renewal milestones, each with the reason it's there.
- **Account 360** (`/partners/[id]`): an explainable health score, 12-month trends, activity timeline, stakeholder map with coverage gaps, renewal stage and tasks. Prints as a one-page QBR brief.
- **Renewals** (`/renewals`): a pipeline board and a 120-day forecast. A daily **renewal playbook** creates tasks at T-120 / 90 / 60 / 30 / 14 days.
- **Tasks, alerts and team view:** follow-ups with snooze and a calendar feed (`.ics`), churn alerts by severity, and workload and risk per AM.
- **Data hub and templates:** a CSV import wizard with row-level validation, an ingestion API, and email templates filled from account data.
- Command palette (`Ctrl/⌘ K`), 6 personas, light and dark mode, and phone to desktop layouts.

### Health score (0–100)

The sum of five parts, so the breakdown always adds up: 30-day spend trend (30), active-card trend (20), decline rate (20), open high-severity escalations (15) and days to renewal (15). **Healthy ≥ 70 · Watch 40–69 · At risk < 40.** "Today" is fixed at 30 Nov 2026, so the demo looks the same on every visit.

## How it works

- **Next.js 16** app router with Server Components, **React 19**, strict **TypeScript**, **Tailwind 4** and Radix UI.
- **zod** validates every boundary: env, params, forms, server actions, CSV rows and API bodies.
- **Business logic is pure and tested.** `src/lib/analytics` and `src/lib/domain` have no side effects and take "today" as an argument.
- **Two data sources, one interface.** With no environment variables the app runs on an in-memory seed (60 partners, 6 team members, 12 months). With Supabase configured, data persists in Postgres with row-level security.
- **Hosting:** Vercel, with a daily Vercel Cron for the renewal playbook. A Dockerfile and `k8s/` manifests also run it on a local Kubernetes cluster.

```
src/app/            routes and API handlers
src/components/     ui/ design system, plus one folder per feature
src/lib/            analytics, domain logic, server actions, data repositories
src/seed/           deterministic data generator
supabase/           SQL migrations
k8s/                local Kubernetes manifests
e2e/                Playwright tests
```

Try the API on the live demo:

```bash
curl -H "Authorization: Bearer pulse_demo_key" \
  https://pulse-partner-health-dashboard.vercel.app/api/v1/partners
```

## Run it locally

Requires Node 24.

```bash
npm install
npm run dev          # http://localhost:3000
```

No environment variables are needed: the app runs on the in-memory seed, and changes last until the server restarts.

To persist data in Supabase:
1. Run the two files in `supabase/migrations/` in the SQL editor.
2. Enable anonymous sign-ins.
3. Set these in `.env.local`, then run `npm run seed`.

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Switch to Supabase mode |
| `SUPABASE_SERVICE_ROLE_KEY` | Seeding, and API/cron writes in Supabase mode |
| `INGEST_API_KEY` | Bearer key for `/api/v1/*` (demo key `pulse_demo_key` if unset, fixture mode only) |
| `CRON_SECRET` | Bearer secret for `/api/cron/*` |

## Run on Kubernetes (local)

The live demo stays on Vercel. This runs the same app on a local [kind](https://kind.sigs.k8s.io/) cluster. It requires Docker, kubectl and kind.

```bash
kind create cluster --config k8s/kind-config.yaml
docker build -t pulse:local .
kind load docker-image pulse:local --name pulse
kubectl apply -f k8s/namespace.yaml
kubectl -n pulse create secret generic pulse-secrets --from-literal=CRON_SECRET="$(openssl rand -hex 32)"
kubectl apply -k k8s/
kubectl -n pulse rollout status deploy/pulse
```

Open http://localhost:8080. Tear down with `kind delete cluster --name pulse`.

| Vercel | Kubernetes |
|---|---|
| Deployment | `Deployment` + `Service` |
| Vercel Cron | `CronJob` (run it now: `kubectl -n pulse create job --from=cronjob/renewal-playbook manual-1`) |
| Environment variables | `ConfigMap` + `Secret` |

- **One replica:** demo data lives in the pod's memory, so scale out only in Supabase mode.
- **PowerShell:** create the secret value with `[guid]::NewGuid().ToString("N")` instead of `openssl`.
- **`kind create cluster` fails at "Starting control-plane":** Docker is on cgroup v1. Quit Docker Desktop, run `wsl --update` and `wsl --shutdown`, then start Docker Desktop again.

## Quality

```bash
npm run check        # type check, Biome and unit tests
npm run e2e          # Playwright on desktop and mobile, with axe accessibility scans
```

The unit tests cover every analytics and domain rule. The e2e tests cover the main flows on every page.
