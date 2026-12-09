import type {
  ContactRole,
  ForecastCategory,
  ImportError,
  ImportKind,
  RenewalStage,
  Severity,
  TaskPriority,
} from "@/lib/types";

// ---- Renewal playbook ----

export type PlaybookStepKey = "T-120" | "T-90" | "T-60" | "T-30" | "T-14";

export interface PlaybookStep {
  key: PlaybookStepKey;
  /** Days before the renewal date the step is due. */
  daysBefore: number;
  title: string;
  /** What "done" looks like, shown as the task description. */
  description: string;
  priority: TaskPriority;
}

export type PlaybookStepState = "done" | "open" | "overdue" | "upcoming" | "not_needed";

export interface PlaybookProgress {
  step: PlaybookStep;
  dueDate: string;
  state: PlaybookStepState;
  /** Task created for this step, if any. */
  taskId: string | null;
}

// ---- My Day queue ----

export type QueueItemKind =
  | "task_overdue"
  | "task_due"
  | "reminder"
  | "alert"
  | "renewal_milestone"
  | "stakeholder_gap";

export interface QueueItem {
  /** Stable id, e.g. `task:<id>`, `alert:<alertId>`. */
  id: string;
  kind: QueueItemKind;
  partnerId: string | null;
  title: string;
  /** Why it is in the queue, e.g. "Overdue by 3 days · Strategic account · $360K ACV". */
  reason: string;
  /** Higher = more urgent. Used for ordering only. */
  score: number;
  severity: Severity;
  dueDate: string | null;
  taskId: string | null;
  alertId: string | null;
}

// ---- Renewal forecast ----

export interface Bucket {
  count: number;
  acv: number;
}

export interface ForecastSummary {
  /** Renewals with renewalDate in [today, today + windowDays], excluding churned partners. */
  windowDays: number;
  total: Bucket;
  byCategory: Record<ForecastCategory, Bucket>;
  byStage: Record<RenewalStage, Bucket>;
  /** Expected retained ACV: commit 100% + best case 50% + closed won 100% (at risk / omitted 0%). */
  expectedAcv: number;
  /** expectedAcv / total.acv; 0 when total is 0. */
  expectedRenewalRate: number;
  /** Proposed − current ACV across renewals with a proposal. */
  upliftAcv: number;
}

// ---- Email templates ----

export type EmailTemplateKey =
  | "renewal_kickoff"
  | "qbr_invite"
  | "risk_check_in"
  | "escalation_update"
  | "expansion_intro"
  | "no_contact_follow_up"
  | "renewal_proposal";

export type EmailCategory =
  | "renewal"
  | "qbr"
  | "risk"
  | "escalation"
  | "expansion"
  | "relationship";

export interface EmailTemplate {
  key: EmailTemplateKey;
  name: string;
  category: EmailCategory;
  /** When to use it, shown in the template picker. */
  description: string;
  /** May contain {{merge_field}} placeholders. */
  subject: string;
  body: string;
}

export type MergeField =
  | "contact_first_name"
  | "contact_name"
  | "partner_name"
  | "sender_name"
  | "sender_title"
  | "sender_email"
  | "renewal_date"
  | "days_to_renewal"
  | "current_acv"
  | "proposed_acv"
  | "spend_30d"
  | "spend_change"
  | "active_cards"
  | "decline_rate"
  | "health_score"
  | "open_escalation"
  | "expansion_idea"
  | "suggested_region";

export type MergeContext = Partial<Record<MergeField, string>>;

export interface RenderedEmail {
  subject: string;
  body: string;
  /** Placeholders that had no value; left as "[field]" in the output. */
  missing: MergeField[];
}

// ---- CSV import ----

export interface ParsedCsv {
  headers: string[];
  rows: string[][];
}

export interface ImportColumn {
  name: string;
  required: boolean;
  description: string;
  example: string;
}

export interface ImportSpec {
  kind: ImportKind;
  label: string;
  description: string;
  columns: ImportColumn[];
}

export interface ImportValidation<T> {
  kind: ImportKind;
  totalRows: number;
  valid: T[];
  /** Capped at 200. */
  errors: ImportError[];
}

// ---- Calendar ----

export interface IcsEvent {
  uid: string;
  /** ISO date (all-day event) or ISO date-time. */
  start: string;
  title: string;
  description?: string;
  url?: string;
  /** Adds a display alarm this many minutes before start (negative = after start). */
  alarmMinutesBefore?: number;
}

// ---- Account brief ----

export interface AccountBrief {
  headline: string;
  kpis: { label: string; value: string; change?: string }[];
  highlights: string[];
  risks: string[];
  /** Suggested asks / agenda items for the meeting. */
  agenda: string[];
}

// ---- Stakeholders ----

export type StakeholderGapKind =
  | "no_exec_sponsor"
  | "no_champion"
  | "single_threaded"
  | "negative_sentiment"
  | "champion_cold";

export interface StakeholderGap {
  kind: StakeholderGapKind;
  severity: Severity;
  message: string;
  contactId: string | null;
}

export const CONTACT_ROLE_LABEL: Record<ContactRole, string> = {
  champion: "Champion",
  decision_maker: "Decision maker",
  exec_sponsor: "Exec sponsor",
  technical: "Technical",
  finance: "Finance",
  operations: "Operations",
};

// ---- Team workload ----

export interface MemberWorkload {
  memberId: string;
  accounts: number;
  bookAcv: number;
  atRiskAcv: number;
  redAccounts: number;
  openTasks: number;
  overdueTasks: number;
  renewals90d: number;
  renewals90dAcv: number;
  activeAlerts: number;
}
