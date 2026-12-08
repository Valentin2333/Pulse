# Pulse – Partner Health Dashboard

> **Demo – simulated data.** Every partner, number and note in this app is invented. No real company is represented.

Pulse is the internal tool an Account Manager at a stablecoin card-issuing platform would open every morning: which B2B partners (neobanks, fintechs, wallets, marketplaces) are healthy, which are slipping, what renews soon, and where the next expansion conversation is.

![Portfolio overview](docs/screenshots/portfolio-light.png)

| Partner detail | Dark mode | Mobile |
|---|---|---|
| ![Partner page](docs/screenshots/partner-light.png) | ![Portfolio in dark mode](docs/screenshots/portfolio-dark.png) | ![Mobile portfolio](docs/screenshots/mobile-portfolio.png) |

## What's inside

- **Portfolio overview** – KPI tiles (30-day card spend, active cards, NRR/GRR, partners at risk) and a sortable, filterable partner table with health badges. Filters live in the URL.
- **Partner page** – an explainable health score, 12 months of spend / active cards / decline rate / stablecoin funding by asset, active churn alerts, expansion suggestions, an escalation timeline and a notes log with "Add note".
- **Renewals pipeline** – contracts renewing in the next 0–30 / 31–60 / 61–90 / 91–120 days with risk level and ACV per bucket.
- **Alerts inbox** – every active churn signal across the portfolio, filterable by rule and severity.
- Responsive from 390 px phones to wide desktops (bottom tab bar → top bar → sidebar), light and dark mode, keyboard and screen-reader friendly.

## Run it locally

Requires Node 24.

```bash
npm install
npm run dev          # http://localhost:3000
```

With no environment variables the app runs in **fixture mode**: the deterministic seed (fixed random seed, anchored to **30 Nov 2026**) is generated in memory, so it works with zero setup. Notes you add are kept in memory until the server restarts.

### With Supabase (optional)

1. Create a Supabase project and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) in the SQL editor.
2. In **Authentication → Sign In / Providers**, enable **Anonymous sign-ins** (used by the "Continue as demo AM" button that's required to add notes).
3. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` (the service key is only used by the seed script and never reaches the browser).
4. `npm run seed` to load the simulated data, then `npm run dev`.

The app switches to Supabase automatically when the URL and anon key are set (`DATA_SOURCE=fixture` forces fixture mode).

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run check` | Type check + Biome lint + unit tests |
| `npm test` | vitest (analytics + seed) |
| `npm run e2e` | Playwright smoke tests, desktop and mobile |
| `npm run screenshots` | Regenerate the README screenshots |
| `npm run seed` | Write the simulated dataset to Supabase |

## Metric definitions

All windows end on the as-of date (30 Nov 2026). *Last 30 days* = 1–30 Nov; *previous 30 days* = 2–31 Oct.

### Health score (0–100)

The score is the sum of five components, so the breakdown on the partner page always adds up to the total.

| Component | Max | Full points | Zero points |
|---|---|---|---|
| 30-day spend trend (last 30 vs previous 30) | 30 | ≥ +10% | ≤ −30% |
| Active-card trend (average, last 30 vs previous 30) | 20 | ≥ +5% | ≤ −20% |
| Decline rate (transaction-weighted, last 30 days) | 20 | ≤ 2% | ≥ 8% |
| Open high-severity escalations | 15 | none | 2 or more (1 open = 7) |
| Days to renewal | 15 | ≥ 120 days | ≤ 30 days |

Values in between score linearly. **Green ≥ 70 · Amber 40–69 · Red < 40.** Churned partners are shown as "Churned" instead of scored.

### Net and gross revenue retention (trailing 12 months)

Compares each partner's revenue in the latest full month (Nov 2026) with the same month a year earlier (Nov 2025). The cohort is every partner with revenue in Nov 2025; partners who started later are shown as *new* and excluded.

- **Expansion** – revenue went up. **Contraction** – went down but not to zero. **Churn** – went to zero or the partner churned (the full starting revenue is lost).
- **NRR** = (start + expansion − contraction − churn) ÷ start
- **GRR** = (start − contraction − churn) ÷ start (never above 100%)

### Churn alerts

| Rule | Fires when | Severity |
|---|---|---|
| Spend drop | Last-30-day spend is ≥ 30% below the previous 30 days | High |
| Decline rate | 30-day transaction-weighted decline rate > 5% | Medium (High above 8%) |
| Renewal with escalations | Renewal within 60 days and at least one escalation open | High |
| No recent contact | No note (call, QBR, email, escalation) in the last 45 days | Low |

**Risk level** (renewals page): high if the partner is red or has a high-severity alert; medium if amber or has a medium alert; otherwise low.

### Expansion suggestions (rule-based, hidden while a partner is red)

| Suggestion | Fires when |
|---|---|
| New region | Spend up ≥ 15% and the partner issues in only one region (suggests the neighbouring market: EU↔UK, US↔LATAM, APAC→US) |
| Physical cards | Last-30-day spend in the portfolio's top quartile and physical cards not enabled |
| Plan upgrade | Starter plan above $1.5M / 30 days, or Growth above $8M / 30 days |
| EURC funding | EU/UK partner with > 95% of 90-day funding in a single non-EURC stablecoin |

## Tech

Next.js 16 (app router, Server Components, Server Actions) · React 19 · TypeScript (strict, no `any`) · Tailwind CSS 4 · Recharts · zod on every input · Supabase (Postgres + RLS + anonymous auth) · vitest · Playwright · Biome.

```
src/
  app/              routes, layouts, server actions
  components/       UI, charts, app shell
  lib/analytics/    pure, unit-tested metric functions
  lib/data/         repository interface + fixture and Supabase implementations
  lib/portfolio.ts  composes data + analytics for the pages
  seed/             deterministic data generator
supabase/migrations/
e2e/                Playwright smoke tests
```

## Why I built this

<!-- TODO(author): rewrite this in your own words. -->
Account management at an infrastructure company is mostly pattern recognition: a partner's spend softens, declines tick up, the last call was seven weeks ago, and the renewal is in forty days. Those signals usually live in five different tools. I built Pulse to show how I'd put them in one place, turn them into a score that's easy to explain to a partner or a manager, and use the same data to spot expansion, not just churn. Every rule is deliberately simple and written down above, because an AM needs to trust and explain the number, not just read it.
