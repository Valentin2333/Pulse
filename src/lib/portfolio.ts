import "server-only";
import { cache } from "react";
import { AS_OF, addDays } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import type { Contact, DailyMetric, Escalation, Note, Task } from "@/lib/types";
import { computePortfolio, type PartnerSummary, type Portfolio } from "./portfolio-model";

export type { PartnerSummary, Portfolio, PortfolioKpis } from "./portfolio-model";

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
  return computePortfolio(
    { team, partners, metrics, escalations, notes, revenue, renewals },
    AS_OF,
  );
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
