import { describe, expect, it } from "vitest";
import { ASOF, makeMetric, series, twoWindows } from "./test-helpers";
import { activeCardTrend, percentile, spendTrend, weightedDeclineRate } from "./windows";

describe("spendTrend", () => {
  it("sums spend in the last 30 and previous 30 days", () => {
    const t = spendTrend(twoWindows({ cardSpendUsd: 100 }, { cardSpendUsd: 110 }), ASOF);
    expect(t.last30).toBe(3300);
    expect(t.previous30).toBe(3000);
    expect(t.change).toBeCloseTo(0.1);
  });

  it("uses inclusive window edges and ignores days outside both windows", () => {
    const metrics = [
      makeMetric({ date: "2026-11-30", cardSpendUsd: 1 }), // asOf
      makeMetric({ date: "2026-11-01", cardSpendUsd: 2 }), // asOf−29
      makeMetric({ date: "2026-10-31", cardSpendUsd: 4 }), // asOf−30
      makeMetric({ date: "2026-10-02", cardSpendUsd: 8 }), // asOf−59
      makeMetric({ date: "2026-10-01", cardSpendUsd: 16 }), // asOf−60, outside
      makeMetric({ date: "2026-12-01", cardSpendUsd: 32 }), // after asOf, outside
    ];
    expect(spendTrend(metrics, ASOF)).toEqual({ last30: 3, previous30: 12, change: -0.75 });
  });

  it("does not depend on input order", () => {
    const metrics = twoWindows({ cardSpendUsd: 50 }, { cardSpendUsd: 20 });
    const reversed = [...metrics].reverse();
    expect(spendTrend(reversed, ASOF)).toEqual(spendTrend(metrics, ASOF));
  });

  it("returns change 0 when the previous window is empty or zero", () => {
    expect(spendTrend(series(ASOF, 30, { cardSpendUsd: 10 }), ASOF)).toEqual({
      last30: 300,
      previous30: 0,
      change: 0,
    });
    expect(spendTrend([], ASOF)).toEqual({ last30: 0, previous30: 0, change: 0 });
  });
});

describe("activeCardTrend", () => {
  it("averages active cards over the days present", () => {
    const metrics = [
      makeMetric({ date: "2026-11-30", activeCards: 100 }),
      makeMetric({ date: "2026-11-29", activeCards: 200 }),
      makeMetric({ date: "2026-10-15", activeCards: 120 }),
    ];
    const t = activeCardTrend(metrics, ASOF);
    expect(t.last30).toBe(150);
    expect(t.previous30).toBe(120);
    expect(t.change).toBeCloseTo(0.25);
  });

  it("returns zeros for no data", () => {
    expect(activeCardTrend([], ASOF)).toEqual({ last30: 0, previous30: 0, change: 0 });
  });
});

describe("weightedDeclineRate", () => {
  it("weights each day's decline rate by its transactions", () => {
    const metrics = [
      makeMetric({ date: "2026-11-30", transactions: 900, declineRate: 0.01 }),
      makeMetric({ date: "2026-11-29", transactions: 100, declineRate: 0.11 }),
    ];
    expect(weightedDeclineRate(metrics, ASOF)).toBeCloseTo(0.02);
  });

  it("only looks at the requested window", () => {
    const metrics = [
      makeMetric({ date: "2026-11-30", transactions: 100, declineRate: 0.02 }),
      makeMetric({ date: "2026-10-31", transactions: 100, declineRate: 0.5 }),
    ];
    expect(weightedDeclineRate(metrics, ASOF)).toBeCloseTo(0.02);
    expect(weightedDeclineRate(metrics, ASOF, 31)).toBeCloseTo(0.26);
    expect(weightedDeclineRate(metrics, ASOF, 1)).toBeCloseTo(0.02);
  });

  it("is 0 when there are no transactions", () => {
    expect(weightedDeclineRate([], ASOF)).toBe(0);
    expect(weightedDeclineRate([makeMetric({ declineRate: 0.5 })], ASOF)).toBe(0);
  });
});

describe("percentile", () => {
  it("interpolates linearly between ranks", () => {
    expect(percentile([1, 2, 3, 4], 0.75)).toBeCloseTo(3.25);
    expect(percentile([10, 20], 0.5)).toBe(15);
  });

  it("handles unsorted input, extremes and a single value", () => {
    expect(percentile([4, 1, 3, 2], 0)).toBe(1);
    expect(percentile([4, 1, 3, 2], 1)).toBe(4);
    expect(percentile([4, 1, 3, 2], 0.5)).toBe(2.5);
    expect(percentile([7], 0.75)).toBe(7);
  });

  it("does not mutate its input", () => {
    const values = [3, 1, 2];
    percentile(values, 0.5);
    expect(values).toEqual([3, 1, 2]);
  });

  it("is 0 for an empty list", () => {
    expect(percentile([], 0.75)).toBe(0);
  });
});
