import type { RiskLevel } from "@/lib/analytics/types";
import type { PartnerSummary } from "@/lib/portfolio";
import type { PortfolioParams, SortKey } from "./params";

const riskRank: Record<RiskLevel, number> = { low: 0, medium: 1, high: 2 };

function compareBy(key: SortKey, a: PartnerSummary, b: PartnerSummary): number {
  switch (key) {
    case "name":
      return a.partner.name.localeCompare(b.partner.name);
    case "region":
      return a.partner.region.localeCompare(b.partner.region);
    case "health":
      return a.health.score - b.health.score;
    case "risk":
      return riskRank[a.risk] - riskRank[b.risk];
    case "spend":
      return a.spend.last30 - b.spend.last30;
    case "acv":
      return a.partner.annualContractValue - b.partner.annualContractValue;
    case "renewal":
      return a.daysToRenewal - b.daysToRenewal;
  }
}

/** Applies the URL filters and sort. Churned partners (when shown) always sink to the bottom. */
export function filterAndSort(rows: PartnerSummary[], params: PortfolioParams): PartnerSummary[] {
  const q = params.q.toLowerCase();
  const filtered = rows.filter((row) => {
    const p = row.partner;
    if (params.churned !== "1" && p.status === "churned") return false;
    if (params.band !== "all" && row.health.band !== params.band) return false;
    if (params.type !== "all" && p.type !== params.type) return false;
    if (params.region !== "all" && p.region !== params.region) return false;
    if (q !== "" && !p.name.toLowerCase().includes(q)) return false;
    return true;
  });
  const sign = params.dir === "asc" ? 1 : -1;
  return filtered.sort((a, b) => {
    const churnA = a.partner.status === "churned" ? 1 : 0;
    const churnB = b.partner.status === "churned" ? 1 : 0;
    if (churnA !== churnB) return churnA - churnB;
    const primary = compareBy(params.sort, a, b) * sign;
    return primary !== 0 ? primary : a.partner.name.localeCompare(b.partner.name);
  });
}
