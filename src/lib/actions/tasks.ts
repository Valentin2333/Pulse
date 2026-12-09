"use server";

import { z } from "zod";
import type { AlertRule } from "@/lib/analytics";
import { AS_OF, addDays, nowIso } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { alertTaskDueDate, alertTaskTitle, openAlertTask } from "@/lib/domain/alert-tasks";
import { playbookKey, RENEWAL_PLAYBOOK } from "@/lib/domain/playbook";
import { getPortfolio } from "@/lib/portfolio";
import { NewTaskSchema, TaskPatchSchema } from "@/lib/schemas";
import type { Task } from "@/lib/types";
import { requireWriter } from "./guard";
import { type ActionResult, failure, invalid } from "./result";
import { revalidateWorkspace } from "./revalidate";

const CreateTaskInput = NewTaskSchema.omit({
  ownerId: true,
  source: true,
  playbookKey: true,
}).extend({
  /** Defaults to the acting user. */
  ownerId: z.uuid().optional(),
});

/** Create a task / reminder. Accepts a plain object (client components) — always re-validated. */
export async function createTask(input: unknown): Promise<ActionResult<Task>> {
  const parsed = CreateTaskInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const user = await requireWriter();
  try {
    const task = await (await getRepository()).addTask({
      ...parsed.data,
      ownerId: parsed.data.ownerId ?? user.id,
      source: "manual",
      playbookKey: null,
    });
    revalidateWorkspace(task.partnerId);
    return { ok: true, data: task, message: "Task added" };
  } catch {
    return failure("Could not save the task. Please try again.");
  }
}

const AlertTaskInput = z.object({
  partnerId: z.uuid(),
  rule: z.enum([
    "SPEND_DROP",
    "DECLINE_RATE",
    "RENEWAL_WITH_ESCALATIONS",
    "NO_RECENT_CONTACT",
  ] as const satisfies readonly AlertRule[]),
});

/**
 * Create the follow-up task for a live alert (source "alert"), owned by the acting user. The alert
 * is looked up server-side; title and due date come from the shared alert-task rules. Idempotent:
 * an open task for the same alert is returned instead of creating a duplicate.
 */
export async function createTaskFromAlert(input: unknown): Promise<ActionResult<Task>> {
  const parsed = AlertTaskInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const user = await requireWriter();
  try {
    const { partnerId, rule } = parsed.data;
    const [portfolio, repo] = await Promise.all([getPortfolio(), getRepository()]);
    const summary = portfolio.partners.find((s) => s.partner.id === partnerId);
    const alert = summary?.alerts.find((a) => a.rule === rule);
    if (summary === undefined || alert === undefined) {
      return failure("This alert is no longer active.");
    }
    const existing = openAlertTask(alert, await repo.listTasks({ partnerId, status: "open" }));
    if (existing !== undefined) {
      return { ok: true, data: existing, message: "A follow-up task is already open" };
    }
    const task = await repo.addTask({
      partnerId,
      ownerId: user.id,
      title: alertTaskTitle(alert, summary.partner.name),
      description: alert.message,
      dueDate: alertTaskDueDate(alert, AS_OF),
      remindAt: null,
      priority: alert.severity,
      source: "alert",
      playbookKey: null,
    });
    revalidateWorkspace(task.partnerId);
    return { ok: true, data: task, message: "Task created from alert" };
  } catch {
    return failure("Could not save the task. Please try again.");
  }
}

const UpdateTaskInput = z.object({ id: z.uuid(), patch: TaskPatchSchema });

export async function updateTask(input: unknown): Promise<ActionResult<Task>> {
  const parsed = UpdateTaskInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await requireWriter();
  try {
    const task = await (await getRepository()).updateTask(parsed.data.id, parsed.data.patch);
    revalidateWorkspace(task.partnerId);
    return { ok: true, data: task };
  } catch {
    return failure("Could not update the task.");
  }
}

export async function completeTask(id: unknown): Promise<ActionResult<Task>> {
  return updateTask({ id, patch: { status: "done" } });
}

export async function reopenTask(id: unknown): Promise<ActionResult<Task>> {
  return updateTask({ id, patch: { status: "open" } });
}

/** Snooze until an ISO date (hidden from My Day until then). */
export async function snoozeTask(input: unknown): Promise<ActionResult<Task>> {
  const parsed = z.object({ id: z.uuid(), until: z.iso.date() }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return updateTask({ id: parsed.data.id, patch: { snoozedUntil: parsed.data.until } });
}

/** Timestamp helper re-exported for client forms that need "now" in demo time. */
export async function demoNow(): Promise<string> {
  return nowIso();
}

const PlaybookTaskInput = z.object({
  partnerId: z.uuid(),
  stepKey: z.enum(["T-120", "T-90", "T-60", "T-30", "T-14"]),
});

/**
 * Create the task for one renewal playbook step (source "playbook" with its playbook key), so the
 * step counts as covered. Idempotent: an existing task for the step is returned instead.
 */
export async function createPlaybookTask(input: unknown): Promise<ActionResult<Task>> {
  const parsed = PlaybookTaskInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await requireWriter();
  const repo = await getRepository();
  const [partner, renewal] = await Promise.all([
    repo.getPartner(parsed.data.partnerId),
    repo.getRenewal(parsed.data.partnerId),
  ]);
  const step = RENEWAL_PLAYBOOK.find((s) => s.key === parsed.data.stepKey);
  if (partner === null || renewal === null || step === undefined) {
    return failure("This account has no open renewal.");
  }
  const stepDue = addDays(renewal.renewalDate, -step.daysBefore);
  const task = await repo.addTask({
    partnerId: partner.id,
    ownerId: partner.ownerId,
    title: `${step.title} · ${partner.name}`,
    description: step.description,
    // biome-ignore lint/complexity/useMathMinMax: ISO date strings, not numbers.
    dueDate: stepDue < AS_OF ? AS_OF : stepDue,
    remindAt: null,
    priority: step.priority,
    source: "playbook",
    playbookKey: playbookKey(renewal.renewalDate, step),
  });
  revalidateWorkspace(task.partnerId);
  return { ok: true, data: task, message: "Playbook task created" };
}
