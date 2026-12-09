import { addDays } from "@/lib/as-of";
import { forecastCategories, renewalStages } from "@/lib/schemas";
import type { ForecastCategory, Partner, Renewal, RenewalStage } from "@/lib/types";
import type { Bucket, ForecastSummary } from "./types";

/** Share of ACV expected to renew per forecast category (closed stages override this). */
export const FORECAST_WEIGHT: Record<ForecastCategory, number> = {
  commit: 1,
  best_case: 0.5,
  at_risk: 0,
  omitted: 0,
};

function emptyBuckets<K extends string>(keys: readonly K[]): Record<K, Bucket> {
  return Object.fromEntries(keys.map((k) => [k, { count: 0, acv: 0 }])) as Record<K, Bucket>;
}

function addTo(bucket: Bucket, acv: number): void {
  bucket.count += 1;
  bucket.acv += acv;
}

/** Probability-weighted ACV of one renewal: closed won 100%, closed lost 0%, else by category. */
export function expectedAcvOf(renewal: Renewal): number {
  if (renewal.stage === "closed_won") return renewal.currentAcv;
  if (renewal.stage === "closed_lost") return 0;
  return renewal.currentAcv * FORECAST_WEIGHT[renewal.forecast];
}

/**
 * Renewal forecast for renewals dated within [today, today + windowDays], excluding churned
 * partners. Closed-lost renewals count in the totals but add nothing to expected ACV or uplift.
 */
export function computeForecast(
  renewals: Renewal[],
  partners: Partner[],
  today: string,
  windowDays = 120,
): ForecastSummary {
  const churned = new Set(partners.filter((p) => p.status === "churned").map((p) => p.id));
  const end = addDays(today, windowDays);
  const total: Bucket = { count: 0, acv: 0 };
  const byCategory = emptyBuckets<ForecastCategory>(forecastCategories);
  const byStage = emptyBuckets<RenewalStage>(renewalStages);
  let expectedAcv = 0;
  let upliftAcv = 0;
  for (const r of renewals) {
    if (churned.has(r.partnerId) || r.renewalDate < today || r.renewalDate > end) continue;
    addTo(total, r.currentAcv);
    addTo(byCategory[r.forecast], r.currentAcv);
    addTo(byStage[r.stage], r.currentAcv);
    expectedAcv += expectedAcvOf(r);
    if (r.proposedAcv !== null && r.stage !== "closed_lost")
      upliftAcv += r.proposedAcv - r.currentAcv;
  }
  return {
    windowDays,
    total,
    byCategory,
    byStage,
    expectedAcv,
    expectedRenewalRate: total.acv === 0 ? 0 : expectedAcv / total.acv,
    upliftAcv,
  };
}
