import type { Alert, AlertRule } from "@/lib/analytics";
import { addDays } from "@/lib/as-of";
import type { Severity, Task } from "@/lib/types";

/**
 * Follow-up tasks created from alerts. One rule for every caller (Account 360, Alerts inbox,
 * My Day, the server action), so a task created anywhere is recognised everywhere.
 */

/** Short, stable name of each alert rule (alert titles carry numbers that change daily). */
export const ALERT_RULE_LABEL: Record<AlertRule, string> = {
  SPEND_DROP: "Spend drop",
  DECLINE_RATE: "Decline rate",
  RENEWAL_WITH_ESCALATIONS: "Renewal + escalations",
  NO_RECENT_CONTACT: "No recent contact",
};

/** Days to act on an alert, by severity. */
export const ALERT_TASK_DUE_IN_DAYS: Record<Severity, number> = { high: 0, med: 2, low: 7 };

function alertTaskPrefix(rule: AlertRule): string {
  return `Follow up: ${ALERT_RULE_LABEL[rule]} · `;
}

/** Title of the follow-up task for an alert, e.g. "Follow up: Spend drop · Acme Pay". */
export function alertTaskTitle(alert: Pick<Alert, "rule">, partnerName: string): string {
  return `${alertTaskPrefix(alert.rule)}${partnerName}`.slice(0, 200);
}

/** Due date of the follow-up task: high → today, med → in 2 days, low → in 7 days. */
export function alertTaskDueDate(alert: Pick<Alert, "severity">, today: string): string {
  return addDays(today, ALERT_TASK_DUE_IN_DAYS[alert.severity]);
}

/**
 * The open follow-up task for an alert, if any: same partner, source "alert", title built by
 * `alertTaskTitle` for the same rule (the partner-name part is not compared, so a renamed
 * partner keeps its task).
 */
export function openAlertTask(
  alert: Pick<Alert, "partnerId" | "rule">,
  tasks: readonly Task[],
): Task | undefined {
  const prefix = alertTaskPrefix(alert.rule);
  return tasks.find(
    (t) =>
      t.status === "open" &&
      t.source === "alert" &&
      t.partnerId === alert.partnerId &&
      t.title.startsWith(prefix),
  );
}
