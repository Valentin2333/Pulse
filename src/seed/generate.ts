import { AS_OF, addDays, addMonths, dateRange, daysBetween, monthStart } from "@/lib/as-of";
import type { DailyMetric, Escalation, Note, Partner, RevenueMonthly } from "@/lib/types";
import type { Dataset } from "./dataset";
import { generatedSpecs } from "./generated";
import { type PartnerSpec, partnerSpecs } from "./partners";
import { Rng } from "./prng";
import { buildTeam, type OwnerKey } from "./team";
import {
  buildConnectors,
  buildContacts,
  buildImportJobs,
  buildRenewal,
  buildTasks,
  enrichActivity,
  healthBandOf,
  type PartnerContext,
} from "./workflow";

export const DEFAULT_SEED = 20261130;

/** Simulation warm-up so QBR notes and Nov 2025 revenue have history behind them. */
const SIM_START = "2025-09-01";
export const METRICS_START = "2025-12-01";
export const REVENUE_START = "2025-11-01";
const NOTES_START = "2025-12-01";

const round2 = (x: number): number => Math.round(x * 100) / 100;
const round4 = (x: number): number => Math.round(x * 10_000) / 10_000;
const clamp = (x: number, min: number, max: number): number => Math.min(max, Math.max(min, x));

/** Weekends are quieter, Fridays slightly busier. */
function weekdayFactor(date: string): number {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (dow === 0) return 0.8;
  if (dow === 6) return 0.86;
  if (dow === 5) return 1.06;
  return 1.02;
}

/** Pre-Christmas shopping bump. */
function holidayFactor(date: string): number {
  return date >= "2025-12-08" && date <= "2025-12-24" ? 1.1 : 1;
}

function isActive(spec: PartnerSpec, date: string): boolean {
  if (date < spec.contractStart) return false;
  return spec.activeUntil === undefined || date <= spec.activeUntil;
}

function timestamp(rng: Rng, date: string, fromHour = 8, toHour = 17): string {
  const h = String(rng.int(fromHour, toHour)).padStart(2, "0");
  const m = String(rng.int(0, 59)).padStart(2, "0");
  return `${date}T${h}:${m}:00.000Z`;
}

function simulateDays(spec: PartnerSpec, partnerId: string, rng: Rng): DailyMetric[] {
  const cardCurve = spec.cardCurve ?? spec.spendCurve;
  return dateRange(SIM_START, AS_OF).map((date): DailyMetric => {
    if (!isActive(spec, date)) {
      return {
        partnerId,
        date,
        cardSpendUsd: 0,
        activeCards: 0,
        transactions: 0,
        declineRate: 0,
        stablecoinFundingUsd: 0,
        fundingAsset: spec.primaryAsset,
        physicalCardSpendShare: 0,
      };
    }
    const spend =
      spec.spendLevel *
      spec.spendCurve(date) *
      weekdayFactor(date) *
      holidayFactor(date) *
      (1 + rng.normal(0.04));
    const cards = (spec.spendLevel * cardCurve(date) * (1 + rng.normal(0.003))) / spec.spendPerCard;
    const ticket = spec.avgTicket * (1 + rng.normal(0.03));
    const override = spec.declineOverride?.(date) ?? null;
    const decline =
      override === null
        ? clamp(spec.declineBase + rng.normal(0.002), 0.006, 0.032)
        : clamp(override + rng.normal(0.005), 0.07, 0.09);
    const funding = spend * rng.range(1.0, 1.1);
    const asset = rng.chance(spec.secondaryShare) ? spec.secondaryAsset : spec.primaryAsset;
    const physical = spec.physicalCardsEnabled
      ? clamp(spec.physicalShare + rng.normal(0.015), 0.2, 0.5)
      : 0;
    return {
      partnerId,
      date,
      cardSpendUsd: round2(spend),
      activeCards: Math.round(cards),
      transactions: Math.round(spend / ticket),
      declineRate: round4(decline),
      stablecoinFundingUsd: round2(funding),
      fundingAsset: asset,
      physicalCardSpendShare: round4(physical),
    };
  });
}

