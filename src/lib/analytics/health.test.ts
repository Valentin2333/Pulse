import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/as-of";
import type { DailyMetric, Escalation, Partner } from "@/lib/types";
import { computeHealthScore, healthBand, linearPoints } from "./health";
import { ASOF, makeEscalation, makePartner, twoWindows } from "./test-helpers";
import type { HealthComponentKey, HealthScore } from "./types";

interface Scenario {
  spend?: [number, number];
  cards?: [number, number];
  declineRate?: number;
  escalations?: Escalation[];
  renewalDays?: number;
}

/** Healthy defaults: +10% spend, +5% cards, 2% declines, no escalations, renewal in 200 days. */
function score(s: Scenario = {}): HealthScore {
  const [prevSpend, lastSpend] = s.spend ?? [100, 110];
  const [prevCards, lastCards] = s.cards ?? [100, 105];
  const declineRate = s.declineRate ?? 0.02;
  const metrics: DailyMetric[] = twoWindows(
    { cardSpendUsd: prevSpend, activeCards: prevCards, transactions: 100, declineRate },
    { cardSpendUsd: lastSpend, activeCards: lastCards, transactions: 100, declineRate },
  );
  const partner: Partner = makePartner({ renewalDate: addDays(ASOF, s.renewalDays ?? 200) });
  return computeHealthScore({ partner, metrics, escalations: s.escalations ?? [], asOf: ASOF });
}

function component(h: HealthScore, key: HealthComponentKey) {
  const c = h.components.find((x) => x.key === key);
  if (c === undefined) throw new Error(`missing component ${key}`);
  return c;
}

const points = (h: HealthScore, key: HealthComponentKey) => component(h, key).points;

describe("linearPoints", () => {
  it("interpolates, rounds and clamps in both directions", () => {
    expect(linearPoints(0.1, -0.3, 0.1, 30)).toBe(30);
    expect(linearPoints(-0.3, -0.3, 0.1, 30)).toBe(0);
    expect(linearPoints(-0.1, -0.3, 0.1, 30)).toBe(15);
    expect(linearPoints(5, -0.3, 0.1, 30)).toBe(30);
    expect(linearPoints(-5, -0.3, 0.1, 30)).toBe(0);
    expect(linearPoints(0.05, 0.08, 0.02, 20)).toBe(10);
    expect(linearPoints(0.01, 0.08, 0.02, 20)).toBe(20);
  });
});

describe("healthBand", () => {
  it("cuts at 70 and 40", () => {
    expect(healthBand(100)).toBe("green");
    expect(healthBand(70)).toBe("green");
    expect(healthBand(69)).toBe("amber");
    expect(healthBand(40)).toBe("amber");
    expect(healthBand(39)).toBe("red");
    expect(healthBand(0)).toBe("red");
  });
});

