import { describe, expect, it } from "vitest";
import { AS_OF, daysBetween } from "@/lib/as-of";
import {
  ConnectorSchema,
  ContactSchema,
  DailyMetricSchema,
  EscalationSchema,
  ImportJobSchema,
  NoteSchema,
  PartnerSchema,
  RenewalSchema,
  RevenueMonthlySchema,
  TaskSchema,
  TeamMemberSchema,
} from "@/lib/schemas";
import type { DailyMetric, Partner } from "@/lib/types";
import { DEFAULT_SEED, generateDataset } from "./generate";
import { partnerSpecs } from "./partners";

const data = generateDataset(DEFAULT_SEED);

const LAST30: [string, string] = ["2026-11-01", "2026-11-30"];
const PREV30: [string, string] = ["2026-10-02", "2026-10-31"];

function partner(name: string): Partner {
  const p = data.partners.find((x) => x.name === name);
  if (p === undefined) throw new Error(`no partner ${name}`);
  return p;
}

const metricsOf = (id: string): DailyMetric[] =>
  data.dailyMetrics.filter((m) => m.partnerId === id);
const inWindow = (rows: DailyMetric[], [from, to]: [string, string]) =>
  rows.filter((m) => m.date >= from && m.date <= to);
const spend = (id: string, w: [string, string]) =>
  inWindow(metricsOf(id), w).reduce((s, m) => s + m.cardSpendUsd, 0);
const spendChange = (id: string) => spend(id, LAST30) / spend(id, PREV30) - 1;
const avgCards = (id: string, w: [string, string]) => {
  const rows = inWindow(metricsOf(id), w);
  return rows.reduce((s, m) => s + m.activeCards, 0) / rows.length;
};
const declineRate = (id: string) => {
  const rows = inWindow(metricsOf(id), LAST30);
  const txns = rows.reduce((s, m) => s + m.transactions, 0);
  return txns === 0 ? 0 : rows.reduce((s, m) => s + m.transactions * m.declineRate, 0) / txns;
};
const openEscalations = (id: string) =>
  data.escalations.filter((e) => e.partnerId === id && e.resolvedAt === null);
const lastNoteDays = (id: string) => {
  const latest = data.notes
    .filter((n) => n.partnerId === id)
    .map((n) => n.createdAt)
    .sort()
    .at(-1);
  return latest === undefined ? Number.POSITIVE_INFINITY : daysBetween(latest, AS_OF);
};
const revenue = (id: string, month: string) =>
  data.revenueMonthly.find((r) => r.partnerId === id && r.month === month)?.revenueUsd ?? 0;
const live = data.partners.filter((p) => p.status === "live");
const STORY_NAMES = new Set(partnerSpecs.map((s) => s.name));
const story = data.partners.filter((p) => STORY_NAMES.has(p.name));
const liveStory = live.filter((p) => STORY_NAMES.has(p.name));

