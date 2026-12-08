# Pulse – Partner Health Dashboard · PLAN

> Portfolio demo. All data is simulated. No real company names, logos or branding.
> A "Demo – simulated data" badge is visible in the app header on every page.

Status: **Built 2026-12-08** – runs in fixture mode; Supabase + Vercel steps are with the user

---

## 1. Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (app router, Server Components), React 19 |
| Language | TypeScript `strict` + `noUncheckedIndexedAccess`, no `any` (enforced by Biome `noExplicitAny`) |
| Styling | Tailwind CSS 4, `class`-based dark mode, CSS variables for theme tokens |
| Charts | Recharts |
| Data | Supabase (Postgres + Auth) via `@supabase/supabase-js` / `@supabase/ssr`, raw queries, no ORM |
| Validation | zod on every boundary: env, DB rows, route params, search params, form/server-action input |
| Tests | vitest (unit), Playwright (e2e smoke) |
| Lint/format | Biome (instead of ESLint/Prettier) |
| Runtime/tooling | Node 24, npm, `tsx` for scripts |
| Deploy | Vercel |

## 2. Key design decisions

1. **Two data sources behind one repository interface.**
   `DATA_SOURCE=supabase` reads from Postgres; `DATA_SOURCE=fixture` (default when Supabase env vars are missing) reads the same deterministic seed generated in memory. This means the app, Playwright tests and Vercel preview all work with zero setup, and Supabase is used when it is configured.
