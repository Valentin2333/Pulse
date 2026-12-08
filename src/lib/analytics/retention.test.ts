import { describe, expect, it } from "vitest";
import type { Partner } from "@/lib/types";
import { computeRetention, latestFullMonth } from "./retention";
import { ASOF, makePartner, makeRevenue } from "./test-helpers";

const START = "2025-11-01";
const END = "2026-11-01";

const p = (id: string, overrides: Partial<Partner> = {}) => makePartner({ id, ...overrides });

function find(result: ReturnType<typeof computeRetention>, id: string) {
  const r = result.perPartner.find((x) => x.partnerId === id);
  if (r === undefined) throw new Error(`missing ${id}`);
  return r;
}

describe("latestFullMonth", () => {
  it("uses asOf's month when asOf is the last day of the month", () => {
    expect(latestFullMonth("2026-11-30")).toBe("2026-11-01");
    expect(latestFullMonth("2024-02-29")).toBe("2024-02-01");
    expect(latestFullMonth("2026-12-31")).toBe("2026-12-01");
  });

  it("uses the previous month otherwise", () => {
    expect(latestFullMonth("2026-11-29")).toBe("2026-10-01");
    expect(latestFullMonth("2026-12-08")).toBe("2026-11-01");
    expect(latestFullMonth("2026-01-15")).toBe("2025-12-01");
  });
});

describe("computeRetention", () => {
  const partners = [
    p("exp"),
    p("con"),
    p("zero"),
    p("chu", { status: "churned" }),
    p("flat"),
    p("new"),
  ];
  const revenue = [
    makeRevenue("exp", START, 100),
    makeRevenue("exp", END, 150),
    makeRevenue("con", START, 200),
    makeRevenue("con", END, 150),
    makeRevenue("zero", START, 50),
    makeRevenue("zero", END, 0),
    makeRevenue("chu", START, 80),
    makeRevenue("chu", END, 40), // residual revenue, but churned status wins
    makeRevenue("flat", START, 70),
    makeRevenue("flat", END, 70),
    makeRevenue("new", END, 30),
    makeRevenue("exp", "2026-06-01", 999), // other months ignored
  ];
  const result = computeRetention(partners, revenue, ASOF);

  it("uses the latest full month and the same month a year earlier", () => {
    expect(result.overall.startMonth).toBe(START);
    expect(result.overall.endMonth).toBe(END);
  });

  it("classifies expansion", () => {
    expect(find(result, "exp")).toEqual({
      partnerId: "exp",
      startRevenue: 100,
      endRevenue: 150,
      kind: "expansion",
      expansion: 50,
      contraction: 0,
      churn: 0,
      nrr: 1.5,
      grr: 1,
    });
  });

  it("classifies contraction", () => {
    const r = find(result, "con");
    expect(r.kind).toBe("contraction");
    expect(r.contraction).toBe(50);
    expect(r.nrr).toBeCloseTo(0.75);
    expect(r.grr).toBeCloseTo(0.75);
  });

  it("treats zero end revenue as churn", () => {
    const r = find(result, "zero");
    expect(r).toMatchObject({ kind: "churn", churn: 50, endRevenue: 0, nrr: 0, grr: 0 });
  });

  it("treats churned status as churn even with residual revenue", () => {
    const r = find(result, "chu");
    expect(r).toMatchObject({ kind: "churn", churn: 80, endRevenue: 0, contraction: 0, nrr: 0 });
  });

  it("classifies flat", () => {
    expect(find(result, "flat")).toMatchObject({ kind: "flat", nrr: 1, grr: 1, expansion: 0 });
  });

  it("lists partners outside the start cohort as new", () => {
    expect(find(result, "new")).toEqual({
      partnerId: "new",
      startRevenue: 0,
      endRevenue: 30,
      kind: "new",
      expansion: 0,
      contraction: 0,
      churn: 0,
      nrr: null,
      grr: null,
    });
    expect(result.newPartnerIds).toEqual(["new"]);
  });

  it("includes every partner in perPartner, in input order", () => {
    expect(result.perPartner.map((r) => r.partnerId)).toEqual(partners.map((x) => x.id));
  });

  it("aggregates the cohort and excludes new partners", () => {
    const o = result.overall;
    expect(o.startRevenue).toBe(500);
    expect(o.endRevenue).toBe(370);
    expect(o.expansion).toBe(50);
    expect(o.contraction).toBe(50);
    expect(o.churn).toBe(130);
    expect(o.nrr).toBeCloseTo(370 / 500);
    expect(o.grr).toBeCloseTo(320 / 500);
    expect(o.endRevenue).toBe(o.startRevenue + o.expansion - o.contraction - o.churn);
  });

  it("counts a missing end-month row as churn", () => {
    const r = computeRetention([p("a")], [makeRevenue("a", START, 10)], ASOF);
    expect(r.perPartner[0]).toMatchObject({ kind: "churn", churn: 10 });
    expect(r.overall.nrr).toBe(0);
  });

  it("can exceed 100% NRR while GRR stays ≤ 100%", () => {
    const r = computeRetention(
      [p("a"), p("b")],
      [
        makeRevenue("a", START, 100),
        makeRevenue("a", END, 300),
        makeRevenue("b", START, 100),
        makeRevenue("b", END, 90),
      ],
      ASOF,
    );
    expect(r.overall.nrr).toBeCloseTo(1.95);
    expect(r.overall.grr).toBeCloseTo(0.95);
  });

  it("returns zeros when there is no start cohort", () => {
    const r = computeRetention([p("a")], [makeRevenue("a", END, 10)], ASOF);
    expect(r.overall).toMatchObject({ startRevenue: 0, endRevenue: 0, nrr: 0, grr: 0 });
    expect(r.newPartnerIds).toEqual(["a"]);
    const empty = computeRetention([], [], ASOF);
    expect(empty.perPartner).toEqual([]);
    expect(empty.overall.nrr).toBe(0);
  });

  it("shifts the months when asOf is mid-month", () => {
    const r = computeRetention(
      [p("a")],
      [makeRevenue("a", "2025-10-01", 100), makeRevenue("a", "2026-10-01", 120)],
      "2026-11-29",
    );
    expect(r.overall.startMonth).toBe("2025-10-01");
    expect(r.overall.endMonth).toBe("2026-10-01");
    expect(r.overall.nrr).toBeCloseTo(1.2);
  });

  it("does not depend on revenue order", () => {
    const shuffled = computeRetention(partners, [...revenue].reverse(), ASOF);
    expect(shuffled).toEqual(result);
  });
});
