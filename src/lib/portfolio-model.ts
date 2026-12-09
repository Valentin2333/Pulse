import {
  type Alert,
  activeCardTrend,
  computeAlerts,
  computeExpansionSuggestions,
  computeHealthScore,
  computeRetention,
  computeRiskLevel,
  type ExpansionSuggestion,
  type HealthScore,
  type PartnerRetention,
  percentile,
  type RetentionSummary,
  type RiskLevel,
  spendTrend,
  type TrendSummary,
} from "@/lib/analytics";
import { daysBetween } from "@/lib/as-of";
import type {
  DailyMetric,
  Escalation,
  Note,
  Partner,
  Renewal,
  RevenueMonthly,
  TeamMember,
} from "@/lib/types";

/** Pure portfolio computation (no data access), shared by `getPortfolio` and tests. */

/** Everything the UI needs about one partner, computed as of AS_OF. */
export interface PartnerSummary {
  partner: Partner;
  /** Account manager; undefined only if the owner was removed. */
  owner: TeamMember | undefined;
  renewal: Renewal | null;
  health: HealthScore;
  alerts: Alert[];
  suggestions: ExpansionSuggestion[];
  retention: PartnerRetention | undefined;
  risk: RiskLevel;
  spend: TrendSummary;
  activeCards: TrendSummary;
  daysToRenewal: number;
  openEscalations: number;
}

export interface PortfolioKpis {
  totalSpend30d: number;
  totalSpendPrev30d: number;
  activeCards: number;
  activeCardsPrev: number;
  retention: RetentionSummary;
  partnersAtRisk: number;
  activeAlerts: number;
}

export interface Portfolio {
  asOf: string;
  team: TeamMember[];
  renewals: Renewal[];
  kpis: PortfolioKpis;
  partners: PartnerSummary[];
}

/** Raw records the portfolio is computed from. */
export interface PortfolioInput {
  team: TeamMember[];
  partners: Partner[];
  /** At least the last 90 days (trends need 60, funding mix 90). */
  metrics: DailyMetric[];
  escalations: Escalation[];
  notes: Note[];
  revenue: RevenueMonthly[];
  renewals: Renewal[];
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = map.get(k);
    if (list) list.push(item);
    else map.set(k, [item]);
  }
  return map;
}

/** Computes the whole portfolio as of `asOf`. */
export function computePortfolio(input: PortfolioInput, asOf: string): Portfolio {
  const { team, partners, metrics, escalations, notes, revenue, renewals } = input;
  const teamById = new Map(team.map((m) => [m.id, m]));
  const renewalBy = new Map(renewals.map((r) => [r.partnerId, r]));

  const metricsBy = groupBy(metrics, (m) => m.partnerId);
  const escalationsBy = groupBy(escalations, (e) => e.partnerId);
  const notesBy = groupBy(notes, (n) => n.partnerId);
  const retention = computeRetention(partners, revenue, asOf);
  const retentionBy = new Map(retention.perPartner.map((r) => [r.partnerId, r]));

  const live = partners.filter((p) => p.status !== "churned");
  const portfolioSpendP75 = percentile(
    live.map((p) => spendTrend(metricsBy.get(p.id) ?? [], asOf).last30),
    0.75,
  );

  const summaries = partners.map((partner): PartnerSummary => {
    const pMetrics = metricsBy.get(partner.id) ?? [];
    const pEscalations = escalationsBy.get(partner.id) ?? [];
    const pNotes = notesBy.get(partner.id) ?? [];
    const health = computeHealthScore({
      partner,
      metrics: pMetrics,
      escalations: pEscalations,
      asOf: asOf,
    });
    const churned = partner.status === "churned";
    const alerts = churned
      ? []
      : computeAlerts({
          partner,
          metrics: pMetrics,
          escalations: pEscalations,
          notes: pNotes,
          asOf: asOf,
        });
    const suggestions = churned
      ? []
      : computeExpansionSuggestions({
          partner,
          metrics: pMetrics,
          health,
          portfolioSpendP75,
          asOf: asOf,
        });
    return {
      partner,
      owner: teamById.get(partner.ownerId),
      renewal: renewalBy.get(partner.id) ?? null,
      health,
      alerts,
      suggestions,
      retention: retentionBy.get(partner.id),
      risk: computeRiskLevel(health, alerts),
      spend: spendTrend(pMetrics, asOf),
      activeCards: activeCardTrend(pMetrics, asOf),
      daysToRenewal: daysBetween(asOf, partner.renewalDate),
      openEscalations: pEscalations.filter((e) => e.resolvedAt === null).length,
    };
  });

  const active = summaries.filter((s) => s.partner.status !== "churned");
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

  return {
    asOf: asOf,
    team,
    renewals,
    partners: summaries,
    kpis: {
      totalSpend30d: sum(active.map((s) => s.spend.last30)),
      totalSpendPrev30d: sum(active.map((s) => s.spend.previous30)),
      activeCards: Math.round(sum(active.map((s) => s.activeCards.last30))),
      activeCardsPrev: Math.round(sum(active.map((s) => s.activeCards.previous30))),
      retention: retention.overall,
      partnersAtRisk: active.filter((s) => s.health.band === "red" || s.risk === "high").length,
      activeAlerts: sum(active.map((s) => s.alerts.length)),
    },
  };
}
