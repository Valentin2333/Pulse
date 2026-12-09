import { addDays } from "@/lib/as-of";
import type { PartnerSummary } from "@/lib/portfolio";
import type { Renewal, Task, TeamMember } from "@/lib/types";
import type { MemberWorkload } from "./types";

/** Renewals due within this many days count toward `renewals90d`. */
export const RENEWAL_HORIZON_DAYS = 90;

/**
 * An account's ACV is "at risk" when its health is red, its risk level is high, or its renewal
 * is forecast at risk (and not already closed won).
 */
export function isAtRisk(summary: PartnerSummary, renewal: Renewal | null): boolean {
  if (summary.health.band === "red" || summary.risk === "high") return true;
  return renewal !== null && renewal.forecast === "at_risk" && renewal.stage !== "closed_won";
}

/** Per-AM book and workload. Churned partners excluded. Sorted like `members`. */
export function teamWorkload(
  members: TeamMember[],
  summaries: PartnerSummary[],
  tasks: Task[],
  renewals: Renewal[],
  today: string,
): MemberWorkload[] {
  const renewalBy = new Map(renewals.map((r) => [r.partnerId, r]));
  const horizon = addDays(today, RENEWAL_HORIZON_DAYS);
  return members.map((member): MemberWorkload => {
    const book = summaries.filter(
      (s) => s.partner.ownerId === member.id && s.partner.status !== "churned",
    );
    const open = tasks.filter((t) => t.ownerId === member.id && t.status === "open");
    let bookAcv = 0;
    let atRiskAcv = 0;
    let renewals90d = 0;
    let renewals90dAcv = 0;
    for (const s of book) {
      const renewal = renewalBy.get(s.partner.id) ?? s.renewal;
      const acv = s.partner.annualContractValue;
      bookAcv += acv;
      if (isAtRisk(s, renewal)) atRiskAcv += acv;
      if (
        renewal !== null &&
        renewal.renewalDate >= today &&
        renewal.renewalDate <= horizon &&
        renewal.stage !== "closed_won" &&
        renewal.stage !== "closed_lost"
      ) {
        renewals90d += 1;
        renewals90dAcv += renewal.currentAcv;
      }
    }
    return {
      memberId: member.id,
      accounts: book.length,
      bookAcv,
      atRiskAcv,
      redAccounts: book.filter((s) => s.health.band === "red").length,
      openTasks: open.length,
      overdueTasks: open.filter((t) => t.dueDate < today).length,
      renewals90d,
      renewals90dAcv,
      activeAlerts: book.reduce((n, s) => n + s.alerts.length, 0),
    };
  });
}
