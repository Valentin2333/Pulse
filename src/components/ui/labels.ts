import type { AlertRule, HealthBand, RiskLevel, SuggestionKind } from "@/lib/analytics/types";
import type { NoteType, PartnerStatus, PartnerType, Plan, Severity } from "@/lib/types";

export type Tone = "good" | "warn" | "crit" | "neutral" | "accent";

export const bandLabel: Record<HealthBand, string> = {
  green: "Healthy",
  amber: "Watch",
  red: "At risk",
};

export const bandTone: Record<HealthBand, Tone> = { green: "good", amber: "warn", red: "crit" };

export const riskLabel: Record<RiskLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const riskTone: Record<RiskLevel, Tone> = { low: "good", medium: "warn", high: "crit" };

export const severityLabel: Record<Severity, string> = { low: "Low", med: "Medium", high: "High" };

export const severityTone: Record<Severity, Tone> = { low: "neutral", med: "warn", high: "crit" };

export const severityRank: Record<Severity, number> = { high: 0, med: 1, low: 2 };

export const ruleLabel: Record<AlertRule, string> = {
  SPEND_DROP: "Spend drop",
  DECLINE_RATE: "Decline rate",
  RENEWAL_WITH_ESCALATIONS: "Renewal + escalations",
  NO_RECENT_CONTACT: "No recent contact",
};

export const suggestionLabel: Record<SuggestionKind, string> = {
  NEW_REGION: "New region",
  PHYSICAL_CARDS: "Physical cards",
  PLAN_UPGRADE: "Plan upgrade",
  FUNDING_DIVERSIFICATION: "Funding diversification",
};

export const typeLabel: Record<PartnerType, string> = {
  neobank: "Neobank",
  fintech: "Fintech",
  wallet: "Wallet",
  marketplace: "Marketplace",
};

export const planLabel: Record<Plan, string> = {
  starter: "Starter",
  growth: "Growth",
  enterprise: "Enterprise",
};

export const statusLabel: Record<PartnerStatus, string> = {
  onboarding: "Onboarding",
  live: "Live",
  paused: "Paused",
  churned: "Churned",
};

export const statusTone: Record<PartnerStatus, Tone> = {
  onboarding: "accent",
  live: "good",
  paused: "warn",
  churned: "neutral",
};

export const noteTypeLabel: Record<NoteType, string> = {
  call: "Call",
  QBR: "QBR",
  email: "Email",
  escalation: "Escalation",
};
