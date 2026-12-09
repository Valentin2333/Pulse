import type { PlaybookProgress, StakeholderGap } from "@/lib/domain/types";
import { formatCurrencyCompact, formatDate, formatDayCount } from "@/lib/format";
import type { PartnerSummary } from "@/lib/portfolio";
import type { Escalation, Severity } from "@/lib/types";
import type { RiskFactor } from "./renewal-tab";

const RANK: Record<Severity, number> = { high: 0, med: 1, low: 2 };
const PRE_PROPOSAL = new Set(["not_started", "discovery"]);

/** Everything that could stop the renewal, most severe first. */
export function renewalRisks(
  summary: PartnerSummary,
  escalations: Escalation[],
  gaps: StakeholderGap[],
  playbook: PlaybookProgress[],
): RiskFactor[] {
  const { health, renewal, daysToRenewal } = summary;
  const risks: RiskFactor[] = summary.alerts.map((a) => ({
    severity: a.severity,
    text: a.message,
  }));
  for (const e of escalations) {
    if (e.resolvedAt !== null || e.severity === "low") continue;
    risks.push({
      severity: e.severity,
      text: `Open ${e.team} escalation since ${formatDate(e.openedAt)}: ${e.summary}`,
    });
  }
  if (health.band === "red") {
    risks.push({ severity: "high", text: `Health is at risk: ${health.score}/100.` });
  } else if (health.band === "amber") {
    risks.push({ severity: "med", text: `Health is on watch: ${health.score}/100.` });
  }
  for (const g of gaps)
    if (g.severity !== "low") risks.push({ severity: g.severity, text: g.message });
  if (renewal !== null) {
    const closed = renewal.stage === "closed_won" || renewal.stage === "closed_lost";
    if (!closed && renewal.forecast === "at_risk") {
      risks.push({
        severity: "high",
        text: `Forecast is at risk with ${formatCurrencyCompact(renewal.currentAcv)} ACV exposed.`,
      });
    }
    if (!closed && daysToRenewal >= 0 && daysToRenewal <= 60 && PRE_PROPOSAL.has(renewal.stage)) {
      risks.push({
        severity: "high",
        text: `Renewal is ${formatDayCount(daysToRenewal)} away and no proposal has been sent.`,
      });
    }
  }
  const overdue = playbook.filter((p) => p.state === "overdue").length;
  if (overdue > 0) {
    risks.push({
      severity: "med",
      text: `${overdue === 1 ? "1 playbook step is" : `${overdue} playbook steps are`} overdue.`,
    });
  }
  const unique = [...new Map(risks.map((r) => [r.text, r])).values()];
  return unique.sort((a, b) => RANK[a.severity] - RANK[b.severity]);
}
