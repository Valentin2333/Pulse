import type { NewTask, Partner, Renewal, Task } from "@/lib/types";
import type { PlaybookProgress, PlaybookStep } from "./types";

/** T-120 kickoff → T-90 QBR → T-60 proposal → T-30 terms → T-14 signature escalation. */
export const RENEWAL_PLAYBOOK: PlaybookStep[] = [];

/** Task playbookKey for a step: `${renewalDate}:${step.key}`, unique per renewal cycle. */
export function playbookKey(_renewalDate: string, _step: PlaybookStep): string {
  throw new Error("not implemented");
}

/** State of every playbook step for one renewal. Closed renewals mark remaining steps not_needed. */
export function playbookProgress(
  _renewal: Renewal,
  _tasks: Task[],
  _today: string,
): PlaybookProgress[] {
  throw new Error("not implemented");
}

/**
 * Playbook tasks that should exist by now (due within `leadDays` of today) but don't.
 * Owner = partner.ownerId, source "playbook". Nothing for closed renewals or churned partners.
 */
export function duePlaybookTasks(
  _partner: Partner,
  _renewal: Renewal,
  _tasks: Task[],
  _today: string,
  _leadDays = 7,
): NewTask[] {
  throw new Error("not implemented");
}
