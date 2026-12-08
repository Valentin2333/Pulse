import { daysBetween } from "@/lib/as-of";
import type { DailyMetric, Escalation, Partner } from "@/lib/types";
import { clean, formatAbsPct, formatPct, formatSignedPct, pluralize } from "./format";
import type { HealthBand, HealthComponent, HealthScore, TrendSummary } from "./types";
import { activeCardTrend, spendTrend, weightedDeclineRate } from "./windows";

export interface HealthInput {
  partner: Partner;
  /** This partner's daily metrics (any order). */
  metrics: DailyMetric[];
  /** This partner's escalations. */
  escalations: Escalation[];
  asOf: string;
}

/** Points for `value` on a linear scale from `zeroAt` (0 pts) to `fullAt` (max pts), clamped. */
export function linearPoints(value: number, zeroAt: number, fullAt: number, max: number): number {
  const fraction = clean((value - zeroAt) / (fullAt - zeroAt));
  return Math.round(Math.min(Math.max(fraction, 0), 1) * max);
}

/** green ≥ 70, amber 40–69, red < 40. */
export function healthBand(score: number): HealthBand {
  if (score >= 70) return "green";
  if (score >= 40) return "amber";
  return "red";
}

function trendReason(subject: string, t: TrendSummary): string {
  if (t.previous30 === 0) return `${subject} had no baseline in the previous 30 days`;
  if (t.change === 0) return `${subject} was flat vs the previous 30 days`;
  const verb = t.change > 0 ? "rose" : "fell";
  return `${subject} ${verb} ${formatAbsPct(t.change)} vs the previous 30 days`;
}

function spendComponent(t: TrendSummary): HealthComponent {
  return {
    key: "spendTrend",
    label: "30-day spend trend",
    value: t.change,
    displayValue: formatSignedPct(t.change),
    points: linearPoints(t.change, -0.3, 0.1, 30),
    maxPoints: 30,
    reason: trendReason("Spend", t),
  };
}

function cardComponent(t: TrendSummary): HealthComponent {
  return {
    key: "cardTrend",
    label: "Active-card trend",
    value: t.change,
    displayValue: formatSignedPct(t.change),
    points: linearPoints(t.change, -0.2, 0.05, 20),
    maxPoints: 20,
    reason: trendReason("Average active cards", t),
  };
}

function declineComponent(rate: number): HealthComponent {
  return {
    key: "declineRate",
    label: "Decline rate (30d)",
    value: rate,
    displayValue: formatPct(rate),
    points: linearPoints(rate, 0.08, 0.02, 20),
    maxPoints: 20,
    reason: `${formatPct(rate)} of transactions were declined in the last 30 days`,
  };
}

function escalationComponent(open: number): HealthComponent {
  const points = open === 0 ? 15 : open === 1 ? 7 : 0;
  return {
    key: "highSevEscalations",
    label: "Open high-severity escalations",
    value: open,
    displayValue: `${open} open`,
    points,
    maxPoints: 15,
    reason:
      open === 0
        ? "No open high-severity escalations"
        : `${pluralize(open, "high-severity escalation")} still open`,
  };
}

function renewalComponent(days: number): HealthComponent {
  let displayValue = pluralize(days, "day");
  let reason = `Renewal is ${pluralize(days, "day")} away`;
  if (days === 0) reason = "Renewal is due today";
  if (days < 0) {
    displayValue = `${pluralize(-days, "day")} overdue`;
    reason = `Renewal date passed ${pluralize(-days, "day")} ago`;
  }
  return {
    key: "renewal",
    label: "Days to renewal",
    value: days,
    displayValue,
    points: days < 0 ? 0 : linearPoints(days, 30, 120, 15),
    maxPoints: 15,
    reason,
  };
}

/** 0–100 health score; the score is always the sum of the component points. */
export function computeHealthScore(input: HealthInput): HealthScore {
  const { partner, metrics, escalations, asOf } = input;
  const openHigh = escalations.filter((e) => e.resolvedAt === null && e.severity === "high").length;
  const components = [
    spendComponent(spendTrend(metrics, asOf)),
    cardComponent(activeCardTrend(metrics, asOf)),
    declineComponent(weightedDeclineRate(metrics, asOf, 30)),
    escalationComponent(openHigh),
    renewalComponent(daysBetween(asOf, partner.renewalDate)),
  ];
  const score = components.reduce((total, c) => total + c.points, 0);
  return { score, band: healthBand(score), components };
}