describe("generateDataset", () => {
  it("is deterministic per seed", () => {
    expect(generateDataset(DEFAULT_SEED)).toEqual(data);
    expect(generateDataset(DEFAULT_SEED + 1)).not.toEqual(data);
  });

  it("produces rows that match the schemas", () => {
    for (const m of data.team) TeamMemberSchema.parse(m);
    for (const p of data.partners) PartnerSchema.parse(p);
    for (const m of data.dailyMetrics) DailyMetricSchema.parse(m);
    for (const e of data.escalations) EscalationSchema.parse(e);
    for (const n of data.notes) NoteSchema.parse(n);
    for (const r of data.revenueMonthly) RevenueMonthlySchema.parse(r);
    for (const c of data.contacts) ContactSchema.parse(c);
    for (const r of data.renewals) RenewalSchema.parse(r);
    for (const t of data.tasks) TaskSchema.parse(t);
    for (const j of data.importJobs) ImportJobSchema.parse(j);
    for (const c of data.connectors) ConnectorSchema.parse(c);
  });

  it("keeps every timestamp on or before the demo date", () => {
    const end = `${AS_OF}T23:59:59.999Z`;
    const stamps = [
      ...data.escalations.flatMap((e) => [e.openedAt, e.resolvedAt]),
      ...data.notes.map((n) => n.createdAt),
      ...data.contacts.map((c) => c.lastContactedAt),
      ...data.renewals.map((r) => r.updatedAt),
      ...data.tasks.flatMap((t) => [t.createdAt, t.completedAt]),
      ...data.importJobs.map((j) => j.createdAt),
      ...data.connectors.map((c) => c.lastSyncAt),
    ].filter((s): s is string => s !== null);
    for (const s of stamps) {
      expect(s.endsWith("Z")).toBe(true);
      expect(s <= end).toBe(true);
    }
  });

  it("has the expected shape and unique ids", () => {
    expect(data.partners).toHaveLength(60);
    for (const p of data.partners) {
      const days = metricsOf(p.id);
      expect(days).toHaveLength(365);
      expect(new Set(days.map((d) => d.date)).size).toBe(365);
      expect(days[0]?.date).toBe("2025-12-01");
      expect(days.at(-1)?.date).toBe(AS_OF);
      expect(data.revenueMonthly.filter((r) => r.partnerId === p.id)).toHaveLength(13);
      expect(p.markets).toContain(p.region);

      const esc = data.escalations.filter((e) => e.partnerId === p.id);
      expect(esc.length).toBeLessThanOrEqual(6);
      const notes = data.notes.filter((n) => n.partnerId === p.id);
      expect(notes.length).toBeGreaterThanOrEqual(4);
      expect(notes.length).toBeLessThanOrEqual(20);
      for (const n of notes) expect(n.createdAt.slice(0, 10) <= AS_OF).toBe(true);
      for (const e of esc) if (e.resolvedAt) expect(e.resolvedAt > e.openedAt).toBe(true);
    }
    const ids = [
      ...data.team,
      ...data.partners,
      ...data.escalations,
      ...data.notes,
      ...data.contacts,
      ...data.renewals,
      ...data.tasks,
      ...data.importJobs,
      ...data.connectors,
    ].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(data.partners.map((p) => p.name)).size).toBe(60);
  });

  it("keeps live partners' last-30-day spend in range", () => {
    for (const p of liveStory) {
      const s = spend(p.id, LAST30);
      expect(s).toBeGreaterThan(400_000);
      expect(s).toBeLessThan(25_000_000);
    }
    for (const p of live) {
      const s = spend(p.id, LAST30);
      expect(s).toBeGreaterThan(300_000);
      expect(s).toBeLessThan(40_000_000);
    }
  });

  it("story 1: churning partner", () => {
    const p = partner("Harbourline Money");
    expect(spendChange(p.id)).toBeLessThanOrEqual(-0.4);
    expect(avgCards(p.id, LAST30)).toBeLessThan(avgCards(p.id, PREV30));
    expect(
      openEscalations(p.id).some((e) => e.severity === "high" && e.team === "Engineering"),
    ).toBe(true);
    expect(daysBetween(AS_OF, p.renewalDate)).toBe(40);
    expect(lastNoteDays(p.id)).toBe(50);
  });

  it("story 2: fast grower", () => {
    const p = partner("Verdeo Wallet");
    expect(spendChange(p.id)).toBeGreaterThanOrEqual(0.15);
    expect(p.markets).toEqual(["LATAM"]);
    expect(p.physicalCardsEnabled).toBe(false);
    expect(p.plan).toBe("growth");
    const spends = live.map((x) => spend(x.id, LAST30)).sort((a, b) => a - b);
    const idx = 0.75 * (spends.length - 1);
    const lo = spends[Math.floor(idx)] ?? 0;
    const hi = spends[Math.ceil(idx)] ?? 0;
    const p75 = lo + (hi - lo) * (idx - Math.floor(idx));
    expect(spend(p.id, LAST30)).toBeGreaterThan(Math.max(p75, 8_000_000));
    // ~8%/month for most of the year.
    expect(
      spend(p.id, ["2026-08-01", "2026-08-31"]) / spend(p.id, ["2026-02-01", "2026-03-03"]),
    ).toBeGreaterThan(1.4);
    expect(openEscalations(p.id)).toHaveLength(0);
  });

  it("story 3: decline spike", () => {
    const p = partner("Brightpath Bank");
    expect(declineRate(p.id)).toBeGreaterThan(0.05);
    expect(declineRate(p.id)).toBeLessThan(0.08);
    const before = metricsOf(p.id).filter((m) => m.date < "2026-11-10");
    for (const m of before) expect(m.declineRate).toBeLessThan(0.03);
    expect(
      openEscalations(p.id).some(
        (e) => e.severity === "high" && e.team === "Compliance" && e.openedAt >= "2026-11-12",
      ),
    ).toBe(true);
  });

  it("only the decline-spike partner is above 5%; at most 2 extra ≥30% spend drops", () => {
    for (const p of data.partners) {
      if (p.name !== "Brightpath Bank") expect(declineRate(p.id)).toBeLessThanOrEqual(0.05);
    }
    for (const p of story) {
      if (p.name !== "Harbourline Money" && spend(p.id, PREV30) > 0) {
        expect(spendChange(p.id)).toBeGreaterThan(-0.3);
      }
    }
    const drops = live.filter(
      (p) => !STORY_NAMES.has(p.name) && spend(p.id, PREV30) > 0 && spendChange(p.id) <= -0.3,
    );
    expect(drops.length).toBeGreaterThanOrEqual(1);
    expect(drops.length).toBeLessThanOrEqual(2);
  });

  it("stories 4–6: paused, churned and new partners", () => {
    expect(data.partners.filter((p) => p.status === "paused").map((p) => p.name)).toEqual([
      "Kestrel Pay",
    ]);
    expect(data.partners.filter((p) => p.status === "churned").length).toBeLessThanOrEqual(4);
    const churned = partner("Ostara Market");
    expect(churned.status).toBe("churned");
    expect(revenue(churned.id, "2025-11-01")).toBeGreaterThan(0);
    expect(revenue(churned.id, "2026-09-01")).toBe(0);
    expect(spend(churned.id, LAST30)).toBe(0);

    const fresh = partner("Northwind Pay");
    expect(fresh.contractStart).toBe("2026-06-01");
    expect(fresh.status).toBe("live");
    expect(revenue(fresh.id, "2026-05-01")).toBe(0);
    expect(revenue(fresh.id, "2026-06-01")).toBeGreaterThan(0);
  });

  it("story 7: EU/UK partner funded >95% in one asset over 90 days", () => {
    const p = partner("Tidewater Neo");
    expect(["EU", "UK"]).toContain(p.region);
    const rows = metricsOf(p.id).filter((m) => m.date > "2026-09-01");
    const total = rows.reduce((s, m) => s + m.stablecoinFundingUsd, 0);
    const usdc = rows
      .filter((m) => m.fundingAsset === "USDC")
      .reduce((s, m) => s + m.stablecoinFundingUsd, 0);
    expect(usdc / total).toBeGreaterThan(0.95);
  });

  it("live story partners have recent contact, except the churning one", () => {
    for (const p of liveStory) {
      if (p.name === "Harbourline Money") expect(lastNoteDays(p.id)).toBeGreaterThan(45);
      else expect(lastNoteDays(p.id)).toBeLessThanOrEqual(45);
    }
    const cold = live.filter((p) => !STORY_NAMES.has(p.name) && lastNoteDays(p.id) > 45);
    expect(cold.length).toBeGreaterThanOrEqual(2);
    expect(cold.length).toBeLessThanOrEqual(4);
  });

  it("spreads renewals across buckets", () => {
    const days = live.map((p) => daysBetween(AS_OF, p.renewalDate));
    for (const d of days) expect(d).toBeLessThanOrEqual(366);
    expect(days.filter((d) => d >= 0 && d <= 120).length).toBeGreaterThanOrEqual(20);
    expect(days.some((d) => d >= 0 && d <= 30)).toBe(true);
    expect(days.some((d) => d > 30 && d <= 60)).toBe(true);
    expect(days.some((d) => d > 60 && d <= 90)).toBe(true);
    expect(days.some((d) => d > 90 && d <= 120)).toBe(true);
    expect(days.filter((d) => d > 120).length).toBeGreaterThanOrEqual(2);
  });

  it("portfolio NRR ~105–125% and GRR ~85–95%", () => {
    let start = 0;
    let expansion = 0;
    let contraction = 0;
    let churn = 0;
    for (const p of data.partners) {
      const s = revenue(p.id, "2025-11-01");
      const e = revenue(p.id, "2026-11-01");
      if (s <= 0) continue;
      start += s;
      if (e === 0 || p.status === "churned") churn += s;
      else if (e > s) expansion += e - s;
      else contraction += s - e;
    }
    const nrr = (start + expansion - contraction - churn) / start;
    const grr = (start - contraction - churn) / start;
    expect(nrr).toBeGreaterThan(1.05);
    expect(nrr).toBeLessThan(1.25);
    expect(grr).toBeGreaterThan(0.85);
    expect(grr).toBeLessThan(0.95);
  });
});
