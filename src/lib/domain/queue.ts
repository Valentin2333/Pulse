import type { Alert, HealthScore } from "@/lib/analytics";
import { addDays, daysBetween } from "@/lib/as-of";
import { formatCurrencyCompact, formatDayCount } from "@/lib/format";
import type { Partner, Renewal, Severity, Task, Tier } from "@/lib/types";
import { openAlertTask } from "./alert-tasks";
import type { PlaybookProgress, QueueItem, QueueItemKind } from "./types";

export interface QueueInput {
  today: string;
  /** Tasks owned by the user (any status; done ones are ignored). */
  tasks: Task[];
  /** Active alerts on the user's accounts. */
  alerts: Alert[];
  /**
   * Tasks of any owner used to tell which alerts already have an open follow-up (a teammate's
   * alert task covers the alert too). Defaults to `tasks`.
   */
  alertTasks?: Task[];
  partners: Partner[];
  renewals: Renewal[];
  playbook: Map<string, PlaybookProgress[]>;
  health: Map<string, HealthScore>;
}

/** Renewal milestones without a task enter the queue this many days before they are due. */
export const MILESTONE_LOOKAHEAD_DAYS = 7;

const SEVERITY_POINTS: Record<Severity, number> = { high: 20, med: 10, low: 0 };
export const TIER_POINTS: Record<Tier, number> = { strategic: 15, core: 8, scale: 0 };
const TIER_LABEL: Record<Tier, string> = { strategic: "Strategic", core: "Core", scale: "Scale" };
const KIND_ORDER: Record<QueueItemKind, number> = {
  task_overdue: 0,
  renewal_milestone: 1,
  alert: 2,
  task_due: 3,
  reminder: 4,
  stakeholder_gap: 5,
};

/** Overdue items: 40 points plus 2 per day late, capped at 14 days (68). */
function overduePoints(daysLate: number): number {
  return 40 + 2 * Math.min(Math.max(daysLate, 0), 14);
}

/** Log-scaled ACV weight: ~4 at $50K, ~8 at $360K, ~11 at $1.6M, capped at 15. */
export function acvPoints(acv: number): number {
  if (acv <= 0) return 0;
  return Math.min(15, 5 * Math.log10(1 + acv / 10_000));
}

interface AccountContext {
  partner: Partner | undefined;
  acv: number;
  health: HealthScore | undefined;
}

function accountPoints(ctx: AccountContext): number {
  if (ctx.partner === undefined) return 0;
  const healthPoints = ctx.health?.band === "red" ? 5 : ctx.health?.band === "amber" ? 2 : 0;
  return TIER_POINTS[ctx.partner.tier] + acvPoints(ctx.acv) + healthPoints;
}

