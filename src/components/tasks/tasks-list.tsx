"use client";

import {
  CalendarCheck2,
  CalendarClock,
  CheckCheck,
  Clock,
  Flag,
  ListChecks,
  MoonStar,
  Plus,
  RotateCcw,
  SearchX,
  X,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";
import { route } from "@/components/shell/nav-config";
import { useOptionalShell } from "@/components/shell/shell-context";
import { Avatar } from "@/components/ui/avatar";
import { PartnerHealthBadge, PriorityBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/components/ui/cn";
import { DateText, RelativeDate } from "@/components/ui/date-text";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AS_OF } from "@/lib/as-of";
import { taskPriorities } from "@/lib/schemas";
import type { TaskPriority } from "@/lib/types";
import { type TaskOwnerRef, type TaskRowData, type TaskView, weekdayShort } from "./helpers";
import { CompleteToggle, ReminderIndicator, SnoozeMenu, SourceBadge } from "./task-bits";
import { TaskSheet } from "./task-sheet";
import { useTaskMutations } from "./use-task-mutations";

export interface TasksListProps {
  rows: TaskRowData[];
  view: TaskView;
  team: TaskOwnerRef[];
  showOwner: boolean;
  canReassign: boolean;
  /** True when filters (priority, source, search, owner) narrow the list. */
  filtered: boolean;
  clearFiltersHref: string;
}

const EMPTY: Record<TaskView, { title: string; body: string; icon: ReactNode }> = {
  overdue: {
    title: "Inbox zero — nothing overdue",
    body: "Every follow-up is on time. Keep the streak going from Today.",
    icon: <CheckCheck />,
  },
  today: {
    title: "Nothing due today",
    body: "A clear day. Use it to get ahead on upcoming renewals.",
    icon: <CalendarCheck2 />,
  },
  upcoming: {
    title: "Nothing scheduled",
    body: "No upcoming tasks. Add a follow-up so nothing lives only in your head.",
    icon: <CalendarClock />,
  },
  snoozed: {
    title: "No snoozed tasks",
    body: "Snooze a task from its row to hide it from My Day until a later date.",
    icon: <MoonStar />,
  },
  done: {
    title: "No completed tasks yet",
    body: "Completed tasks land here with the date you closed them.",
    icon: <ListChecks />,
  },
};

export function TasksList({
  rows,
  view,
  team,
  showOwner,
  canReassign,
  filtered,
  clearFiltersHref,
}: TasksListProps) {
  const shell = useOptionalShell();
  const m = useTaskMutations();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const visible = useMemo(() => rows.filter((r) => !m.hidden.has(r.task.id)), [rows, m.hidden]);
  const selectedRows = visible.filter((r) => selected.has(r.task.id));
  const sheetRow = rows.find((r) => r.task.id === sheetId) ?? null;
  const allSelected = visible.length > 0 && selectedRows.length === visible.length;
  const someSelected = selectedRows.length > 0 && !allSelected;
  const isDone = view === "done";

  const refs = (list: TaskRowData[]) =>
    list.map((r) => ({
      id: r.task.id,
      title: r.title,
      snoozedUntil: r.task.snoozedUntil,
      priority: r.task.priority,
    }));

  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const clearSelection = () => setSelected(new Set());

  const openSheet = (id: string) => {
    setSheetId(id);
    setSheetOpen(true);
  };

  const toggleDone = (row: TaskRowData) => {
    if (row.task.status === "done") m.reopen(refs([row]));
    else m.complete(refs([row]));
  };

  if (visible.length === 0) {
    const empty = EMPTY[view];
    return filtered ? (
      <EmptyState
        title="No tasks match these filters"
        icon={<SearchX />}
        action={
          <Link href={route(clearFiltersHref)} className={buttonClass({ size: "sm" })}>
            Clear filters
          </Link>
        }
      >
        Try a different priority, source or search term.
      </EmptyState>
    ) : (
      <div data-testid="tasks-empty">
        <EmptyState
          title={empty.title}
          icon={empty.icon}
          className={view === "overdue" ? "border-positive-line bg-positive-soft/40" : undefined}
          action={
            shell && (view === "upcoming" || view === "today") ? (
              <Button
                size="sm"
                variant="primary"
                leadingIcon={<Plus />}
                onClick={() => shell.openNewTask()}
              >
                New task
              </Button>
            ) : undefined
          }
        >
          {empty.body}
        </EmptyState>
      </div>
    );
  }

  return (
    <>
      <section
        aria-label="Bulk actions"
        data-testid="bulk-bar"
        className={cn(
          "mb-3 hidden min-h-11 flex-wrap items-center gap-2 rounded-lg border px-3 py-1.5 transition-colors md:flex",
          selectedRows.length > 0
            ? "border-accent-line bg-accent-soft"
            : "border-transparent bg-transparent",
        )}
      >
        <p aria-live="polite" className="tabular mr-auto text-small text-fg-muted">
          {selectedRows.length > 0 ? (
            <span className="font-medium text-fg">{selectedRows.length} selected</span>
          ) : (
            <span>Select tasks to complete, snooze or reprioritise them together.</span>
          )}
        </p>
        {selectedRows.length > 0 ? (
          <>
            {isDone ? (
              <Button
                size="sm"
                leadingIcon={<RotateCcw />}
                onClick={() => {
                  m.reopen(refs(selectedRows));
                  clearSelection();
                }}
              >
                Reopen
              </Button>
            ) : (
              <Button
                size="sm"
                leadingIcon={<CheckCheck />}
                data-testid="bulk-complete"
                onClick={() => {
                  m.complete(refs(selectedRows));
                  clearSelection();
                }}
              >
                Complete
              </Button>
            )}
            {view === "snoozed" ? (
              <Button
                size="sm"
                leadingIcon={<RotateCcw />}
                onClick={() => {
                  m.unsnooze(refs(selectedRows));
                  clearSelection();
                }}
              >
                Unsnooze
              </Button>
            ) : null}
            {!isDone ? (
              <SnoozeMenu
                onSnooze={(until) => {
                  m.snooze(refs(selectedRows), until);
                  clearSelection();
                }}
                trigger={
                  <Button size="sm" leadingIcon={<Clock />} data-testid="bulk-snooze">
                    Snooze
                  </Button>
                }
              />
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" leadingIcon={<Flag />} data-testid="bulk-priority">
                  Priority
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Set priority</DropdownMenuLabel>
                {[...taskPriorities].reverse().map((p: TaskPriority) => (
                  <DropdownMenuItem
                    key={p}
                    onSelect={() => {
                      m.setPriority(refs(selectedRows), p);
                      clearSelection();
                    }}
                  >
                    <PriorityBadge priority={p} />
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="ghost" leadingIcon={<X />} onClick={clearSelection}>
              Clear
            </Button>
          </>
        ) : null}
      </section>

      <Table className="hidden md:block" aria-label="Tasks" data-testid="tasks-table">
        <TableHeader>
          <tr>
            <TableHead className="w-10 pr-0">
              <Checkbox
                aria-label={allSelected ? "Deselect all tasks" : "Select all tasks"}
                checked={allSelected ? true : someSelected ? "indeterminate" : false}
                onCheckedChange={(on) =>
                  setSelected(on ? new Set(visible.map((r) => r.task.id)) : new Set())
                }
              />
            </TableHead>
            <TableHead className="w-8 px-1">
              <span className="sr-only">Complete</span>
            </TableHead>
            <TableHead className="w-[42%] lg:w-[46%]">Task</TableHead>
            <TableHead>Account</TableHead>
            {showOwner ? <TableHead className="hidden lg:table-cell">Owner</TableHead> : null}
            <TableHead>
              {isDone ? "Completed" : view === "snoozed" ? "Snoozed until" : "Due"}
            </TableHead>
            <TableHead>Priority</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {visible.map((row) => {
            const { task, partner, owner } = row;
            const isSelected = selected.has(task.id);
            return (
              <TableRow
                key={task.id}
                interactive
                selected={isSelected}
                data-testid="task-row"
                data-task-id={task.id}
              >
                <TableCell className="w-10 pr-0">
                  <span className="relative z-[2] flex">
                    <Checkbox
                      aria-label={`Select “${row.title}”`}
                      checked={isSelected}
                      onCheckedChange={(on) => toggle(task.id, on)}
                    />
                  </span>
                </TableCell>
                <TableCell className="w-8 px-1">
                  <CompleteToggle
                    done={task.status === "done"}
                    title={row.title}
                    onToggle={() => toggleDone(row)}
                    data-testid="task-complete"
                  />
                </TableCell>
                <TableCell className="max-w-0 py-2">
                  <button
                    type="button"
                    onClick={() => openSheet(task.id)}
                    data-testid="task-open"
                    className={cn(
                      "block w-full truncate text-left font-medium outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-sm focus-visible:after:outline-2 focus-visible:after:outline-ring focus-visible:after:-outline-offset-2",
                      isDone ? "text-fg-muted line-through decoration-fg-subtle/60" : "text-fg",
                    )}
                  >
                    {row.title}
                  </button>
                  <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-caption text-fg-subtle">
                    <SourceBadge task={task} />
                    <ReminderIndicator remindAt={task.remindAt} />
                    {task.description ? (
                      <span className="min-w-0 truncate">{task.description}</span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="max-w-48 md:max-w-40 lg:max-w-56">
                  {partner ? (
                    <div className="flex min-w-0 flex-col items-start gap-1">
                      <Link
                        href={route(`/partners/${partner.id}`)}
                        className="focus-ring relative z-[2] max-w-full truncate rounded-sm text-small text-fg hover:underline"
                      >
                        {partner.name}
                      </Link>
                      <PartnerHealthBadge
                        status={partner.status}
                        score={partner.score}
                        band={partner.band}
                        size="sm"
                      />
                    </div>
                  ) : (
                    <span className="text-fg-subtle text-small">Internal</span>
                  )}
                </TableCell>
                {showOwner ? (
                  <TableCell className="hidden lg:table-cell">
                    {owner ? (
                      <span className="flex items-center gap-2 text-small">
                        <Avatar name={owner.name} size="sm" />
                        <span className="truncate">{owner.name.split(" ")[0]}</span>
                      </span>
                    ) : null}
                  </TableCell>
                ) : null}
                <TableCell className="whitespace-nowrap text-small">
                  <DueCell row={row} view={view} />
                </TableCell>
                <TableCell>
                  <PriorityBadge priority={task.priority} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <ul
        aria-label="Tasks"
        className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xs md:hidden [&>li+li]:border-line-subtle [&>li+li]:border-t"
      >
        {visible.map((row) => {
          const { task, partner, owner } = row;
          return (
            <li
              key={task.id}
              data-testid="task-card"
              data-task-id={task.id}
              className="relative flex gap-3 px-4 py-3.5 active:bg-hover"
            >
              <CompleteToggle
                done={task.status === "done"}
                title={row.title}
                onToggle={() => toggleDone(row)}
                className="mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => openSheet(task.id)}
                  className={cn(
                    "block w-full text-left font-medium outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-ring focus-visible:after:-outline-offset-2",
                    isDone ? "text-fg-muted line-through" : "text-fg",
                  )}
                >
                  {row.title}
                </button>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-fg-subtle">
                  {partner ? (
                    <Link
                      href={route(`/partners/${partner.id}`)}
                      className="focus-ring relative z-[2] rounded-sm text-fg-muted underline-offset-2 hover:underline"
                    >
                      {partner.name}
                    </Link>
                  ) : (
                    <span>Internal</span>
                  )}
                  <span aria-hidden="true">·</span>
                  <DueCell row={row} view={view} />
                  {showOwner && owner ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1">
                        <Avatar name={owner.name} size="xs" />
                        {owner.name.split(" ")[0]}
                      </span>
                    </>
                  ) : null}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={task.priority} />
                  <SourceBadge task={task} />
                  <ReminderIndicator remindAt={task.remindAt} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <TaskSheet
        row={sheetRow}
        open={sheetOpen && sheetRow !== null}
        onOpenChange={setSheetOpen}
        team={team}
        canReassign={canReassign}
      />
    </>
  );
}

function DueCell({ row, view }: { row: TaskRowData; view: TaskView }) {
  const { task } = row;
  if (view === "done") {
    return task.completedAt ? (
      <DateText value={task.completedAt} format="date" className="text-fg-muted" />
    ) : (
      <span>—</span>
    );
  }
  if (view === "snoozed" && task.snoozedUntil) {
    return (
      <span className="flex flex-col">
        <span className="text-fg">{weekdayShort(task.snoozedUntil)}</span>
        <span className="text-caption text-fg-subtle">
          due <DateText value={task.dueDate} format="short" />
        </span>
      </span>
    );
  }
  return (
    <span className="flex flex-col">
      <RelativeDate value={task.dueDate} due highlightOverdue reference={AS_OF} />
      <span className="hidden text-caption text-fg-subtle md:inline">
        {weekdayShort(task.dueDate)}
      </span>
    </span>
  );
}
