import { addDays, addMonths, monthStart } from "@/lib/as-of";
import type { Partner, RevenueMonthly } from "@/lib/types";
import type { PartnerRetention, RetentionResult } from "./types";

/** Latest full month: asOf's month if asOf is its last day, else the month before. */
export function latestFullMonth(asOf: string): string {
  const current = monthStart(asOf);
  return monthStart(addDays(asOf, 1)) !== current ? current : addMonths(current, -1);
}

function partnerRetention(partner: Partner, start: number, end: number): PartnerRetention {
  const base = {
    partnerId: partner.id,
    startRevenue: start,
    expansion: 0,
    contraction: 0,
    churn: 0,
  };
  if (start <= 0) {
    return { ...base, startRevenue: 0, endRevenue: end, kind: "new", nrr: null, grr: null };
  }
  if (end <= 0 || partner.status === "churned") {
    return { ...base, endRevenue: 0, kind: "churn", churn: start, nrr: 0, grr: 0 };
  }
  if (end > start) {
    return {
      ...base,
      endRevenue: end,
      kind: "expansion",
      expansion: end - start,
      nrr: end / start,
      grr: 1,
    };
  }
  if (end < start) {
    const contraction = start - end;
    const ratio = (start - contraction) / start;
    return { ...base, endRevenue: end, kind: "contraction", contraction, nrr: ratio, grr: ratio };
  }
  return { ...base, endRevenue: end, kind: "flat", nrr: 1, grr: 1 };
}

/** Trailing-12-month NRR and GRR per partner and for the portfolio. */
export function computeRetention(
  partners: Partner[],
  revenue: RevenueMonthly[],
  asOf: string,
): RetentionResult {
  const endMonth = latestFullMonth(asOf);
  const startMonth = addMonths(endMonth, -12);
  const revenueBy = new Map<string, number>();
  for (const r of revenue) {
    const month = monthStart(r.month);
    if (month !== startMonth && month !== endMonth) continue;
    const key = `${r.partnerId}|${month}`;
    revenueBy.set(key, (revenueBy.get(key) ?? 0) + r.revenueUsd);
  }
  const rev = (id: string, month: string) => revenueBy.get(`${id}|${month}`) ?? 0;

  const perPartner = partners.map((p) =>
    partnerRetention(p, rev(p.id, startMonth), rev(p.id, endMonth)),
  );
  const cohort = perPartner.filter((r) => r.kind !== "new");
  const total = (pick: (r: PartnerRetention) => number) =>
    cohort.reduce((sum, r) => sum + pick(r), 0);
  const startRevenue = total((r) => r.startRevenue);
  const expansion = total((r) => r.expansion);
  const contraction = total((r) => r.contraction);
  const churn = total((r) => r.churn);

  return {
    overall: {
      startMonth,
      endMonth,
      startRevenue,
      endRevenue: total((r) => r.endRevenue),
      expansion,
      contraction,
      churn,
      nrr: startRevenue === 0 ? 0 : (startRevenue + expansion - contraction - churn) / startRevenue,
      grr: startRevenue === 0 ? 0 : (startRevenue - contraction - churn) / startRevenue,
    },
    perPartner,
    newPartnerIds: perPartner.filter((r) => r.kind === "new").map((r) => r.partnerId),
  };
}
