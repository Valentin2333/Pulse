"use client";

import {
  AlarmClock,
  ArrowRight,
  ListChecks,
  MoreHorizontal,
  Pencil,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { type FormEvent, useOptimistic, useState, useTransition } from "react";
import { route } from "@/components/shell/nav-config";
import { Badge, PriorityBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/components/ui/cn";
import { DateText, RelativeDate } from "@/components/ui/date-text";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { priorityLabel, taskSourceLabel } from "@/components/ui/labels";
import { SegmentedControl } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { completeTask, reopenTask, snoozeTask, updateTask } from "@/lib/actions/tasks";
import { AS_OF, addDays } from "@/lib/as-of";
import { formatDate } from "@/lib/format";
import { TaskPatchSchema, taskPriorities } from "@/lib/schemas";
import type { Task, TaskPatch, TaskPriority } from "@/lib/types";
import { AddTaskButton } from "./add-task-button";

const SNOOZE: { label: string; days: number }[] = [
  { label: "Tomorrow", days: 1 },
  { label: "In 3 days", days: 3 },
  { label: "Next week", days: 7 },
];

function EditTaskDialog({
  task,
  open,
  onOpenChange,
  onSave,
}: {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (patch: TaskPatch) => Promise<boolean>;
}) {
  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [pending, startTransition] = useTransition();
  const formId = `edit-task-${task.id}`;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = TaskPatchSchema.safeParse({ title, dueDate, priority });
    if (!parsed.success) {
      const next: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        next[key] = [...(next[key] ?? []), issue.message];
      }
      setErrors(next);
      return;
    }
    setErrors({});
    startTransition(async () => {
      if (await onSave(parsed.data)) onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title="Edit task"
        description="Quick edit. Full editing lives on the Tasks page."
      >
        <DialogBody>
          <form id={formId} onSubmit={submit} noValidate className="flex flex-col gap-4 pb-2">
            <Field label="Title" required error={errors.title}>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            </Field>
            <Field label="Due date" required error={errors.dueDate}>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </Field>
            <FieldGroup label="Priority">
              <SegmentedControl
                aria-label="Priority"
                value={priority}
                onValueChange={setPriority}
                options={taskPriorities.map((p) => ({ value: p, label: priorityLabel[p] }))}
              />
            </FieldGroup>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={pending}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TaskRow({ task }: { task: Task }) {
  const [optimistic, apply] = useOptimistic(task, (state, patch: TaskPatch) => ({
    ...state,
    ...patch,
  }));
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const t = optimistic;
  const done = t.status === "done";
  const snoozed = t.snoozedUntil !== null && t.snoozedUntil > AS_OF;

  const run = (patch: TaskPatch, action: () => ReturnType<typeof updateTask>, message: string) =>
    startTransition(async () => {
      apply(patch);
      const result = await action();
      if (!result.ok) toast.error(result.error);
      else toast.success(message, { description: task.title });
    });

  const save = (patch: TaskPatch) =>
    new Promise<boolean>((resolve) => {
      startTransition(async () => {
        apply(patch);
        const result = await updateTask({ id: task.id, patch });
        if (!result.ok) {
          toast.error(result.error);
          resolve(false);
          return;
        }
        toast.success("Task updated");
        resolve(true);
      });
    });

  return (
    <li
      className="flex items-start gap-3 px-4 py-3 sm:px-5"
      data-testid="task-row"
      data-status={t.status}
    >
      <span className="mt-0.5 flex pointer-coarse:mt-0">
        <Checkbox
          checked={done}
          onCheckedChange={(checked) =>
            checked
              ? run({ status: "done" }, () => completeTask(task.id), "Task completed")
              : run({ status: "open" }, () => reopenTask(task.id), "Task reopened")
          }
          aria-label={done ? `Reopen ${t.title}` : `Complete ${t.title}`}
        />
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={cn("text-body leading-snug", done ? "text-fg-subtle line-through" : "text-fg")}
        >
          {t.title}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-caption text-fg-subtle">
          {done ? (
            <span>
              Done {t.completedAt ? <DateText value={t.completedAt} format="short" /> : null}
            </span>
          ) : (
            <RelativeDate value={t.dueDate} due highlightOverdue />
          )}
          <PriorityBadge priority={t.priority} />
          {t.source !== "manual" ? <Badge size="sm">{taskSourceLabel[t.source]}</Badge> : null}
          {snoozed && !done ? (
            <Badge size="sm" tone="info" icon={<AlarmClock aria-hidden="true" />}>
              Snoozed to {formatDate(t.snoozedUntil ?? AS_OF)}
            </Badge>
          ) : null}
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton
            size="sm"
            aria-label={`More actions for ${t.title}`}
            icon={<MoreHorizontal aria-hidden="true" />}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {done ? (
            <DropdownMenuItem
              icon={<RotateCcw />}
              onSelect={() => run({ status: "open" }, () => reopenTask(task.id), "Task reopened")}
            >
              Reopen
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem icon={<Pencil />} onSelect={() => setEditing(true)}>
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Snooze</DropdownMenuLabel>
              {SNOOZE.map((s) => {
                const until = addDays(AS_OF, s.days);
                return (
                  <DropdownMenuItem
                    key={s.days}
                    icon={<AlarmClock />}
                    shortcut={formatDate(until).slice(0, -5)}
                    onSelect={() =>
                      run(
                        { snoozedUntil: until },
                        () => snoozeTask({ id: task.id, until }),
                        `Snoozed until ${formatDate(until)}`,
                      )
                    }
                  >
                    {s.label}
                  </DropdownMenuItem>
                );
              })}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {editing ? (
        <EditTaskDialog task={t} open={editing} onOpenChange={setEditing} onSave={save} />
      ) : null}
    </li>
  );
}

export function TasksTab({ partnerId, tasks }: { partnerId: string; tasks: Task[] }) {
  const open = tasks
    .filter((t) => t.status === "open")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const done = tasks
    .filter((t) => t.status === "done")
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  const overdue = open.filter((t) => t.dueDate < AS_OF).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-fg text-h2">Tasks on this account</h2>
          <p className="text-caption text-fg-subtle">
            {open.length} open{overdue > 0 ? ` · ${overdue} overdue` : ""} · {done.length} done
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={route("/tasks")}
            className="focus-ring inline-flex items-center gap-1 rounded-sm font-medium text-accent-fg text-small hover:underline"
          >
            All my tasks <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <AddTaskButton partnerId={partnerId} variant="primary" />
        </div>
      </div>

      {open.length === 0 ? (
        <EmptyState
          title="No open tasks"
          icon={<ListChecks />}
          action={<AddTaskButton partnerId={partnerId} variant="primary" label="Add a task" />}
        >
          Plan the next touchpoint so it shows up on My Day.
        </EmptyState>
      ) : (
        <section aria-label="Open tasks">
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface shadow-xs">
            {open.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </ul>
        </section>
      )}

      {done.length > 0 ? (
        <details className="group">
          <summary className="focus-ring inline-flex cursor-pointer list-none items-center gap-1.5 rounded-sm font-medium text-fg-muted text-small hover:text-fg [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Show {done.length} completed</span>
            <span className="hidden group-open:inline">Hide completed</span>
          </summary>
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface shadow-xs">
            {done.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
