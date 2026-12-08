import type { Severity } from "@/lib/types";

export type HealthBand = "green" | "amber" | "red";

export type HealthComponentKey =
  | "spendTrend"
  | "cardTrend"
  | "declineRate"
  | "highSevEscalations"
  | "renewal";

export interface HealthComponent {
  key: HealthComponentKey;
  /** Human label, e.g. "30-day spend trend". */
  label: string;
  /** Raw input: fraction for trends/rates (−0.12 = −12%), count for escalations, days for renewal. */
  value: number;
  /** Formatted raw input, e.g. "−12.4%", "1 open", "42 days". */
  displayValue: string;
  points: number;
  maxPoints: number;
  /** One-line explanation, e.g. "Spend fell 12.4% vs the previous 30 days". */
  reason: string;
}

export interface HealthScore {
  /** 0–100, rounded to an integer. */
  score: number;
  band: HealthBand;
  components: HealthComponent[];
}

export type RetentionKind = "expansion" | "contraction" | "churn" | "flat" | "new";

export interface PartnerRetention {
  partnerId: string;
  startRevenue: number;
  endRevenue: number;
  kind: RetentionKind;
  expansion: number;
  contraction: number;
  churn: number;
  /** null for partners not in the start cohort ("new"). */
  nrr: number | null;
  grr: number | null;
}

export interface RetentionSummary {
  /** Month start dates, e.g. "2025-11-01" and "2026-11-01". */
  startMonth: string;
  endMonth: string;
  startRevenue: number;
  /** End-month revenue of the start cohort only. */
  endRevenue: number;
  expansion: number;
  contraction: number;
  churn: number;
  /** Fractions: 1.08 = 108%. */
  nrr: number;
  grr: number;
}

export interface RetentionResult {
  overall: RetentionSummary;
  perPartner: PartnerRetention[];
  /** Partners with no revenue in the start month; excluded from overall NRR/GRR. */
  newPartnerIds: string[];
}

export type AlertRule =
  | "SPEND_DROP"
  | "DECLINE_RATE"
  | "RENEWAL_WITH_ESCALATIONS"
  | "NO_RECENT_CONTACT";

export interface Alert {
  /** Stable id: `${partnerId}:${rule}`. */
  id: string;
  partnerId: string;
  rule: AlertRule;
  severity: Severity;
  /** Short title, e.g. "Spend down 41%". */
  title: string;
  /** One sentence explaining the alert with numbers. */
  message: string;
  /** Raw numbers behind the alert, for display. */
  evidence: Record<string, number | string>;
}

export type SuggestionKind =
  | "NEW_REGION"
  | "PHYSICAL_CARDS"
  | "PLAN_UPGRADE"
  | "FUNDING_DIVERSIFICATION";

export interface ExpansionSuggestion {
  id: string;
  partnerId: string;
  kind: SuggestionKind;
  title: string;
  rationale: string;
  evidence: Record<string, number | string>;
}

export type RiskLevel = "low" | "medium" | "high";

export interface TrendSummary {
  last30: number;
  previous30: number;
  /** (last30 − previous30) / previous30; 0 when previous30 is 0. */
  change: number;
}
