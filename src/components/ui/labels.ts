import type { AlertRule, HealthBand, RiskLevel, SuggestionKind } from "@/lib/analytics/types";
import type {
  ConnectorStatus,
  ContactRole,
  ForecastCategory,
  MemberRole,
  NoteType,
  PartnerStatus,
  PartnerType,
  Plan,
  Region,
  RenewalStage,
  Sentiment,
  Severity,
  TaskPriority,
  TaskSource,
  Tier,
} from "@/lib/types";

/**
 * Semantic tone used by Badge, Callout, Progress, Timeline, etc.
 * `good` / `warn` / `crit` are v1 aliases of positive / warning / critical.
 */
export type Tone =
  | "positive"
  | "warning"
  | "critical"
  | "info"
  | "neutral"
  | "accent"
  | "good"
  | "warn"
  | "crit";

/** Canonical tone (aliases resolved). */
export type CanonicalTone = "positive" | "warning" | "critical" | "info" | "neutral" | "accent";

export function canonicalTone(tone: Tone): CanonicalTone {
  if (tone === "good") return "positive";
  if (tone === "warn") return "warning";
  if (tone === "crit") return "critical";
  return tone;
}

export const bandLabel: Record<HealthBand, string> = {
  green: "Healthy",
  amber: "Watch",
  red: "At risk",
};

export const bandTone: Record<HealthBand, CanonicalTone> = {
  green: "positive",
  amber: "warning",
  red: "critical",
};

export const riskLabel: Record<RiskLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const riskTone: Record<RiskLevel, CanonicalTone> = {
  low: "positive",
  medium: "warning",
  high: "critical",
};

export const severityLabel: Record<Severity, string> = { low: "Low", med: "Medium", high: "High" };

export const severityTone: Record<Severity, CanonicalTone> = {
  low: "neutral",
  med: "warning",
  high: "critical",
};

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

export const tierLabel: Record<Tier, string> = {
  strategic: "Strategic",
  core: "Core",
  scale: "Scale",
};

export const regionLabel: Record<Region, string> = {
  EU: "EU",
  UK: "UK",
  US: "US",
  LATAM: "LATAM",
  APAC: "APAC",
};

export const statusLabel: Record<PartnerStatus, string> = {
  onboarding: "Onboarding",
  live: "Live",
  paused: "Paused",
  churned: "Churned",
};

export const statusTone: Record<PartnerStatus, CanonicalTone> = {
  onboarding: "accent",
  live: "positive",
  paused: "warning",
  churned: "neutral",
};

export const noteTypeLabel: Record<NoteType, string> = {
  call: "Call",
  meeting: "Meeting",
  QBR: "QBR",
  email: "Email",
  escalation: "Escalation",
  internal: "Internal note",
};

export const memberRoleLabel: Record<MemberRole, string> = {
  am: "Account Manager",
  lead: "Team Lead",
};

export const contactRoleLabel: Record<ContactRole, string> = {
  champion: "Champion",
  decision_maker: "Decision maker",
  exec_sponsor: "Exec sponsor",
  technical: "Technical",
  finance: "Finance",
  operations: "Operations",
};

export const sentimentLabel: Record<Sentiment, string> = {
  positive: "Positive",
  neutral: "Neutral",
  negative: "Negative",
};

export const sentimentTone: Record<Sentiment, CanonicalTone> = {
  positive: "positive",
  neutral: "neutral",
  negative: "critical",
};

export const stageLabel: Record<RenewalStage, string> = {
  not_started: "Not started",
  discovery: "Discovery",
  proposal: "Proposal",
  negotiation: "Negotiation",
  verbal: "Verbal",
  closed_won: "Closed won",
  closed_lost: "Closed lost",
};

export const stageTone: Record<RenewalStage, CanonicalTone> = {
  not_started: "neutral",
  discovery: "info",
  proposal: "info",
  negotiation: "accent",
  verbal: "accent",
  closed_won: "positive",
  closed_lost: "critical",
};

export const forecastLabel: Record<ForecastCategory, string> = {
  commit: "Commit",
  best_case: "Best case",
  at_risk: "At risk",
  omitted: "Omitted",
};

export const forecastTone: Record<ForecastCategory, CanonicalTone> = {
  commit: "positive",
  best_case: "info",
  at_risk: "critical",
  omitted: "neutral",
};

export const priorityLabel: Record<TaskPriority, string> = {
  low: "Low",
  med: "Medium",
  high: "High",
};

export const priorityTone: Record<TaskPriority, CanonicalTone> = {
  low: "neutral",
  med: "info",
  high: "critical",
};

export const taskSourceLabel: Record<TaskSource, string> = {
  manual: "Manual",
  playbook: "Playbook",
  alert: "From alert",
  import: "Imported",
};

export const connectorStatusLabel: Record<ConnectorStatus, string> = {
  connected: "Connected",
  syncing: "Syncing",
  error: "Error",
  disconnected: "Disconnected",
};

export const connectorStatusTone: Record<ConnectorStatus, CanonicalTone> = {
  connected: "positive",
  syncing: "info",
  error: "critical",
  disconnected: "neutral",
};
