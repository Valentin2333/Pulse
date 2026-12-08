import { addDays } from "@/lib/as-of";
import type { DailyMetric } from "@/lib/types";
import type { TrendSummary } from "./types";

/** Metrics dated within `from`…`to` (inclusive ISO dates). */
export function metricsBetween(metrics: DailyMetric[], from: string, to: string): DailyMetric[] {
  return metrics.filter((m) => m.date >= from && m.date <= to);
}

/** Metrics in the `days`-day window ending on asOf (asOf−(days−1)…asOf). */
export function lastDays(metrics: DailyMetric[], asOf: string, days: number): DailyMetric[] {
  return metricsBetween(metrics, addDays(asOf, -(days - 1)), asOf);
}

function trend(last30: number, previous30: number): TrendSummary {
  return { last30, previous30, change: previous30 === 0 ? 0 : (last30 - previous30) / previous30 };
}

function windows(metrics: DailyMetric[], asOf: string): [DailyMetric[], DailyMetric[]] {
  return [
    metricsBetween(metrics, addDays(asOf, -29), asOf),
    metricsBetween(metrics, addDays(asOf, -59), addDays(asOf, -30)),
  ];
}

const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);
const avg = (values: number[]): number => (values.length === 0 ? 0 : sum(values) / values.length);

/** Sum of card spend: last 30 days (asOf−29…asOf) vs previous 30 (asOf−59…asOf−30). */
export function spendTrend(metrics: DailyMetric[], asOf: string): TrendSummary {
  const [last, prev] = windows(metrics, asOf);
  return trend(sum(last.map((m) => m.cardSpendUsd)), sum(prev.map((m) => m.cardSpendUsd)));
}

/** Average active cards: last 30 days vs previous 30. */
export function activeCardTrend(metrics: DailyMetric[], asOf: string): TrendSummary {
  const [last, prev] = windows(metrics, asOf);
  return trend(avg(last.map((m) => m.activeCards)), avg(prev.map((m) => m.activeCards)));
}

/** Transaction-weighted decline rate over the last `days` days ending asOf. */
export function weightedDeclineRate(metrics: DailyMetric[], asOf: string, days = 30): number {
  const window = lastDays(metrics, asOf, days);
  const transactions = sum(window.map((m) => m.transactions));
  if (transactions === 0) return 0;
  return sum(window.map((m) => m.declineRate * m.transactions)) / transactions;
}

/** p-th percentile (0–1) with linear interpolation; 0 for an empty list. */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.min(Math.max(p, 0), 1) * (sorted.length - 1);
  const lower = Math.floor(rank);
  const upper = Math.ceil(rank);
  const lo = sorted[lower] ?? 0;
  const hi = sorted[upper] ?? lo;
  return lo + (hi - lo) * (rank - lower);
}