/** Platform fee (ACV / 12) while under contract plus a take rate on the month's spend. */
function buildRevenue(spec: PartnerSpec, partnerId: string, days: DailyMetric[]): RevenueMonthly[] {
  const out: RevenueMonthly[] = [];
  const firstMonth = monthStart(spec.contractStart);
  const lastMonth = spec.activeUntil === undefined ? null : monthStart(spec.activeUntil);
  for (let month = REVENUE_START; month <= monthStart(AS_OF); month = addMonths(month, 1)) {
    const billed = month >= firstMonth && (lastMonth === null || month <= lastMonth);
    const spend = days
      .filter((d) => monthStart(d.date) === month)
      .reduce((sum, d) => sum + d.cardSpendUsd, 0);
    const revenue = billed ? spec.annualContractValue / 12 + spec.takeRate * spend : 0;
    out.push({ partnerId, month, revenueUsd: round2(revenue) });
  }
  return out;
}

function buildEscalations(spec: PartnerSpec, partnerId: string, rng: Rng): Escalation[] {
  return spec.escalations.map((e) => ({
    id: rng.uuid(),
    partnerId,
    openedAt: timestamp(rng, e.openedOn, 7, 12),
    resolvedAt:
      e.resolveDays === null ? null : timestamp(rng, addDays(e.openedOn, e.resolveDays), 13, 18),
    severity: e.severity,
    team: e.team,
    summary: e.summary,
  }));
}

const usd = (x: number): string =>
  x >= 1_000_000 ? `$${(x / 1_000_000).toFixed(1)}M` : `$${Math.round(x / 1000)}k`;

function qbrBody(spec: PartnerSpec, days: DailyMetric[], date: string): string {
  const sum = (from: string, to: string) =>
    days.filter((d) => d.date >= from && d.date <= to).reduce((s, d) => s + d.cardSpendUsd, 0);
  const last = sum(addDays(date, -90), addDays(date, -1));
  const prior = sum(addDays(date, -180), addDays(date, -91));
  const recent = days.filter((d) => d.date >= addDays(date, -30) && d.date < date);
  const cards = recent.at(-1)?.activeCards ?? 0;
  const txns = recent.reduce((s, d) => s + d.transactions, 0);
  const declines = recent.reduce((s, d) => s + d.transactions * d.declineRate, 0);
  const declinePct = txns === 0 ? 0 : (declines / txns) * 100;
  const change =
    prior > 0
      ? ` (${last >= prior ? "+" : "−"}${Math.abs(((last - prior) / prior) * 100).toFixed(0)}% vs the prior 90 days)`
      : " (first full quarter live)";
  return `Quarterly business review. Trailing 90-day card spend ${usd(last)}${change}, ${cards.toLocaleString("en-US")} active cards, decline rate ${declinePct.toFixed(1)}%. ${spec.qbrFocus}`;
}

function buildNotes(spec: PartnerSpec, partnerId: string, days: DailyMetric[], rng: Rng): Note[] {
  const cap = spec.notesBefore ?? addDays(AS_OF, 1);
  const start = spec.contractStart > NOTES_START ? spec.contractStart : NOTES_START;
  const planned: { on: string; type: Note["type"]; body: string }[] = [];

  // Routine calls/emails spread evenly, the last one shortly before the cap.
  const span = daysBetween(start, cap);
  spec.topics.forEach((body, k) => {
    const on = addDays(start, Math.round(((k + 1) * span) / spec.topics.length) - rng.int(2, 9));
    planned.push({ on, type: rng.chance(0.6) ? "call" : "email", body });
  });

  // Quarterly business reviews.
  for (let i = 0; i < 12; i++) {
    if (i % 3 !== spec.qbrPhase) continue;
    const on = addDays(addMonths(NOTES_START, i), rng.int(7, 21));
    const liveLongEnough = daysBetween(spec.contractStart, on) >= 75;
    const stillActive = spec.activeUntil === undefined || on <= spec.activeUntil;
    if (liveLongEnough && stillActive && on < cap) {
      planned.push({ on, type: "QBR", body: qbrBody(spec, days, on) });
    }
  }

  for (const e of spec.escalations) {
    if (e.silent || e.openedOn >= cap) continue;
    planned.push({
      on: e.openedOn,
      type: "escalation",
      body: `Escalated to ${e.team} (${e.severity} severity): ${e.summary}`,
    });
  }

  planned.push(...spec.storyNotes);

  return planned
    .filter((n) => n.on >= start && n.on <= AS_OF)
    .sort((a, b) => a.on.localeCompare(b.on))
    .map((n) => ({
      id: rng.uuid(),
      partnerId,
      createdAt: timestamp(rng, n.on),
      type: n.type,
      subject: null,
      body: n.body,
      authorId: null,
      contactId: null,
    }));
}