describe("computeHealthScore", () => {
  it("gives a fully healthy partner 100 and green", () => {
    const h = score();
    expect(h.score).toBe(100);
    expect(h.band).toBe("green");
    expect(h.components.map((c) => c.key)).toEqual([
      "spendTrend",
      "cardTrend",
      "declineRate",
      "highSevEscalations",
      "renewal",
    ]);
    expect(h.components.map((c) => c.maxPoints)).toEqual([30, 20, 20, 15, 15]);
  });

  it("always has a breakdown that sums to the score", () => {
    const scenarios: Scenario[] = [
      {},
      { spend: [100, 59], cards: [100, 90], declineRate: 0.047, renewalDays: 42 },
      { spend: [100, 87], cards: [100, 97], declineRate: 0.061, escalations: [makeEscalation()] },
      { spend: [0, 0], cards: [0, 0], declineRate: 0, renewalDays: -10 },
      { spend: [100, 300], cards: [10, 11], declineRate: 0.2, renewalDays: 77 },
    ];
    for (const s of scenarios) {
      const h = score(s);
      expect(h.score).toBe(h.components.reduce((sum, c) => sum + c.points, 0));
      expect(Number.isInteger(h.score)).toBe(true);
      for (const c of h.components) {
        expect(c.points).toBeGreaterThanOrEqual(0);
        expect(c.points).toBeLessThanOrEqual(c.maxPoints);
      }
    }
  });

  describe("spend trend", () => {
    it("scores 30 at +10%, 0 at exactly −30%, 15 at −10%", () => {
      expect(points(score({ spend: [100, 110] }), "spendTrend")).toBe(30);
      expect(points(score({ spend: [100, 200] }), "spendTrend")).toBe(30);
      expect(points(score({ spend: [100, 70] }), "spendTrend")).toBe(0);
      expect(points(score({ spend: [100, 10] }), "spendTrend")).toBe(0);
      expect(points(score({ spend: [100, 90] }), "spendTrend")).toBe(15);
    });

    it("formats a drop with a real minus sign and explains it", () => {
      const c = component(score({ spend: [100, 59] }), "spendTrend");
      expect(c.value).toBeCloseTo(-0.41);
      expect(c.displayValue).toBe("−41.0%");
      expect(c.reason).toBe("Spend fell 41.0% vs the previous 30 days");
      expect(c.label).toBe("30-day spend trend");
    });

    it("formats growth with a plus sign", () => {
      const c = component(score({ spend: [1000, 1124] }), "spendTrend");
      expect(c.displayValue).toBe("+12.4%");
      expect(c.reason).toBe("Spend rose 12.4% vs the previous 30 days");
    });

    it("treats a missing baseline as 0% change", () => {
      const c = component(score({ spend: [0, 100] }), "spendTrend");
      expect(c.value).toBe(0);
      expect(c.displayValue).toBe("0.0%");
      expect(c.points).toBe(23);
    });
  });

  describe("active-card trend", () => {
    it("scores 20 at +5%, 0 at exactly −20%, 10 at −7.5%", () => {
      expect(points(score({ cards: [100, 105] }), "cardTrend")).toBe(20);
      expect(points(score({ cards: [100, 80] }), "cardTrend")).toBe(0);
      expect(points(score({ cards: [1000, 925] }), "cardTrend")).toBe(10);
    });

    it("explains the trend", () => {
      const c = component(score({ cards: [100, 90] }), "cardTrend");
      expect(c.displayValue).toBe("−10.0%");
      expect(c.reason).toBe("Average active cards fell 10.0% vs the previous 30 days");
    });
  });

  describe("decline rate", () => {
    it("scores 20 at ≤ 2%, 0 at ≥ 8%, 10 at 5%", () => {
      expect(points(score({ declineRate: 0.02 }), "declineRate")).toBe(20);
      expect(points(score({ declineRate: 0 }), "declineRate")).toBe(20);
      expect(points(score({ declineRate: 0.08 }), "declineRate")).toBe(0);
      expect(points(score({ declineRate: 0.12 }), "declineRate")).toBe(0);
      expect(points(score({ declineRate: 0.05 }), "declineRate")).toBe(10);
    });

    it("formats the rate", () => {
      const c = component(score({ declineRate: 0.046 }), "declineRate");
      expect(c.displayValue).toBe("4.6%");
      expect(c.reason).toBe("4.6% of transactions were declined in the last 30 days");
    });
  });

  describe("high-severity escalations", () => {
    it("scores 15 / 7 / 0 for 0 / 1 / ≥2 open high-severity escalations", () => {
      const open = makeEscalation();
      expect(points(score({ escalations: [] }), "highSevEscalations")).toBe(15);
      expect(points(score({ escalations: [open] }), "highSevEscalations")).toBe(7);
      expect(points(score({ escalations: [open, open] }), "highSevEscalations")).toBe(0);
      expect(points(score({ escalations: [open, open, open] }), "highSevEscalations")).toBe(0);
    });

    it("ignores resolved and lower-severity escalations", () => {
      const h = score({
        escalations: [
          makeEscalation({ resolvedAt: "2026-11-10T00:00:00.000Z" }),
          makeEscalation({ severity: "med" }),
          makeEscalation({ severity: "low" }),
        ],
      });
      const c = component(h, "highSevEscalations");
      expect(c.value).toBe(0);
      expect(c.points).toBe(15);
      expect(c.displayValue).toBe("0 open");
      expect(c.reason).toBe("No open high-severity escalations");
    });

    it("describes open escalations", () => {
      const c = component(score({ escalations: [makeEscalation()] }), "highSevEscalations");
      expect(c.displayValue).toBe("1 open");
      expect(c.reason).toBe("1 high-severity escalation still open");
    });
  });

  describe("renewal", () => {
    it("scores 15 at ≥ 120 days, 0 at ≤ 30 days, linear between", () => {
      expect(points(score({ renewalDays: 120 }), "renewal")).toBe(15);
      expect(points(score({ renewalDays: 400 }), "renewal")).toBe(15);
      expect(points(score({ renewalDays: 30 }), "renewal")).toBe(0);
      expect(points(score({ renewalDays: 10 }), "renewal")).toBe(0);
      expect(points(score({ renewalDays: 75 }), "renewal")).toBe(8);
      expect(points(score({ renewalDays: 0 }), "renewal")).toBe(0);
    });

    it("scores 0 once the renewal date has passed", () => {
      const c = component(score({ renewalDays: -12 }), "renewal");
      expect(c.points).toBe(0);
      expect(c.value).toBe(-12);
      expect(c.displayValue).toBe("12 days overdue");
      expect(c.reason).toBe("Renewal date passed 12 days ago");
    });

    it("formats days to renewal", () => {
      const c = component(score({ renewalDays: 42 }), "renewal");
      expect(c.displayValue).toBe("42 days");
      expect(c.reason).toBe("Renewal is 42 days away");
    });
  });

  describe("bands from real inputs", () => {
    const twoHigh = [makeEscalation(), makeEscalation()];

    it("is green at exactly 70", () => {
      const h = score({ escalations: twoHigh, renewalDays: 30 });
      expect(h.score).toBe(70);
      expect(h.band).toBe("green");
    });

    it("is amber at 69", () => {
      const h = score({ escalations: twoHigh, renewalDays: 30, declineRate: 0.023 });
      expect(h.score).toBe(69);
      expect(h.band).toBe("amber");
    });

    it("is amber at exactly 40", () => {
      const h = score({ spend: [100, 70], escalations: twoHigh, renewalDays: 30 });
      expect(h.score).toBe(40);
      expect(h.band).toBe("amber");
    });

    it("is red at 39", () => {
      const h = score({
        spend: [100, 70],
        escalations: twoHigh,
        renewalDays: 30,
        declineRate: 0.023,
      });
      expect(h.score).toBe(39);
      expect(h.band).toBe("red");
    });
  });

  it("handles a partner with no data at all", () => {
    const h = computeHealthScore({
      partner: makePartner({ renewalDate: addDays(ASOF, 200) }),
      metrics: [],
      escalations: [],
      asOf: ASOF,
    });
    // 0% trends (no baseline) score partially, no declines and no escalations score full.
    expect(h.score).toBe(23 + 16 + 20 + 15 + 15);
  });
});
