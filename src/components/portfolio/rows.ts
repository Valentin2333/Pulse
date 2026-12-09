import type { HealthBand, RiskLevel } from "@/lib/analytics/types";
import { daysBetween } from "@/lib/as-of";
import type { PartnerSummary } from "@/lib/portfolio";
import type {
  ForecastCategory,
  PartnerStatus,
  PartnerType,
  Region,
  RenewalStage,
  Tier,
} from "@/lib/types";
import { type PortfolioParams, type PortfolioView, type SortKey, sortDirOf, views } from "./params";

/** One partner, flattened and serialisable (table, cards and CSV export). */
export interface PartnerRow {
  id: string;
  name: string;
  type: PartnerType;
  tier: Tier;
  region: Region;
  status: PartnerStatus;
  ownerId: string;
  ownerName: string;
  healthScore: number;
  band: HealthBand;
  risk: RiskLevel;
  spend30: number;
  spendChange: number;
  activeCards: number;
  acv: number;
  renewalDate: string;
  daysToRenewal: number;
  stage: RenewalStage | null;
  forecast: ForecastCategory | null;
  alerts: number;
  topAlert: string | null;
  suggestions: number;
  singleThreaded: boolean;
}

/** Renewals within this many days show in the "Renewing" quick view. */
export const RENEWING_DAYS = 90;

export function toRow(s: PartnerSummary, today: string, singleThreaded: boolean): PartnerRow {
  const renewalDate = s.renewal?.renewalDate ?? s.partner.renewalDate;
  return {
    id: s.partner.id,
    name: s.partner.name,
    type: s.partner.type,
    tier: s.partner.tier,
    region: s.partner.region,
    status: s.partner.status,
    ownerId: s.partner.ownerId,
    ownerName: s.owner?.name ?? "Unassigned",
    healthScore: s.health.score,
    band: s.health.band,
    risk: s.risk,
    spend30: s.spend.last30,
    spendChange: s.spend.change,
    activeCards: Math.round(s.activeCards.last30),
    acv: s.partner.annualContractValue,
    renewalDate,
    daysToRenewal: daysBetween(today, renewalDate),
    stage: s.renewal?.stage ?? null,
    forecast: s.renewal?.forecast ?? null,
    alerts: s.alerts.length,
    topAlert: s.alerts[0]?.title ?? null,
    suggestions: s.suggestions.length,
    singleThreaded,
  };
}

export function needsAttention(row: PartnerRow): boolean {
  return row.status !== "churned" && (row.band === "red" || row.risk === "high");
}

function isOpenRenewal(row: PartnerRow): boolean {
  return row.stage !== "closed_won" && row.stage !== "closed_lost";
}

export function inView(row: PartnerRow, view: PortfolioView): boolean {
  switch (view) {
    case "all":
      return true;
    case "attention":
      return needsAttention(row);
    case "renewing":
      return (
        row.status !== "churned" &&
        isOpenRenewal(row) &&
        row.daysToRenewal >= 0 &&
        row.daysToRenewal <= RENEWING_DAYS
      );
    case "expansion":
      return row.suggestions > 0;
    case "single":
      return row.status !== "churned" && row.singleThreaded;
  }
}

const riskRank: Record<RiskLevel, number> = { low: 0, medium: 1, high: 2 };

function compareBy(key: SortKey, a: PartnerRow, b: PartnerRow): number {
  switch (key) {
    case "name":
      return a.name.localeCompare(b.name);
    case "owner":
      return a.ownerName.localeCompare(b.ownerName);
    case "region":
      return a.region.localeCompare(b.region);
    case "health":
      return a.healthScore - b.healthScore;
    case "risk":
      return riskRank[a.risk] - riskRank[b.risk];
    case "spend":
      return a.spend30 - b.spend30;
    case "acv":
      return a.acv - b.acv;
    case "renewal":
      return a.daysToRenewal - b.daysToRenewal;
    case "alerts":
      return a.alerts - b.alerts;
  }
}

/** Filters except the quick view (used for tab counts). */
function matchesFilters(row: PartnerRow, params: PortfolioParams): boolean {
  if (params.churned !== "1" && row.status === "churned") return false;
  if (params.band !== "all" && row.band !== params.band) return false;
  if (params.tier !== "all" && row.tier !== params.tier) return false;
  if (params.type !== "all" && row.type !== params.type) return false;
  if (params.region !== "all" && row.region !== params.region) return false;
  if (params.owner !== "all" && row.ownerId !== params.owner) return false;
  const q = params.q.toLowerCase();
  if (q !== "" && !row.name.toLowerCase().includes(q)) return false;
  return true;
}

/** Quick-view counts with the current filters applied. */
export function viewCounts(rows: PartnerRow[], params: PortfolioParams) {
  const filtered = rows.filter((r) => matchesFilters(r, params));
  return Object.fromEntries(
    views.map((v) => [v, filtered.filter((r) => inView(r, v)).length]),
  ) as Record<PortfolioView, number>;
}

/** Applies view, filters and sort. Churned partners (when shown) always sink to the bottom. */
export function filterAndSort(rows: PartnerRow[], params: PortfolioParams): PartnerRow[] {
  const sign = sortDirOf(params) === "asc" ? 1 : -1;
  return rows
    .filter((r) => matchesFilters(r, params) && inView(r, params.view))
    .sort((a, b) => {
      const churnA = a.status === "churned" ? 1 : 0;
      const churnB = b.status === "churned" ? 1 : 0;
      if (churnA !== churnB) return churnA - churnB;
      const primary = compareBy(params.sort, a, b) * sign;
      return primary !== 0 ? primary : a.name.localeCompare(b.name);
    });
}