/** Partners in generation order: the 12 v1 story partners first, then the generated ones. */
function allSpecs(rng: Rng): PartnerSpec[] {
  return [...partnerSpecs, ...generatedSpecs(rng)];
}

/**
 * Deterministic: the same seed always returns an identical dataset.
 *
 * Streams: the team has its own generator; each partner gets `master.fork()` in order (the v1
 * story partners first, so their numbers are unchanged from v1); the workflow layer (contacts,
 * renewals, tasks, imports, connectors) uses forks taken after all partners.
 */
export function generateDataset(seed: number = DEFAULT_SEED): Dataset {
  const team = buildTeam(new Rng(seed ^ 0x7ea1_5eed));
  const master = new Rng(seed);
  const dataset: Dataset = {
    team: team.members,
    partners: [],
    dailyMetrics: [],
    escalations: [],
    notes: [],
    revenueMonthly: [],
    contacts: [],
    renewals: [],
    tasks: [],
    importJobs: [],
    connectors: [],
  };

  // The generated specs need their own stream, drawn after the 12 story forks.
  const storyRngs = partnerSpecs.map(() => master.fork());
  const specs = allSpecs(master.fork());
  const contexts: PartnerContext[] = [];
  const ownerKeyById = new Map<string, OwnerKey>();

  specs.forEach((spec, i) => {
    const rng = storyRngs[i] ?? master.fork();
    const id = rng.uuid();
    const partner: Partner = {
      id,
      name: spec.name,
      type: spec.type,
      region: spec.region,
      markets: [...spec.markets],
      plan: spec.plan,
      tier: spec.tier,
      contractStart: spec.contractStart,
      renewalDate: spec.renewalDate,
      annualContractValue: spec.annualContractValue,
      ownerId: team.idOf(spec.owner),
      status: spec.status,
      physicalCardsEnabled: spec.physicalCardsEnabled,
    };
    ownerKeyById.set(id, spec.owner);
    const days = simulateDays(spec, id, rng);
    const metrics = days.filter((d) => d.date >= METRICS_START);
    const escalations = buildEscalations(spec, id, rng);

    dataset.partners.push(partner);
    dataset.dailyMetrics.push(...metrics);
    dataset.revenueMonthly.push(...buildRevenue(spec, id, days));
    dataset.escalations.push(...escalations);
    contexts.push({ spec, partner, metrics, escalations, notes: buildNotes(spec, id, days, rng) });
  });

  const people = master.fork();
  const deals = master.fork();
  for (const ctx of contexts) {
    const ownerId = ctx.partner.ownerId;
    const { notes, contacts } = enrichActivity(ctx, buildContacts(ctx, people), ownerId, people);
    dataset.notes.push(...notes);
    dataset.contacts.push(...contacts);
    dataset.renewals.push(buildRenewal(ctx, healthBandOf(ctx), deals));
  }

  const ownerKeyOf = (partnerId: string): OwnerKey => {
    const key = ownerKeyById.get(partnerId);
    if (key === undefined) throw new Error(`No owner for ${partnerId}`);
    return key;
  };
  dataset.tasks = buildTasks(contexts, team, ownerKeyOf, master.fork());
  const hub = master.fork();
  dataset.importJobs = buildImportJobs(team, hub);
  dataset.connectors = buildConnectors(hub);

  return dataset;
}
