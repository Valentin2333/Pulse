import type { DailyMetric, FundingAsset, Partner, Plan, Region } from "@/lib/types";
import { clean, formatAbsPct, formatPct, formatUsd } from "./format";
import type { ExpansionSuggestion, HealthScore, SuggestionKind } from "./types";
import { lastDays, spendTrend } from "./windows";

export interface ExpansionInput {
  partner: Partner;
  metrics: DailyMetric[];
  health: HealthScore;
  /** 75th percentile of last-30-day spend across live partners. */
  portfolioSpendP75: number;
  asOf: string;
}

/**
 * Natural next market for a single-region partner: EU and UK pair with each other,
 * US and LATAM pair with each other, and APAC expands to the US (largest card market).
 */
export const NEIGHBOUR_REGION: Record<Region, Region> = {
  EU: "UK",
  UK: "EU",
  US: "LATAM",
  LATAM: "US",
  APAC: "US",
};

const PLAN_LABEL: Record<Plan, string> = {
  starter: "Starter",
  growth: "Growth",
  enterprise: "Enterprise",
};

/** Last-30-day spend above which a plan should be upgraded, and the plan to suggest. */
const PLAN_UPGRADES: Partial<Record<Plan, { threshold: number; next: Plan }>> = {
  starter: { threshold: 1_500_000, next: "growth" },
  growth: { threshold: 8_000_000, next: "enterprise" },
};

function suggestion(
  partner: Partner,
  kind: SuggestionKind,
  title: string,
  rationale: string,
  evidence: ExpansionSuggestion["evidence"],
): ExpansionSuggestion {
  return { id: `${partner.id}:${kind}`, partnerId: partner.id, kind, title, rationale, evidence };
}

function newRegion({ partner, metrics, asOf }: ExpansionInput): ExpansionSuggestion | null {
  const t = spendTrend(metrics, asOf);
  const [only] = partner.markets;
  if (clean(t.change) < 0.15 || partner.markets.length !== 1 || only === undefined) return null;
  const target = NEIGHBOUR_REGION[only];
  return suggestion(
    partner,
    "NEW_REGION",
    `Launch in ${target}`,
    `Spend grew ${formatAbsPct(t.change)} vs the previous 30 days and ${partner.name} only issues cards in ${only}, so ${target} is the natural next market.`,
    { currentMarket: only, suggestedMarket: target, spendChange: t.change, last30: t.last30 },
  );
}

function physicalCards(input: ExpansionInput): ExpansionSuggestion | null {
  const { partner, metrics, asOf, portfolioSpendP75 } = input;
  const spend = spendTrend(metrics, asOf).last30;
  if (partner.physicalCardsEnabled || spend <= 0 || spend < portfolioSpendP75) return null;
  return suggestion(
    partner,
    "PHYSICAL_CARDS",
    "Enable physical cards",
    `Last-30-day spend of ${formatUsd(spend)} is in the portfolio's top quartile (75th percentile ${formatUsd(portfolioSpendP75)}), but ${partner.name} issues virtual cards only.`,
    { last30: spend, portfolioSpendP75 },
  );
}

function planUpgrade({ partner, metrics, asOf }: ExpansionInput): ExpansionSuggestion | null {
  const upgrade = PLAN_UPGRADES[partner.plan];
  const spend = spendTrend(metrics, asOf).last30;
  if (upgrade === undefined || spend <= upgrade.threshold) return null;
  return suggestion(
    partner,
    "PLAN_UPGRADE",
    `Upgrade to ${PLAN_LABEL[upgrade.next]}`,
    `Last-30-day spend of ${formatUsd(spend)} exceeds the ${formatUsd(upgrade.threshold)} threshold for the ${PLAN_LABEL[partner.plan]} plan.`,
    {
      currentPlan: partner.plan,
      suggestedPlan: upgrade.next,
      last30: spend,
      threshold: upgrade.threshold,
    },
  );
}

function fundingDiversification(input: ExpansionInput): ExpansionSuggestion | null {
  const { partner, metrics, asOf } = input;
  if (!partner.markets.includes("EU") && !partner.markets.includes("UK")) return null;
  const byAsset = new Map<FundingAsset, number>();
  let total = 0;
  for (const m of lastDays(metrics, asOf, 90)) {
    byAsset.set(m.fundingAsset, (byAsset.get(m.fundingAsset) ?? 0) + m.stablecoinFundingUsd);
    total += m.stablecoinFundingUsd;
  }
  let top: FundingAsset | undefined;
  let topAmount = 0;
  for (const [asset, amount] of byAsset) {
    if (amount > topAmount) {
      top = asset;
      topAmount = amount;
    }
  }
  if (top === undefined || top === "EURC" || total === 0) return null;
  const share = topAmount / total;
  if (clean(share) <= 0.95) return null;
  return suggestion(
    partner,
    "FUNDING_DIVERSIFICATION",
    "Add EURC funding",
    `${formatPct(share)} of the ${formatUsd(total)} funded over the last 90 days came in ${top}, although ${partner.name} issues cards in Europe; a EURC rail would cut FX conversion.`,
    { topAsset: top, topAssetShare: share, funding90d: total },
  );
}

const RULES = [newRegion, physicalCards, planUpgrade, fundingDiversification];

/** Rule-based upsell ideas, in rule order; none for partners in red health. */
export function computeExpansionSuggestions(input: ExpansionInput): ExpansionSuggestion[] {
  if (input.health.band === "red") return [];
  return RULES.map((rule) => rule(input)).filter((s): s is ExpansionSuggestion => s !== null);
}
