import { addDays, daysBetween } from "@/lib/as-of";
import { formatDate, formatDayCount } from "@/lib/format";
import type { NewTask, Partner, Renewal, Task } from "@/lib/types";
import type { PlaybookProgress, PlaybookStep } from "./types";

/** T-120 kickoff → T-90 QBR → T-60 proposal → T-30 terms → T-14 signature escalation. */
export const RENEWAL_PLAYBOOK: PlaybookStep[] = [
  {
    key: "T-120",
    daysBefore: 120,
    title: "Renewal kickoff: internal account review",
    description:
      "Review health, usage trend, open escalations and stakeholder coverage. Agree the renewal strategy (flat, uplift or restructure), set the forecast category and record the next step on the renewal.",
    priority: "med",
  },
  {
    key: "T-90",
    daysBefore: 90,
    title: "Run value review / QBR",
    description:
      "Hold a value review with the champion and decision maker: spend, card growth and decline rate vs last year, resolved issues, and the roadmap for next term. Confirm who signs and how procurement works.",
    priority: "med",
  },
  {
    key: "T-60",
    daysBefore: 60,
    title: "Send renewal proposal",
    description:
      "Send the written proposal with term, pricing and any expansion (new markets, physical cards, plan change). Log the proposed ACV on the renewal and book a call to walk through it.",
    priority: "high",
  },
  {
    key: "T-30",
    daysBefore: 30,
    title: "Confirm terms and signatory",
    description:
      "Resolve open commercial and legal points, confirm the named signatory and their signing date, and move the renewal to verbal or negotiation with an updated forecast.",
    priority: "high",
  },
  {
    key: "T-14",
    daysBefore: 14,
    title: "Escalate unsigned renewal to leadership",
    description:
      "If the order form is not signed, brief your team lead with the blocker, owner and date, and arrange exec-to-exec outreach. Done when the contract is signed or a recovery plan is agreed.",
    priority: "high",
  },
];

const CLOSED_STAGES = new Set<Renewal["stage"]>(["closed_won", "closed_lost"]);

/** Task playbookKey for a step: `${renewalDate}:${step.key}`, unique per renewal cycle. */
export function playbookKey(renewalDate: string, step: PlaybookStep): string {
  return `${renewalDate}:${step.key}`;
}

/**
 * State of every playbook step for one renewal. Closed renewals mark remaining steps not_needed.
 * A step with a done task is done; an open task is open or overdue by its own due date; without a
 * task the step is upcoming until its due date has passed, then overdue. Steps due before
 * `contractStart` (contracts shorter than the playbook) are not_needed.
 */
export function playbookProgress(
  renewal: Renewal,
  tasks: Task[],
  today: string,
  contractStart?: string,
): PlaybookProgress[] {
  const closed = CLOSED_STAGES.has(renewal.stage);
  return RENEWAL_PLAYBOOK.map((step): PlaybookProgress => {
    const dueDate = addDays(renewal.renewalDate, -step.daysBefore);
    const key = playbookKey(renewal.renewalDate, step);
    const matching = tasks.filter(
      (t) => t.partnerId === renewal.partnerId && t.playbookKey === key,
    );
    const done = matching.find((t) => t.status === "done");
    if (done) return { step, dueDate, state: "done", taskId: done.id };
    const open = matching.find((t) => t.status === "open");
    const taskId = open?.id ?? null;
    if (closed || (contractStart !== undefined && dueDate < contractStart)) {
      return { step, dueDate, state: "not_needed", taskId };
    }
    if (open) return { step, dueDate, state: open.dueDate < today ? "overdue" : "open", taskId };
    return { step, dueDate, state: dueDate < today ? "overdue" : "upcoming", taskId: null };
  });
}

/**
 * Playbook tasks that should exist by now (due within `leadDays` of today) but don't.
 * Owner = partner.ownerId, source "playbook". Nothing for closed renewals or churned partners.
 * A missed step is skipped when a later step is also due within the window (no kickoff at T-30), and a
 * late step is due today with the original date noted in its description.
 */
export function duePlaybookTasks(
  partner: Partner,
  renewal: Renewal,
  tasks: Task[],
  today: string,
  leadDays = 7,
): NewTask[] {
  if (partner.status === "churned" || CLOSED_STAGES.has(renewal.stage)) return [];
  const horizon = addDays(today, leadDays);
  const progress = playbookProgress(renewal, tasks, today, partner.contractStart);
  // The latest step due within the window; late steps before it are superseded.
  const latest = progress.filter((p) => p.dueDate <= horizon).at(-1);
  return progress
    .filter((p) => p.taskId === null && (p.state === "upcoming" || p.state === "overdue"))
    .filter((p) => p.dueDate <= horizon)
    .filter((p) => p.dueDate >= today || p === latest)
    .map((p): NewTask => {
      const late = p.dueDate < today;
      const lateNote = late
        ? ` Playbook due date was ${formatDate(p.dueDate)} (${formatDayCount(daysBetween(p.dueDate, today))} late).`
        : "";
      return {
        partnerId: partner.id,
        ownerId: partner.ownerId,
        title: `${p.step.title} · ${partner.name}`,
        description: `${p.step.description} Renewal date: ${formatDate(renewal.renewalDate)}.${lateNote}`,
        dueDate: late ? today : p.dueDate,
        remindAt: null,
        priority: p.step.priority,
        source: "playbook",
        playbookKey: playbookKey(renewal.renewalDate, p.step),
      };
    });
}
