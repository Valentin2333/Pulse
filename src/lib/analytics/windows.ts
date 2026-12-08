import type { DailyMetric } from "@/lib/types";
import type { TrendSummary } from "./types";

/** Sum of card spend: last 30 days (asOf−29…asOf) vs previous 30 (asOf−59…asOf−30). */
export function spendTrend(_metrics: DailyMetric[], _asOf: string): TrendSummary {
  throw new Error("not implemented");
}

/** Average active cards: last 30 days vs previous 30. */
export function activeCardTrend(_metrics: DailyMetric[], _asOf: string): TrendSummary {
  throw new Error("not implemented");
}

/** Transaction-weighted decline rate over the last `days` days ending asOf. */
export function weightedDeclineRate(_metrics: DailyMetric[], _asOf: string, _days = 30): number {
  throw new Error("not implemented");
}

/** p-th percentile (0–1) with linear interpolation; 0 for an empty list. */
export function percentile(_values: number[], _p: number): number {
  throw new Error("not implemented");
}