2. **Fixed "as-of" date.** All simulated data and all analytics are anchored to `AS_OF = 2026-11-30`, not `new Date()`. Alerts, health scores and screenshots stay identical on every run.
3. **Analytics are pure functions.** Input: typed data. Output: typed results with an explanation. No I/O, no dates read from the clock. Every function has unit tests.
4. **Auth.** Read pages are public (it's a demo). "Add note" needs a session: Supabase anonymous sign-in via a "Continue as demo AM" button. In fixture mode, notes are kept in memory for the server process and the button is not needed.
5. **Money stored as integer cents** in Postgres (`bigint`), converted to dollars at the edge. Rates are stored as `numeric(6,4)` fractions (0.0450 = 4.5%).

## 3. Data model (Supabase migration `0001_init.sql`)

Fields from the brief, plus three small additions (marked ➕) that the expansion rules need:

- **partners**: `id uuid pk`, `name`, `type` enum(neobank, fintech, wallet, marketplace), `region` enum(EU, UK, US, LATAM, APAC), ➕`markets region[]` (regions they actually issue in), `plan` enum(starter, growth, enterprise), `contract_start date`, `renewal_date date`, `annual_contract_value_cents bigint`, `account_manager text`, `status` enum(onboarding, live, paused, churned), ➕`physical_cards_enabled boolean`
- **daily_metrics**: pk(`partner_id`, `date`), `card_spend_usd_cents`, `active_cards int`, `transactions int`, `decline_rate numeric`, `stablecoin_funding_usd_cents`, `funding_asset` enum(USDC, EURC, USDT), ➕`physical_card_spend_share numeric` (0–1)
- **escalations**: `id`, `partner_id`, `opened_at timestamptz`, `resolved_at timestamptz null`, `severity` enum(low, med, high), `team` enum(Engineering, Compliance, Finance, Product), `summary`
- **notes**: `id`, `partner_id`, `created_at`, `type` enum(call, QBR, email, escalation), `body` (1–2000 chars), `author_id uuid null`
- **revenue_monthly**: pk(`partner_id`, `month date` = first of month), `revenue_usd_cents`

Indexes on `(partner_id, date)`, `escalations(partner_id) where resolved_at is null`, `notes(partner_id, created_at desc)`.
RLS: `select` allowed for `anon` and `authenticated`; `insert` on `notes` only for `authenticated` with `author_id = auth.uid()`. No other writes from the client.

## 4. Metric definitions (what the analytics agent implements)

All windows end on `AS_OF`. "Last 30d" = AS_OF−29…AS_OF; "previous 30d" = AS_OF−59…AS_OF−30.

### Health score (0–100), with breakdown
| Component | Max pts | Full points | Zero points | Between |
|---|---|---|---|---|
| 30-day spend trend (last 30d vs previous 30d) | 30 | ≥ +10% | ≤ −30% | linear |
| Active-card trend (avg last 30d vs previous 30d) | 20 | ≥ +5% | ≤ −20% | linear |
| Decline rate (txn-weighted, last 30d) | 20 | ≤ 2% | ≥ 8% | linear |
| Open high-severity escalations | 15 | 0 open | ≥ 2 open | 1 open = 7 |
| Days to renewal | 15 | ≥ 120 days | ≤ 30 days | linear |

Band: **green ≥ 70**, **amber 40–69**, **red < 40**. The function returns each component's raw input, points earned, max points and a one-line reason, so the UI can show "why".

### NRR / GRR (trailing 12 months)
- Start cohort = partners with revenue > 0 in the month 12 months before the latest full month (M−12).
- Per partner, compare revenue in M vs M−12: increase → **expansion**; decrease to > 0 → **contraction**; 0 or status churned → **churn** (full start revenue).
- **NRR** = (start + expansion − contraction − churn) / start.
- **GRR** = (start − contraction − churn) / start (never above 100%).
- Computed per partner and for the whole portfolio. New partners (not in cohort) are excluded and listed separately.

### Churn alerts (each alert has id, partner, rule, severity, message, evidence)
1. `SPEND_DROP` – spend last 30d down ≥ 30% vs previous 30d (high).
2. `DECLINE_RATE` – decline rate last 30d > 5% (high if > 8%, else med).
3. `RENEWAL_WITH_ESCALATIONS` – renewal ≤ 60 days away and ≥ 1 open escalation (high).
4. `NO_RECENT_CONTACT` – no notes in the last 45 days (low).

### Expansion suggestions (rule-based, each with rationale + evidence)
1. `NEW_REGION` – spend trend ≥ +15% and `markets.length === 1` → suggest a neighbouring region.
2. `PHYSICAL_CARDS` – top-quartile spend and `physical_cards_enabled = false` → suggest physical cards.
3. `PLAN_UPGRADE` – on starter/growth plan and spend run-rate exceeds plan threshold → suggest upgrade.
4. `FUNDING_DIVERSIFICATION` – > 95% of funding in one asset and active in EU/UK → suggest EURC rail.
Suggestions are suppressed for partners in red health.

## 5. Seed data (deterministic, seed `20261130`)

12 fictional partners (invented names, e.g. "Northwind Pay", "Lumen Wallet"), mixed type/region/plan. 365 days of `daily_metrics` ending AS_OF, 12+ months of `revenue_monthly`, 0–6 escalations and 4–20 notes each, renewals spread over the next ~180 days. Built-in stories:
- **Churning partner**: spend down ~45% over the last 60 days, open high-sev escalation, renewal in ~40 days, last note 50 days ago.
- **Fast grower**: ~+8%/month spend, single market, no physical cards → triggers NEW_REGION + PHYSICAL_CARDS.
- **Decline spike**: decline rate jumps from ~1.5% to ~7–9% in the last 3 weeks (Compliance escalation opened).
- The rest: steady/seasonal with noise, weekly cycles, one paused partner.

Output: `npm run seed` → writes to Supabase (if configured). The same generator function powers fixture mode, so both sources are always identical.

## 6. Pages

| Route | Contents |
|---|---|
| `/` Portfolio overview | KPI tiles (total 30d spend, active cards, overall NRR, partners at risk), partner table: name, type, region, health badge, ACV, renewal date; sort by any column, filter by band/type/region/search. Filters live in URL search params (zod-parsed). |
| `/partners/[id]` | Health score + breakdown, charts: spend, active cards, decline rate (with 5% threshold line), funding by asset (stacked); active alerts; escalation timeline; notes log + "Add note" (server action, zod); expansion suggestions. |
| `/renewals` | Buckets: ≤30 / 31–60 / 61–90 / 91–120 days, each card shows ACV, health band and risk level. |
| `/alerts` | All active alerts across partners, filter by rule/severity, links to partner page. |

Shared: app shell with nav, demo badge, light/dark toggle (respects system preference), responsive down to 360px, keyboard-navigable, WCAG AA contrast, charts have text summaries / `aria-label`s, health badge shows text not just colour.

## 7. Folder structure

```
src/
  app/                    # routes, layouts, server actions          (Frontend)
  components/             # UI + charts                              (Frontend)
  lib/
    types.ts              # domain types (inferred from zod)         (Architect)
    schemas.ts            # zod schemas                              (Architect)
    env.ts                # zod-validated env                        (Architect)
    as-of.ts              # AS_OF constant + date helpers            (Architect)
    data/                 # repository interface, supabase + fixture impl  (Architect: interface; Data: fixture)
    analytics/            # health, nrr, alerts, expansion + *.test.ts      (Analytics)
  seed/                   # deterministic generator + PRNG + tests   (Data)
scripts/seed.ts           # writes generator output to Supabase      (Data)
supabase/migrations/      # SQL                                      (Architect)
e2e/                      # Playwright smoke tests                   (QA)
docs/screenshots/         # captured by Playwright for README        (QA)
```

## 8. Agent team & order

| # | Agent | Owns | Runs |
|---|---|---|---|
| 1 | Architect | setup, config, `lib/types|schemas|env|as-of`, `lib/data` interface, migrations, PLAN.md | first, alone |
| 2 | Data | `src/seed/**`, `scripts/seed.ts`, fixture repository | parallel after 1 |
| 3 | Analytics | `src/lib/analytics/**` | parallel after 1 |
| 4 | Frontend | `src/app/**`, `src/components/**` | parallel after 1 (codes against types; wires real data once 2+3 land) |
| 5 | QA | `e2e/**`, CI script, bug reports | after 2–4; bugs go back to the owning agent |

I (lead) review every agent's diff before committing it, and update the progress table below.
Each agent works in its own files only; cross-boundary changes come back to me.

## 9. Quality gates (all must pass before "done")

`npm run typecheck` · `npm run lint` (Biome) · `npm test` (vitest, analytics + seed determinism) · `npm run e2e` (Playwright smoke: each of the 4 pages loads, key elements visible, add-note works in fixture mode) · `npm run build`.

## 10. Commits

Local git repo, small commits in this order (roughly): scaffold → schema/types → seed → each analytics function → app shell → each page → e2e → README. Nothing is pushed or deployed unless you ask.

## 11. README

Screenshots (light + dark), run locally (fixture mode and Supabase mode), metric definitions (from §4), "Why I built this".

---

## Progress

| Step | Owner | Status |
|---|---|---|
| PLAN.md | Lead | ✅ confirmed |
| Scaffold, schema, types | Architect | ✅ committed |
| Seed generator | Data | ✅ committed (14 tests; NRR 113.0%, GRR 90.5%) |
| Analytics + tests | Analytics | ✅ committed (96 tests) |
| Pages + components | Frontend | ✅ committed (verified at 1440/834/390 px, light + dark) |
| E2E, QA pass | QA | ✅ 70 e2e tests pass (desktop + mobile); 4 QA bugs fixed |
| README + screenshots | Lead/QA | ✅ ("Why I built this" needs the author's own words) |
| Supabase project + Vercel deploy | User | ⏳ waiting on user |

### Review notes
- Churned partners show a neutral "Churned" chip instead of a health score and are excluded from renewals (lead review of data agent report).
- Alert messages use formatted dates ("9 Jan 2027").
- `devIndicators` and Next 16 `agentRules` disabled in next.config.ts.
- QA: partner 404s now return HTTP 404; "Partners at risk" KPI renamed "Needs attention" (red health or high risk).
- Fixture notes keep the real timestamp on purpose: adding a note clears a "no recent contact" alert, which is the expected AM workflow.
