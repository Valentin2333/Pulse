import type {
  Connector,
  Contact,
  DailyMetric,
  Escalation,
  ImportJob,
  Note,
  Partner,
  Renewal,
  RevenueMonthly,
  Task,
  TeamMember,
} from "@/lib/types";

export interface Dataset {
  team: TeamMember[];
  partners: Partner[];
  dailyMetrics: DailyMetric[];
  escalations: Escalation[];
  notes: Note[];
  revenueMonthly: RevenueMonthly[];
  contacts: Contact[];
  /** One per partner (churned partners: closed_lost). */
  renewals: Renewal[];
  tasks: Task[];
  importJobs: ImportJob[];
  connectors: Connector[];
}
