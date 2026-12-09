import type { Alert, HealthScore } from "@/lib/analytics";
import type { Partner, Renewal, Task } from "@/lib/types";
import type { PlaybookProgress, QueueItem } from "./types";

export interface QueueInput {
  today: string;
  /** Tasks owned by the user (any status; done ones are ignored). */
  tasks: Task[];
  /** Active alerts on the user's accounts. */
  alerts: Alert[];
  partners: Partner[];
  renewals: Renewal[];
  playbook: Map<string, PlaybookProgress[]>;
  health: Map<string, HealthScore>;
}

/**
 * The ranked "My Day" queue: overdue tasks, tasks due today, reminders due, alerts without an
 * open task, and renewal milestones due within 7 days. Snoozed tasks are hidden until their date.
 * Score weighs urgency, severity, tier and ACV; each item explains itself in `reason`.
 */
export function buildDailyQueue(_input: QueueInput): QueueItem[] {
  throw new Error("not implemented");
}