function accountReason(ctx: AccountContext): string[] {
  if (ctx.partner === undefined) return [];
  const parts = [TIER_LABEL[ctx.partner.tier]];
  if (ctx.acv > 0) parts.push(`${formatCurrencyCompact(ctx.acv)} ACV`);
  if (ctx.health?.band === "red") parts.push(`Health ${ctx.health.score}`);
  return parts;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * The ranked "My Day" queue: overdue tasks, tasks due today, reminders due, alerts without an
 * open task, and renewal milestones due within 7 days. Snoozed tasks are hidden until their date.
 * Score = urgency (kind + days late, capped) + severity/priority (0–20) + tier (0–15)
 * + log-scaled ACV (0–15) + red/amber health (5/2); each item explains itself in `reason`.
 */
export function buildDailyQueue(input: QueueInput): QueueItem[] {
  const { today } = input;
  const partners = new Map(input.partners.map((p) => [p.id, p]));
  const renewals = new Map(input.renewals.map((r) => [r.partnerId, r]));
  const account = (partnerId: string | null): AccountContext => {
    const partner = partnerId === null ? undefined : partners.get(partnerId);
    const renewal = partnerId === null ? undefined : renewals.get(partnerId);
    return {
      partner,
      acv: renewal?.currentAcv ?? partner?.annualContractValue ?? 0,
      health: partnerId === null ? undefined : input.health.get(partnerId),
    };
  };
  const items = new Map<string, QueueItem>();
  const add = (item: QueueItem) => {
    const existing = items.get(item.id);
    if (existing === undefined || existing.score < item.score) items.set(item.id, item);
  };

  const openTasks = input.tasks.filter((t) => t.status === "open");
  for (const task of openTasks) {
    if (task.snoozedUntil !== null && task.snoozedUntil > today) continue;
    if (task.partnerId !== null && partners.get(task.partnerId)?.status === "churned") continue;
    const ctx = account(task.partnerId);
    let kind: QueueItemKind;
    let urgency: number;
    let when: string;
    if (task.dueDate < today) {
      const late = daysBetween(task.dueDate, today);
      kind = "task_overdue";
      urgency = overduePoints(late);
      when = `Overdue by ${formatDayCount(late)}`;
    } else if (task.dueDate === today) {
      kind = "task_due";
      urgency = 35;
      when = "Due today";
    } else if (task.remindAt !== null && task.remindAt.slice(0, 10) <= today) {
      kind = "reminder";
      urgency = 25;
      when = `Reminder · due in ${formatDayCount(daysBetween(today, task.dueDate))}`;
    } else {
      continue;
    }
    const priorityLabel = task.priority === "high" ? ["High priority"] : [];
    add({
      id: `task:${task.id}`,
      kind,
      partnerId: task.partnerId,
      title: task.title,
      reason: [when, ...priorityLabel, ...accountReason(ctx)].join(" · "),
      score: round1(urgency + SEVERITY_POINTS[task.priority] + accountPoints(ctx)),
      severity: task.priority,
      dueDate: task.dueDate,
      taskId: task.id,
      alertId: null,
    });
  }

  const alertTasks = input.alertTasks ?? input.tasks;
  for (const alert of input.alerts) {
    if (openAlertTask(alert, alertTasks) !== undefined) continue;
    const ctx = account(alert.partnerId);
    if (ctx.partner?.status === "churned") continue;
    const name = ctx.partner?.name;
    const severityLabel = { high: "High-severity alert", med: "Alert", low: "Low-severity alert" };
    add({
      id: `alert:${alert.id}`,
      kind: "alert",
      partnerId: alert.partnerId,
      title: name === undefined ? alert.title : `${alert.title} · ${name}`,
      reason: [severityLabel[alert.severity], "no follow-up task", ...accountReason(ctx)].join(
        " · ",
      ),
      score: round1(30 + SEVERITY_POINTS[alert.severity] + accountPoints(ctx)),
      severity: alert.severity,
      dueDate: null,
      taskId: null,
      alertId: alert.id,
    });
  }

  const horizon = addDays(today, MILESTONE_LOOKAHEAD_DAYS);
  for (const [partnerId, steps] of input.playbook) {
    const ctx = account(partnerId);
    if (ctx.partner === undefined || ctx.partner.status === "churned") continue;
    for (const p of steps) {
      if (p.taskId !== null || (p.state !== "overdue" && p.state !== "upcoming")) continue;
      if (p.dueDate > horizon) continue;
      let urgency: number;
      let when: string;
      if (p.dueDate < today) {
        const late = daysBetween(p.dueDate, today);
        urgency = overduePoints(late);
        when = `${p.step.key} milestone overdue by ${formatDayCount(late)}`;
      } else {
        const until = daysBetween(today, p.dueDate);
        urgency = 32 - 2 * until;
        when =
          until === 0
            ? `${p.step.key} milestone due today`
            : `${p.step.key} milestone in ${formatDayCount(until)}`;
      }
      add({
        id: `playbook:${partnerId}:${p.step.key}`,
        kind: "renewal_milestone",
        partnerId,
        title: `${p.step.title} · ${ctx.partner.name}`,
        reason: [when, "no task yet", ...accountReason(ctx)].join(" · "),
        score: round1(urgency + SEVERITY_POINTS[p.step.priority] + accountPoints(ctx)),
        severity: p.step.priority,
        dueDate: p.dueDate,
        taskId: null,
        alertId: null,
      });
    }
  }

  return [...items.values()].sort(
    (a, b) =>
      b.score - a.score ||
      (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31") ||
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      a.id.localeCompare(b.id),
  );
}
