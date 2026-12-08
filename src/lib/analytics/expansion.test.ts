import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/as-of";
import type { DailyMetric, Partner } from "@/lib/types";
import { computeExpansionSuggestions, type ExpansionInput, NEIGHBOUR_REGION } from "./expansion";
import { ASOF, makeHealth, makePartner, PID, series, twoWindows } from "./test-helpers";
import type { ExpansionSuggestion, HealthBand, SuggestionKind } from "./types";

interface Scenario {
  partner?: Partial<Partner>;
  metrics?: DailyMetric[];
  band?: HealthBand;
  p75?: number;
}

/** Defaults: EU+UK enterprise partner with physical cards, flat spend, mixed funding. */
function input(s: Scenario = {}): ExpansionInput {
  return {
    partner: makePartner({
      markets: ["EU", "UK"],
      plan: "enterprise",
      physicalCardsEnabled: true,
      ...s.partner,
    }),
    metrics: s.metrics ?? twoWindows({ cardSpendUsd: 1000 }, { cardSpendUsd: 1000 }),
    health: makeHealth(s.band ?? "green"),
    portfolioSpendP75: s.p75 ?? 1_000_000,
    asOf: ASOF,
  };
}

function find(s: Scenario, kind: SuggestionKind): ExpansionSuggestion | undefined {
  return computeExpansionSuggestions(input(s)).find((x) => x.kind === kind);
}

/** 90 days of funding ending on asOf: `main` per day in `asset`, `other` per day in EURC. */
function funding(asset: DailyMetric["fundingAsset"], main: number, other = 0): DailyMetric[] {
  return [
    ...series(ASOF, 90, { fundingAsset: asset, stablecoinFundingUsd: main }),
    ...(other > 0 ? series(ASOF, 90, { fundingAsset: "EURC", stablecoinFundingUsd: other }) : []),
  ];
}

