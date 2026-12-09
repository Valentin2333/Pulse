import { addDays } from "@/lib/as-of";
import {
  formatCurrencyCompact,
  formatDate,
  formatMonthYear,
  formatNumber,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import type { DailyMetric, FundingAsset } from "@/lib/types";

export interface DailyPoint {
  date: string;
  spend: number;
  /** 7-day trailing average of spend; null for the first 6 days. */
  spend7: number | null;
  activeCards: number;
  /** 7-day trailing, transaction-weighted decline rate (fraction); null with no transactions. */
  decline7: number | null;
}

export type MonthlyFunding = { month: string } & Record<FundingAsset, number>;

export interface MonthlyRow {
  month: string;
  spend: number;
  avgActiveCards: number;
  declineRate: number;
  funding: Record<FundingAsset, number>;
}

export interface ChartData {
  daily: DailyPoint[];
  funding: MonthlyFunding[];
  monthly: MonthlyRow[];
  /** Month starts inside the window, used as x-axis ticks. */
  monthTicks: string[];
  summaries: { spend: string; cards: string; decline: string; funding: string };
}

const ASSETS: FundingAsset[] = ["USDC", "EURC", "USDT"];

function weightedDecline(rows: DailyMetric[]): number {
  let txns = 0;
  let declined = 0;
  for (const r of rows) {
    txns += r.transactions;
    declined += r.declineRate * r.transactions;
  }
  return txns === 0 ? 0 : declined / txns;
}

/** Last 12 months of daily metrics shaped for the charts, plus text summaries for screen readers. */
export function buildChartData(metrics: DailyMetric[], asOf: string): ChartData {
  const from = addDays(asOf, -364);
  const window = metrics
    .filter((m) => m.date >= from && m.date <= asOf)
    .sort((a, b) => a.date.localeCompare(b.date));

  const daily: DailyPoint[] = window.map((m, i) => {
    const slice = window.slice(Math.max(0, i - 6), i + 1);
    const spend7 =
      slice.length < 7 ? null : slice.reduce((sum, d) => sum + d.cardSpendUsd, 0) / slice.length;
    return {
      date: m.date,
      spend: m.cardSpendUsd,
      spend7,
      activeCards: m.activeCards,
      decline7: slice.some((d) => d.transactions > 0) ? weightedDecline(slice) : null,
    };
  });

  const byMonth = new Map<string, DailyMetric[]>();
  for (const m of window) {
    const key = `${m.date.slice(0, 7)}-01`;
    const list = byMonth.get(key);
    if (list) list.push(m);
    else byMonth.set(key, [m]);
  }

  const monthly: MonthlyRow[] = [...byMonth.entries()].map(([month, rows]) => {
    const funding: Record<FundingAsset, number> = { USDC: 0, EURC: 0, USDT: 0 };
    for (const r of rows) funding[r.fundingAsset] += r.stablecoinFundingUsd;
    return {
      month,
      spend: rows.reduce((s, r) => s + r.cardSpendUsd, 0),
      avgActiveCards: rows.reduce((s, r) => s + r.activeCards, 0) / rows.length,
      declineRate: weightedDecline(rows),
      funding,
    };
  });

  const funding: MonthlyFunding[] = monthly.map((m) => ({ month: m.month, ...m.funding }));
  const monthTicks = monthly.map((m) => m.month).filter((m) => m >= (window[0]?.date ?? m));

  // Text summaries (also the chart's accessible description).
  const last30 = window.filter((m) => m.date > addDays(asOf, -30));
  const prev30 = window.filter((m) => m.date > addDays(asOf, -60) && m.date <= addDays(asOf, -30));
  const sumSpend = (rows: DailyMetric[]) => rows.reduce((s, r) => s + r.cardSpendUsd, 0);
  const spendLast = sumSpend(last30);
  const spendPrev = sumSpend(prev30);
  const peak = window.reduce<DailyMetric | undefined>(
    (best, m) => (best === undefined || m.cardSpendUsd > best.cardSpendUsd ? m : best),
    undefined,
  );
  const first = window[0];
  const last = window.at(-1);
  const declineLast = weightedDecline(last30);
  const daysOver = daily.filter((d) => (d.decline7 ?? 0) > 0.05).length;
  const fundingTotals = ASSETS.map((a) => ({
    asset: a,
    total: monthly.reduce((s, m) => s + m.funding[a], 0),
  })).filter((f) => f.total > 0);
  const fundingAll = fundingTotals.reduce((s, f) => s + f.total, 0);

  const summaries = {
    spend:
      window.length === 0
        ? "No spend data."
        : `Card spend over the last 12 months. Last 30 days ${formatCurrencyCompact(spendLast)}, ${formatSignedPercent(
            spendPrev === 0 ? 0 : (spendLast - spendPrev) / spendPrev,
          )} vs the previous 30 days.${
            peak
              ? ` Peak day ${formatCurrencyCompact(peak.cardSpendUsd)} on ${formatDate(peak.date)}.`
              : ""
          }`,
    cards:
      first && last
        ? `Active cards went from ${formatNumber(first.activeCards)} on ${formatDate(first.date)} to ${formatNumber(
            last.activeCards,
          )} on ${formatDate(last.date)}.`
        : "No active card data.",
    decline: `Transaction-weighted decline rate, 7-day rolling. Last 30 days ${formatPercent(
      declineLast,
    )} against a 5% threshold; above the threshold on ${daysOver} of ${daily.length} days.`,
    funding:
      fundingAll === 0
        ? "No stablecoin funding in the last 12 months."
        : `Stablecoin funding by month, stacked by asset. 12-month total ${formatCurrencyCompact(
            fundingAll,
          )}: ${fundingTotals
            .map((f) => `${f.asset} ${formatPercent(f.total / fundingAll)}`)
            .join(", ")}. Latest month ${formatMonthYear(monthly.at(-1)?.month ?? asOf)}.`,
  };

  return { daily, funding, monthly, monthTicks, summaries };
}
