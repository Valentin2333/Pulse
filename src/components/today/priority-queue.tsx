"use client";

import {
  AlarmClock,
  ArrowUpRight,
  BellRing,
  CalendarCheck2,
  Check,
  ChevronDown,
  CircleAlert,
  Clock,
  ListPlus,
  PartyPopper,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useOptimistic, useState, useTransition } from "react";
import { route } from "@/components/shell/nav-config";
import { useOptionalShell } from "@/components/shell/shell-context";
import { PartnerHealthBadge, toneSoftClass } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { RelativeDate } from "@/components/ui/date-text";
import { EmptyState } from "@/components/ui/empty-state";
import type { CanonicalTone } from "@/components/ui/labels";
import { toast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { createPlaybookTask, createTaskFromAlert } from "@/lib/actions/tasks";
import { AS_OF } from "@/lib/as-of";
import type { QueueItemKind } from "@/lib/domain/types";
import { weekdayShort } from "../tasks/helpers";
import { SnoozeMenu, SourceBadge } from "../tasks/task-bits";
import { useTaskMutations } from "../tasks/use-task-mutations";
import type { QueueEntry, QueueGroup } from "./data";

const KIND: Record<QueueItemKind, { icon: ReactNode; label: string }> = {
  task_overdue: { icon: <CircleAlert />, label: "Overdue task" },
  task_due: { icon: <CalendarCheck2 />, label: "Due today" },
  reminder: { icon: <AlarmClock />, label: "Reminder" },
  alert: { icon: <BellRing />, label: "Alert" },
  renewal_milestone: { icon: <Workflow />, label: "Renewal milestone" },
  stakeholder_gap: { icon: <Users />, label: "Stakeholder gap" },
};

function kindTone(entry: QueueEntry): CanonicalTone {
  const { kind, severity } = entry.item;
  if (kind === "task_overdue") return "critical";
  if (kind === "alert") return severity === "high" ? "critical" : "warning";
  if (kind === "renewal_milestone") return entry.group === "now" ? "critical" : "accent";
  if (kind === "task_due") return "warning";
  if (kind === "reminder") return "info";
  return "neutral";
}

const GROUPS: { key: QueueGroup; title: string; hint: string; tone: CanonicalTone }[] = [
  {
    key: "now",
    title: "Needs action now",
    hint: "Overdue work and alerts without a follow-up",
    tone: "critical",
  },
  { key: "today", title: "Today", hint: "Due today and reminders firing today", tone: "warning" },
  {
    key: "soon",
    title: "Coming up",
    hint: "Renewal milestones in the next 7 days",
    tone: "accent",
  },
];

/** Long groups show this many rows until expanded. */
const COLLAPSED_ROWS = 6;

const TIMING = /^(Overdue by|Due today|Reminder|due in)/;

/** Reason segments without the timing phrase (shown separately as the due date for tasks). */
function reasonParts(entry: QueueEntry): string[] {
  const parts = entry.item.reason.split(" · ");
  if (entry.task === null) return parts;
  return parts.filter((p) => !TIMING.test(p));
}

export function PriorityQueue({ entries }: { entries: QueueEntry[] }) {
  const m = useTaskMutations();
  const shell = useOptionalShell();
  const [, startTransition] = useTransition();
  const [expanded, setExpanded] = useState<ReadonlySet<QueueGroup>>(new Set());
  const [handled, markHandled] = useOptimistic<ReadonlySet<string>, string>(
    new Set<string>(),
    (state, id) => new Set([...state, id]),
  );

  const visible = entries.filter(
    (e) => !handled.has(e.item.id) && !(e.task && m.hidden.has(e.task.id)),
  );

  const createFromAlert = (entry: QueueEntry) => {
    if (entry.partner === null || entry.alertRule === null) return;
    const input = { partnerId: entry.partner.id, rule: entry.alertRule };
    startTransition(async () => {
      markHandled(entry.item.id);
      const result = await createTaskFromAlert(input);
      if (result.ok) {
        toast.success(result.message ?? "Follow-up task created", {
          description: `${result.data.title} · due ${weekdayShort(result.data.dueDate)}`,
        });
      } else {
        toast.error("Could not create the task", { description: result.error });
      }
    });
  };

  const createFromMilestone = (entry: QueueEntry) => {
    if (entry.partner === null || entry.stepKey === null) return;
    const input = { partnerId: entry.partner.id, stepKey: entry.stepKey };
    startTransition(async () => {
      markHandled(entry.item.id);
      const result = await createPlaybookTask(input);
      if (result.ok) {
        toast.success("Playbook task created", {
          description: `${result.data.title} · due ${weekdayShort(result.data.dueDate)}`,
        });
      } else {
        toast.error("Could not create the task", { description: result.error });
      }
    });
  };

  if (visible.length === 0) {
    return (
      <div data-testid="queue-empty">
        <EmptyState
          title="Inbox zero — nothing overdue"
          icon={<PartyPopper />}
          className="border-positive-line bg-positive-soft/40"
          action={
            <Link href={route("/tasks?view=upcoming")} className={buttonClass({ size: "sm" })}>
              Plan ahead in Upcoming
            </Link>
          }
        >
          No overdue tasks, nothing due today and every alert has a follow-up. Enjoy the calm, or
          get ahead on next week.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5" data-testid="priority-queue">
      {GROUPS.map((group) => {
        const items = visible.filter((e) => e.group === group.key);
        const headingId = `queue-${group.key}`;
        const isOpen = expanded.has(group.key) || items.length <= COLLAPSED_ROWS + 1;
        const shown = isOpen ? items : items.slice(0, COLLAPSED_ROWS);
        const listId = `${headingId}-list`;
        if (items.length === 0 && group.key !== "now") return null;
        return (
          <section
            key={group.key}
            aria-labelledby={headingId}
            data-testid={`queue-group-${group.key}`}
          >
            <div className="mb-2 flex items-baseline gap-2 px-1">
              <span
                className={cn(
                  "size-2 translate-y-[-1px] self-center rounded-full",
                  group.tone === "critical"
                    ? "bg-critical"
                    : group.tone === "warning"
                      ? "bg-warning"
                      : "bg-accent",
                )}
                aria-hidden="true"
              />
              <h3 id={headingId} className="text-fg text-h3">
                {group.title}
              </h3>
              <span className="tabular text-fg-subtle text-small">{items.length}</span>
              <span className="ml-auto hidden text-caption text-fg-subtle sm:inline">
                {group.hint}
              </span>
            </div>
            {items.length === 0 ? (
              <p className="flex items-center gap-2 rounded-xl border border-positive-line bg-positive-soft px-4 py-3 text-positive-fg text-small">
                <Sparkles className="size-4" aria-hidden="true" />
                Nothing overdue — every follow-up is on time.
              </p>
            ) : (
              <>
                <ol
                  id={listId}
                  className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xs [&>li+li]:border-line-subtle [&>li+li]:border-t"
                >
                  {shown.map((entry) => (
                    <QueueRow
                      key={entry.item.id}
                      entry={entry}
                      onComplete={() => {
                        if (entry.task) m.complete([{ id: entry.task.id, title: entry.title }]);
                      }}
                      onSnooze={(until) => {
                        if (entry.task)
                          m.snooze(
                            [
                              {
                                id: entry.task.id,
                                title: entry.title,
                                snoozedUntil: entry.task.snoozedUntil,
                              },
                            ],
                            until,
                          );
                      }}
                      onCreateTask={() => {
                        if (entry.item.kind === "alert") createFromAlert(entry);
                        else if (entry.stepKey !== null) createFromMilestone(entry);
                        else shell?.openNewTask({ partnerId: entry.partner?.id ?? null });
                      }}
                    />
                  ))}
                </ol>
                {items.length > shown.length ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-1.5 w-full text-fg-muted"
                    aria-controls={listId}
                    aria-expanded={false}
                    onClick={() => setExpanded((prev) => new Set([...prev, group.key]))}
                    data-testid="queue-show-more"
                    trailingIcon={<ChevronDown />}
                  >
                    Show {items.length - shown.length} more
                  </Button>
                ) : null}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}

function QueueRow({
  entry,
  onComplete,
  onSnooze,
  onCreateTask,
}: {
  entry: QueueEntry;
  onComplete: () => void;
  onSnooze: (until: string) => void;
  onCreateTask: () => void;
}) {
  const { item, partner, task } = entry;
  const kind = KIND[item.kind];
  const tone = kindTone(entry);
  const reason = reasonParts(entry);
  return (
    <li
      data-testid="queue-item"
      data-kind={item.kind}
      data-queue-id={item.id}
      className="flex flex-col gap-2.5 px-4 py-3 transition-colors hover:bg-hover/50 sm:flex-row sm:items-start sm:gap-4 sm:px-5"
    >
      <div className="flex min-w-0 flex-1 gap-3">
        <span
          className={cn(
            "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border [&_svg]:size-3.5",
            toneSoftClass[tone],
          )}
          role="img"
          aria-label={kind.label}
        >
          {kind.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-pretty font-medium text-body text-fg">{entry.title}</p>
          {/* Separators trail each part, so a wrapped line never starts with a dot. */}
          <ul
            className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-caption text-fg-subtle [&>li:not(:last-child)]:after:ml-1.5 [&>li:not(:last-child)]:after:content-['·'_/_'']"
            data-testid="queue-reason"
          >
            <li className="flex min-w-0 flex-wrap items-center gap-1.5">
              {partner ? (
                <>
                  <Link
                    href={route(`/partners/${partner.id}`)}
                    className="focus-ring max-w-48 truncate rounded-sm font-medium text-fg-muted text-small underline-offset-2 hover:text-fg hover:underline"
                  >
                    {partner.name}
                  </Link>
                  <PartnerHealthBadge
                    status={partner.status}
                    score={partner.score}
                    band={partner.band}
                    size="sm"
                  />
                </>
              ) : (
                <span className="text-fg-muted text-small">Internal</span>
              )}
              {task ? <SourceBadge task={task} /> : null}
            </li>
            {task && item.dueDate ? (
              <li className="whitespace-nowrap">
                <RelativeDate
                  value={item.dueDate}
                  due
                  highlightOverdue
                  className={cn(item.dueDate === AS_OF && "font-medium text-warning-fg")}
                />
              </li>
            ) : null}
            {reason.map((part) => (
              <li key={part} className="whitespace-nowrap">
                {part}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 pl-10 sm:pl-0">
        {task ? (
          <>
            <Button
              size="sm"
              leadingIcon={<Check />}
              onClick={onComplete}
              data-testid="queue-complete"
            >
              Done<span className="sr-only">: {entry.title}</span>
            </Button>
            <SnoozeMenu
              onSnooze={onSnooze}
              trigger={
                <Button
                  size="sm"
                  variant="ghost"
                  leadingIcon={<Clock />}
                  data-testid="queue-snooze"
                  aria-label={`Snooze “${entry.title}”`}
                  title="Snooze"
                  className="sm:w-8 sm:px-0 sm:pointer-coarse:w-10"
                >
                  <span className="sm:sr-only">Snooze</span>
                </Button>
              }
            />
          </>
        ) : (
          <Button
            size="sm"
            leadingIcon={<ListPlus />}
            onClick={onCreateTask}
            data-testid="queue-create-task"
          >
            Create task
          </Button>
        )}
        {partner ? (
          <Tooltip content={`Open ${partner.name}`}>
            <Link
              href={route(`/partners/${partner.id}`)}
              aria-label={`Open ${partner.name}`}
              className={buttonClass({
                variant: "ghost",
                size: "sm",
                className: "w-8 px-0 pointer-coarse:w-10",
              })}
              data-testid="queue-open-account"
            >
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </Tooltip>
        ) : (
          <span className="hidden w-8 sm:block pointer-coarse:w-10" aria-hidden="true" />
        )}
      </div>
    </li>
  );
}
