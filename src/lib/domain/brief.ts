import { daysBetween } from "@/lib/as-of";
import {
  formatCurrencyCompact,
  formatDate,
  formatDayCount,
  formatNumber,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import type { PartnerDetail } from "@/lib/portfolio";
import type { Contact, ForecastCategory, Renewal, RenewalStage, Task } from "@/lib/types";
import { stakeholderGaps } from "./stakeholders";
import type { AccountBrief } from "./types";

export interface BriefInput {
  detail: PartnerDetail;
  contacts: Contact[];
  renewal: Renewal | null;
  tasks: Task[];
  today: string;
}

export const RENEWAL_STAGE_LABEL: Record<RenewalStage, string> = {
  not_started: "Not started",
  discovery: "Discovery",
  proposal: "Proposal",
  negotiation: "Negotiation",
  verbal: "Verbal",
  closed_won: "Closed won",
  closed_lost: "Closed lost",
};

export const FORECAST_LABEL: Record<ForecastCategory, string> = {
  commit: "Commit",
  best_case: "Best case",
  at_risk: "At risk",
  omitted: "Omitted",
};

const PRE_PROPOSAL = new Set<RenewalStage>(["not_started", "discovery"]);
const CLOSED = new Set<RenewalStage>(["closed_won", "closed_lost"]);
/** Trend changes smaller than this are "flat" in the brief. */
const NOTABLE_CHANGE = 0.05;
const MAX_AGENDA = 5;
const MIN_AGENDA = 3;

function renewalPhrase(renewal: Renewal | null, renewalDate: string, acv: number, days: number) {
  const value = formatCurrencyCompact(acv);
  if (renewal?.stage === "closed_won") return `the ${value} renewal is closed won`;
  if (renewal?.stage === "closed_lost") return `the ${value} renewal was lost`;
  const when =
    days < 0
      ? `was due ${formatDayCount(-days)} ago (${formatDate(renewalDate)})`
      : days === 0
        ? "is due today"
        : `is due in ${formatDayCount(days)} (${formatDate(renewalDate)})`;
  const status =
    renewal === null
      ? ""
      : `, ${RENEWAL_STAGE_LABEL[renewal.stage].toLowerCase()} stage, forecast ${FORECAST_LABEL[renewal.forecast].toLowerCase()}`;
  return `the ${value} renewal ${when}${status}`;
}

/** One-page account / QBR brief built only from the account's data. */
/** Drops trailing full stops so quoted text can end a sentence of its own. */
function sentence(text: string): string {
  return text.trim().replace(/\.+$/, "");
}

export function buildAccountBrief(input: BriefInput): AccountBrief {
  const { detail, contacts, renewal, tasks, today } = input;
  const { summary, escalations } = detail;
  const { partner, health, spend, activeCards, alerts, suggestions } = summary;
  const renewalDate = renewal?.renewalDate ?? partner.renewalDate;
  const days = daysBetween(today, renewalDate);
  const acv = renewal?.currentAcv ?? partner.annualContractValue;
  const declineRate = health.components.find((c) => c.key === "declineRate")?.value;
  const renewalOpen = renewal === null || !CLOSED.has(renewal.stage);

  // ---- Headline ----
  const spendClause =
    spend.previous30 === 0
      ? "no spend baseline yet"
      : Math.abs(spend.change) < NOTABLE_CHANGE
        ? "card spend flat over 30 days"
        : `card spend ${spend.change > 0 ? "up" : "down"} ${formatPercent(Math.abs(spend.change))} over 30 days`;
  const headline =
    partner.status === "churned"
      ? `${partner.name} has churned (${formatCurrencyCompact(acv)} ACV, renewal date ${formatDate(renewalDate)}).`
      : `${partner.name} is in ${health.band} health (${health.score}/100) with ${spendClause}; ${renewalPhrase(renewal, renewalDate, acv, days)}.`;

  // ---- KPIs ----
  const kpis: AccountBrief["kpis"] = [
    {
      label: "Card spend (30d)",
      value: formatCurrencyCompact(spend.last30),
      ...(spend.previous30 > 0 ? { change: formatSignedPercent(spend.change) } : {}),
    },
    {
      label: "Active cards",
      value: formatNumber(activeCards.last30),
      ...(activeCards.previous30 > 0 ? { change: formatSignedPercent(activeCards.change) } : {}),
    },
  ];
  if (declineRate !== undefined) {
    kpis.push({ label: "Decline rate (30d)", value: formatPercent(declineRate) });
  }
  kpis.push({ label: "Health score", value: `${health.score}/100`, change: health.band });
  kpis.push({
    label: "ACV",
    value: formatCurrencyCompact(acv),
    ...(renewal?.proposedAcv != null
      ? { change: `Proposed ${formatCurrencyCompact(renewal.proposedAcv)}` }
      : {}),
  });
  kpis.push({
    label: "Renewal",
    value:
      renewal !== null && CLOSED.has(renewal.stage)
        ? RENEWAL_STAGE_LABEL[renewal.stage]
        : days >= 0
          ? `in ${formatDayCount(days)}`
          : `${formatDayCount(-days)} overdue`,
    change: formatDate(renewalDate),
  });

  // ---- Highlights ----
  const highlights: string[] = [];
  if (spend.previous30 > 0 && spend.change >= NOTABLE_CHANGE) {
    highlights.push(
      `Card spend grew ${formatPercent(spend.change)} to ${formatCurrencyCompact(spend.last30)} over the last 30 days.`,
    );
  }
  if (activeCards.previous30 > 0 && activeCards.change >= NOTABLE_CHANGE) {
    highlights.push(
      `Active cards up ${formatPercent(activeCards.change)} to ${formatNumber(activeCards.last30)}.`,
    );
  }
  if (declineRate !== undefined && declineRate > 0 && declineRate <= 0.02) {
    highlights.push(`Decline rate is a healthy ${formatPercent(declineRate)}.`);
  }
  for (const s of suggestions.slice(0, 2))
    highlights.push(`Expansion signal: ${s.title}. ${s.rationale}`);
  const resolved = escalations.filter(
    (e) => e.resolvedAt !== null && daysBetween(e.resolvedAt, today) <= 90,
  );
  if (resolved.length > 0) {
    const latest = [...resolved].sort((a, b) =>
      (b.resolvedAt ?? "").localeCompare(a.resolvedAt ?? ""),
    )[0];
    highlights.push(
      `Resolved ${resolved.length === 1 ? "1 escalation" : `${resolved.length} escalations`} in the last 90 days${latest ? `, most recently "${sentence(latest.summary)}"` : ""}.`,
    );
  }
  const positive = contacts.filter((c) => c.sentiment === "positive");
  if (positive.length > 0) {
    const names = positive.slice(0, 3).map((c) => `${c.name} (${c.title})`);
    highlights.push(`Positive relationship with ${names.join(", ")}.`);
  }
  if (renewal?.proposedAcv != null && renewal.proposedAcv > renewal.currentAcv && renewalOpen) {
    const uplift = (renewal.proposedAcv - renewal.currentAcv) / Math.max(renewal.currentAcv, 1);
    highlights.push(
      `Renewal proposal at ${formatCurrencyCompact(renewal.proposedAcv)}, ${formatSignedPercent(uplift)} on current ACV.`,
    );
  }

  // ---- Risks ----
  const risks: string[] = alerts.map((a) => a.message);
  const openEscalations = escalations
    .filter((e) => e.resolvedAt === null)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt));
  for (const e of openEscalations) {
    risks.push(
      `Open ${e.severity === "med" ? "medium" : e.severity}-severity ${e.team} escalation since ${formatDate(e.openedAt)}: ${sentence(e.summary)}.`,
    );
  }
  const gaps = stakeholderGaps(contacts, today, partner.tier).filter((g) => g.severity !== "low");
  for (const g of gaps) risks.push(g.message);
  if (renewal !== null && renewalOpen && renewal.forecast === "at_risk") {
    risks.push(
      `Renewal forecast is at risk (${RENEWAL_STAGE_LABEL[renewal.stage].toLowerCase()} stage) with ${formatCurrencyCompact(renewal.currentAcv)} ACV exposed.`,
    );
  }
  if (renewalOpen && days >= 0 && days <= 60 && PRE_PROPOSAL.has(renewal?.stage ?? "not_started")) {
    risks.push(`Renewal is ${formatDayCount(days)} away and no proposal has been sent.`);
  }
  const overdue = tasks.filter((t) => t.status === "open" && t.dueDate < today);
  if (overdue.length > 0) {
    risks.push(
      `${overdue.length === 1 ? "1 task is" : `${overdue.length} tasks are`} overdue on this account.`,
    );
  }

  // ---- Agenda ----
  const agenda: string[] = [
    "Review programme performance: card spend, active cards and decline rate vs last quarter.",
  ];
  const latestEscalation = openEscalations[0];
  if (latestEscalation !== undefined) {
    agenda.push(`Agree a resolution date and owner for: ${sentence(latestEscalation.summary)}.`);
  }
  if (alerts.some((a) => a.rule === "SPEND_DROP")) {
    agenda.push(
      `Understand what is behind the ${formatPercent(Math.abs(spend.change))} spend decline and agree a recovery plan.`,
    );
  }
  if (alerts.some((a) => a.rule === "DECLINE_RATE") && declineRate !== undefined) {
    agenda.push(
      `Walk through the top decline reasons (${formatPercent(declineRate)} decline rate) and agree fixes.`,
    );
  }
  if (renewal !== null && renewalOpen && days >= 0 && days <= 120) {
    if (PRE_PROPOSAL.has(renewal.stage)) {
      agenda.push(
        `Confirm the renewal timeline, decision process and signatory ahead of ${formatDate(renewalDate)}.`,
      );
    } else if (renewal.stage === "verbal") {
      agenda.push("Confirm the signature date and any paperwork still needed for the renewal.");
    } else {
      agenda.push(
        renewal.proposedAcv !== null
          ? `Walk through the ${formatCurrencyCompact(renewal.proposedAcv)} renewal proposal and close open terms.`
          : "Close open renewal terms and agree next steps.",
      );
    }
  }
  const firstSuggestion = suggestions[0];
  if (firstSuggestion !== undefined) {
    agenda.push(`Explore expansion: ${firstSuggestion.title.toLowerCase()}.`);
  }
  if (gaps.some((g) => g.kind === "no_exec_sponsor")) {
    agenda.push("Ask for an introduction to an executive sponsor.");
  } else if (gaps.some((g) => g.kind === "single_threaded" || g.kind === "champion_cold")) {
    agenda.push("Broaden the relationship: agree who else should join the next review.");
  }
  for (const filler of [
    "Agree priorities and success metrics for next quarter.",
    "Confirm the date and attendees for the next review.",
  ]) {
    if (agenda.length >= MIN_AGENDA) break;
    agenda.push(filler);
  }

  return { headline, kpis, highlights, risks, agenda: agenda.slice(0, MAX_AGENDA) };
}
