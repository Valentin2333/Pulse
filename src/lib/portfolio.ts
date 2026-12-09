import "server-only";
import { cache } from "react";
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
import { AS_OF, addDays, daysBetween } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import type {
  Contact,
  DailyMetric,
  Escalation,
  Note,
  Partner,
  Renewal,
  Task,
  TeamMember,
} from "@/lib/types";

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

export interface PartnerDetail {
  summary: PartnerSummary;
  /** Full daily history (12 months). */
  metrics: DailyMetric[];
  escalations: Escalation[];
  /** Activity log, newest first. */
  notes: Note[];
  contacts: Contact[];
  /** All tasks on the account (open and done). */
  tasks: Task[];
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

/** Computes the whole portfolio. Cached per request. */
export const getPortfolio = cache(async (): Promise<Portfolio> => {
  const repo = await getRepository();
  // Trends need 60 days and funding mix 90; the partner page loads the full year itself.
  const [team, partners, metrics, escalations, notes, revenue, renewals] = await Promise.all([
    repo.listTeam(),
    repo.listPartners(),
    repo.listDailyMetrics({ from: addDays(AS_OF, -89) }),
    repo.listEscalations(),
    repo.listNotes(),
    repo.listRevenueMonthly(),
    repo.listRenewals(),
  ]);
  const teamById = new Map(team.map((m) => [m.id, m]));
  const renewalBy = new Map(renewals.map((r) => [r.partnerId, r]));

  const metricsBy = groupBy(metrics, (m) => m.partnerId);
  const escalationsBy = groupBy(escalations, (e) => e.partnerId);
  const notesBy = groupBy(notes, (n) => n.partnerId);
  const retention = computeRetention(partners, revenue, AS_OF);
  const retentionBy = new Map(retention.perPartner.map((r) => [r.partnerId, r]));

  const live = partners.filter((p) => p.status !== "churned");
  const portfolioSpendP75 = percentile(
    live.map((p) => spendTrend(metricsBy.get(p.id) ?? [], AS_OF).last30),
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
      asOf: AS_OF,
    });
    const churned = partner.status === "churned";
    const alerts = churned
      ? []
      : computeAlerts({
          partner,
          metrics: pMetrics,
          escalations: pEscalations,
          notes: pNotes,
          asOf: AS_OF,
        });
    const suggestions = churned
      ? []
      : computeExpansionSuggestions({
          partner,
          metrics: pMetrics,
          health,
          portfolioSpendP75,
          asOf: AS_OF,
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
      spend: spendTrend(pMetrics, AS_OF),
      activeCards: activeCardTrend(pMetrics, AS_OF),
      daysToRenewal: daysBetween(AS_OF, partner.renewalDate),
      openEscalations: pEscalations.filter((e) => e.resolvedAt === null).length,
    };
  });

  const active = summaries.filter((s) => s.partner.status !== "churned");
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

  return {
    asOf: AS_OF,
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
});

/** One partner with its raw history. null when the id is unknown. */
export async function getPartnerDetail(id: string): Promise<PartnerDetail | null> {
  const portfolio = await getPortfolio();
  const summary = portfolio.partners.find((s) => s.partner.id === id);
  if (summary === undefined) return null;
  const repo = await getRepository();
  const [metrics, escalations, notes, contacts, tasks] = await Promise.all([
    repo.listDailyMetrics({ partnerId: id }),
    repo.listEscalations(id),
    repo.listNotes(id),
    repo.listContacts(id),
    repo.listTasks({ partnerId: id }),
  ]);
  return { summary, metrics, escalations, notes, contacts, tasks };
}
