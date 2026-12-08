import { daysBetween } from "@/lib/as-of";
import type { DailyMetric, Escalation, Note, Partner, Severity } from "@/lib/types";
import { clean, formatAbsPct, formatDay, formatPct, formatUsd, pluralize } from "./format";
import type { Alert, AlertRule } from "./types";
import { lastDays, spendTrend, weightedDeclineRate } from "./windows";

export interface AlertInput {
  partner: Partner;
  metrics: DailyMetric[];
  escalations: Escalation[];
  notes: Note[];
  asOf: string;
}

const SEVERITY_RANK: Record<Severity, number> = { high: 0, med: 1, low: 2 };

/** Days without a note before NO_RECENT_CONTACT fires. */
const CONTACT_DAYS = 45;

function alert(
  partner: Partner,
  rule: AlertRule,
  severity: Severity,
  title: string,
  message: string,
  evidence: Alert["evidence"],
): Alert {
  return {
    id: `${partner.id}:${rule}`,
    partnerId: partner.id,
    rule,
    severity,
    title,
    message,
    evidence,
  };
}

function spendDrop({ partner, metrics, asOf }: AlertInput): Alert | null {
  const t = spendTrend(metrics, asOf);
  if (clean(t.change) > -0.3) return null;
  return alert(
    partner,
    "SPEND_DROP",
    "high",
    `Spend down ${Math.round(-t.change * 100)}%`,
    `Card spend fell ${formatAbsPct(t.change)} to ${formatUsd(t.last30)} in the last 30 days, from ${formatUsd(t.previous30)} in the previous 30 days.`,
    { last30: t.last30, previous30: t.previous30, change: t.change },
  );
}

function declineRate({ partner, metrics, asOf }: AlertInput): Alert | null {
  const rate = weightedDeclineRate(metrics, asOf, 30);
  if (clean(rate) <= 0.05) return null;
  const transactions = lastDays(metrics, asOf, 30).reduce((sum, m) => sum + m.transactions, 0);
  return alert(
    partner,
    "DECLINE_RATE",
    clean(rate) > 0.08 ? "high" : "med",
    `Decline rate ${formatPct(rate)}`,
    `${formatPct(rate)} of ${transactions.toLocaleString("en-US")} transactions were declined in the last 30 days, above the 5.0% threshold.`,
    { declineRate30d: rate, transactions30d: transactions, threshold: 0.05 },
  );
}

function renewalWithEscalations({ partner, escalations, asOf }: AlertInput): Alert | null {
  const days = daysBetween(asOf, partner.renewalDate);
  const open = escalations.filter((e) => e.resolvedAt === null);
  if (days < 0 || days > 60 || open.length === 0) return null;
  const openHigh = open.filter((e) => e.severity === "high").length;
  const when = days === 0 ? "today" : `in ${pluralize(days, "day")}`;
  const verb = open.length === 1 ? "is" : "are";
  const highClause =
    openHigh === 0
      ? ""
      : open.length === 1
        ? ", rated high severity"
        : `, ${openHigh} of them high severity`;
  return alert(
    partner,
    "RENEWAL_WITH_ESCALATIONS",
    "high",
    `Renewal ${when} with ${pluralize(open.length, "open escalation")}`,
    `The contract renews ${when} (${formatDay(partner.renewalDate)}) while ${pluralize(open.length, "escalation")} ${verb} still open${highClause}.`,
    {
      daysToRenewal: days,
      renewalDate: partner.renewalDate,
      openEscalations: open.length,
      openHighSeverity: openHigh,
    },
  );
}

function noRecentContact({ partner, notes, asOf }: AlertInput): Alert | null {
  let latest: Note | undefined;
  for (const n of notes) {
    if (latest === undefined || Date.parse(n.createdAt) > Date.parse(latest.createdAt)) latest = n;
  }
  if (latest === undefined) {
    return alert(
      partner,
      "NO_RECENT_CONTACT",
      "low",
      "No contact logged",
      `No calls, QBRs, emails or other notes have been logged for ${partner.name}.`,
      { lastContact: "never", threshold: CONTACT_DAYS },
    );
  }
  const days = daysBetween(latest.createdAt, asOf);
  if (days <= CONTACT_DAYS) return null;
  const lastContact = latest.createdAt.slice(0, 10);
  return alert(
    partner,
    "NO_RECENT_CONTACT",
    "low",
    `No contact in ${days} days`,
    `The last logged contact with ${partner.name} was ${days} days ago (${formatDay(lastContact)}), more than the ${CONTACT_DAYS}-day limit.`,
    { lastContact, daysSinceContact: days, threshold: CONTACT_DAYS },
  );
}

const RULES = [spendDrop, declineRate, renewalWithEscalations, noRecentContact];

/** Churn alerts for one partner, sorted high → med → low (rule order within a severity). */
export function computeAlerts(input: AlertInput): Alert[] {
  return RULES.map((rule) => rule(input))
    .filter((a): a is Alert => a !== null)
    .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
}