describe("computeExpansionSuggestions", () => {
  it("returns nothing for a partner with no matching rule", () => {
    expect(computeExpansionSuggestions(input())).toEqual([]);
  });

  describe("NEW_REGION", () => {
    const growing = twoWindows({ cardSpendUsd: 100 }, { cardSpendUsd: 115 });

    it("fires at exactly +15% for a single-market partner", () => {
      const s = find({ partner: { markets: ["US"] }, metrics: growing }, "NEW_REGION");
      expect(s).toMatchObject({
        id: `${PID}:NEW_REGION`,
        partnerId: PID,
        title: "Launch in LATAM",
      });
      expect(s?.evidence).toMatchObject({ currentMarket: "US", suggestedMarket: "LATAM" });
      expect(s?.rationale).toBe(
        "Spend grew 15.0% vs the previous 30 days and Acme Pay only issues cards in US, so LATAM is the natural next market.",
      );
    });

    it("does not fire below +15% or with several markets", () => {
      const slower = twoWindows({ cardSpendUsd: 100 }, { cardSpendUsd: 114 });
      expect(find({ partner: { markets: ["US"] }, metrics: slower }, "NEW_REGION")).toBeUndefined();
      expect(find({ partner: { markets: ["EU", "UK"] }, metrics: growing }, "NEW_REGION")).toBe(
        undefined,
      );
    });

    it("maps every region to a different neighbour", () => {
      for (const [from, to] of Object.entries(NEIGHBOUR_REGION)) expect(to).not.toBe(from);
      expect(find({ partner: { markets: ["EU"] }, metrics: growing }, "NEW_REGION")?.title).toBe(
        "Launch in UK",
      );
      expect(find({ partner: { markets: ["APAC"] }, metrics: growing }, "NEW_REGION")?.title).toBe(
        "Launch in US",
      );
    });
  });

  describe("PHYSICAL_CARDS", () => {
    const spend = series(ASOF, 30, { cardSpendUsd: 100 }); // 3,000 last-30 spend

    it("fires when spend is exactly at the P75 and physical cards are off", () => {
      const s = find(
        { partner: { physicalCardsEnabled: false }, metrics: spend, p75: 3000 },
        "PHYSICAL_CARDS",
      );
      expect(s?.title).toBe("Enable physical cards");
      expect(s?.evidence).toEqual({ last30: 3000, portfolioSpendP75: 3000 });
    });

    it("does not fire below the P75 or when physical cards are enabled", () => {
      expect(
        find(
          { partner: { physicalCardsEnabled: false }, metrics: spend, p75: 3001 },
          "PHYSICAL_CARDS",
        ),
      ).toBeUndefined();
      expect(
        find({ partner: { physicalCardsEnabled: true }, metrics: spend, p75: 0 }, "PHYSICAL_CARDS"),
      ).toBeUndefined();
    });

    it("does not fire for a partner with no spend even when the P75 is 0", () => {
      expect(
        find({ partner: { physicalCardsEnabled: false }, metrics: [], p75: 0 }, "PHYSICAL_CARDS"),
      ).toBeUndefined();
    });
  });

  describe("PLAN_UPGRADE", () => {
    const perDay = (total: number) => series(ASOF, 10, { cardSpendUsd: total / 10 });

    it("suggests Growth for a starter partner above $1.5M", () => {
      const s = find({ partner: { plan: "starter" }, metrics: perDay(1_500_030) }, "PLAN_UPGRADE");
      expect(s?.title).toBe("Upgrade to Growth");
      expect(s?.evidence).toMatchObject({ currentPlan: "starter", suggestedPlan: "growth" });
      expect(s?.rationale).toBe(
        "Last-30-day spend of $1.5M exceeds the $1.5M threshold for the Starter plan.",
      );
    });

    it("does not fire at exactly $1.5M for starter", () => {
      expect(
        find({ partner: { plan: "starter" }, metrics: perDay(1_500_000) }, "PLAN_UPGRADE"),
      ).toBeUndefined();
    });

    it("suggests Enterprise for a growth partner above $8M", () => {
      expect(
        find({ partner: { plan: "growth" }, metrics: perDay(8_100_000) }, "PLAN_UPGRADE")?.title,
      ).toBe("Upgrade to Enterprise");
      expect(
        find({ partner: { plan: "growth" }, metrics: perDay(8_000_000) }, "PLAN_UPGRADE"),
      ).toBeUndefined();
    });

    it("never fires for enterprise", () => {
      expect(
        find({ partner: { plan: "enterprise" }, metrics: perDay(50_000_000) }, "PLAN_UPGRADE"),
      ).toBeUndefined();
    });
  });

  describe("FUNDING_DIVERSIFICATION", () => {
    it("fires when one non-EURC asset is > 95% of 90-day funding in EU/UK", () => {
      const s = find({ metrics: funding("USDC", 96, 4) }, "FUNDING_DIVERSIFICATION");
      expect(s?.title).toBe("Add EURC funding");
      expect(s?.evidence).toMatchObject({ topAsset: "USDC", funding90d: 9000 });
      expect(s?.evidence.topAssetShare).toBeCloseTo(0.96);
    });

    it("does not fire at exactly 95%", () => {
      expect(find({ metrics: funding("USDT", 95, 5) }, "FUNDING_DIVERSIFICATION")).toBeUndefined();
    });

    it("does not fire when the dominant asset is already EURC", () => {
      expect(find({ metrics: funding("EURC", 100) }, "FUNDING_DIVERSIFICATION")).toBeUndefined();
    });

    it("requires an EU or UK market", () => {
      expect(
        find(
          { partner: { markets: ["UK"] }, metrics: funding("USDC", 100) },
          "FUNDING_DIVERSIFICATION",
        ),
      ).toBeDefined();
      expect(
        find(
          { partner: { markets: ["US", "LATAM"] }, metrics: funding("USDC", 100) },
          "FUNDING_DIVERSIFICATION",
        ),
      ).toBeUndefined();
    });

    it("only counts the last 90 days", () => {
      const old = series(addDays(ASOF, -90), 30, {
        fundingAsset: "EURC",
        stablecoinFundingUsd: 1e9,
      });
      const metrics = [...funding("USDC", 100), ...old];
      expect(find({ metrics }, "FUNDING_DIVERSIFICATION")).toBeDefined();
    });

    it("does not fire without funding", () => {
      expect(find({ metrics: [] }, "FUNDING_DIVERSIFICATION")).toBeUndefined();
    });
  });

  it("returns several suggestions in rule order", () => {
    const metrics = [
      ...twoWindows({ cardSpendUsd: 50_000 }, { cardSpendUsd: 60_000 }),
      ...funding("USDC", 100),
    ];
    const s = computeExpansionSuggestions(
      input({
        partner: { markets: ["EU"], plan: "starter", physicalCardsEnabled: false },
        metrics,
        p75: 1_000_000,
      }),
    );
    expect(s.map((x) => x.kind)).toEqual([
      "NEW_REGION",
      "PHYSICAL_CARDS",
      "PLAN_UPGRADE",
      "FUNDING_DIVERSIFICATION",
    ]);
    expect(s.map((x) => x.id)).toEqual(s.map((x) => `${PID}:${x.kind}`));
  });

  it("is suppressed for red health but not for amber", () => {
    const scenario: Scenario = {
      partner: { markets: ["EU"], plan: "starter", physicalCardsEnabled: false },
      metrics: [
        ...twoWindows({ cardSpendUsd: 50_000 }, { cardSpendUsd: 60_000 }),
        ...funding("USDC", 100),
      ],
    };
    expect(computeExpansionSuggestions(input({ ...scenario, band: "red" }))).toEqual([]);
    expect(computeExpansionSuggestions(input({ ...scenario, band: "amber" }))).toHaveLength(4);
  });
});
