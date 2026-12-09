"use client";

import { ArrowUpRight, X } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useId, useRef, useState, useTransition } from "react";
import { route } from "@/components/shell/nav-config";
import { Avatar } from "@/components/ui/avatar";
import { PartnerHealthBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { DateText } from "@/components/ui/date-text";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/radio-group";
import { Sheet, SheetBody, SheetContent, SheetFooter } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { updateTask } from "@/lib/actions/tasks";
import { TaskPatchSchema } from "@/lib/schemas";
import type { TaskPatch, TaskPriority, TaskStatus } from "@/lib/types";
import { isoToLocalInput, localInputToIso, type TaskOwnerRef, type TaskRowData } from "./helpers";
import { SourceBadge } from "./task-bits";

type Errors = Record<string, string[] | undefined>;

export function TaskSheet({
  row,
  open,
  onOpenChange,
  team,
  canReassign,
}: {
  row: TaskRowData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team: TaskOwnerRef[];
  /** Show the owner field (team scope / team lead). */
  canReassign: boolean;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title="Edit task"
        description={
          row?.partner ? `On ${row.partner.name}` : "Internal task – not tied to an account"
        }
        data-testid="task-sheet"
        className="md:max-w-lg"
      >
        {row ? (
          <TaskForm
            key={`${row.task.id}:${row.task.status}:${row.task.dueDate}:${row.task.priority}`}
            row={row}
            team={team}
            canReassign={canReassign}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function TaskForm({
  row,
  team,
  canReassign,
  onDone,
}: {
  row: TaskRowData;
  team: TaskOwnerRef[];
  canReassign: boolean;
  onDone: () => void;
}) {
  const { task, partner, owner } = row;
  const formId = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [reminder, setReminder] = useState(task.remindAt ? isoToLocalInput(task.remindAt) : "");
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [ownerId, setOwnerId] = useState(task.ownerId);
  const [snoozedUntil, setSnoozedUntil] = useState(task.snoozedUntil ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const remindAt = localInputToIso(reminder);
    if (reminder !== "" && remindAt === null) {
      setErrors({ remindAt: ["Enter a valid date and time"] });
      return;
    }
    const candidate: Record<string, unknown> = {};
    if (title !== task.title) candidate.title = title;
    if ((description.trim() || null) !== task.description) candidate.description = description;
    if (dueDate !== task.dueDate) candidate.dueDate = dueDate;
    if (remindAt !== (task.remindAt ? localInputToIso(isoToLocalInput(task.remindAt)) : null))
      candidate.remindAt = remindAt;
    if (priority !== task.priority) candidate.priority = priority;
    if (status !== task.status) candidate.status = status;
    if (ownerId !== task.ownerId) candidate.ownerId = ownerId;
    if ((snoozedUntil || null) !== task.snoozedUntil) candidate.snoozedUntil = snoozedUntil || null;

    const parsed = TaskPatchSchema.safeParse(candidate);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        next[key] = [...(next[key] ?? []), issue.message];
      }
      setErrors(next);
      setFormError(null);
      titleRef.current?.focus();
      return;
    }
    const patch: TaskPatch = parsed.data;
    if (Object.keys(patch).length === 0) {
      onDone();
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await updateTask({ id: task.id, patch });
      if (result.ok) {
        toast.success("Task updated", { description: result.data.title });
        onDone();
        return;
      }
      const next: Errors = {};
      for (const [key, value] of Object.entries(result.fieldErrors ?? {})) {
        next[key.replace(/^patch\./, "")] = value;
      }
      setErrors(next);
      setFormError(result.error);
    });
  };

  return (
    <form
      id={formId}
      onSubmit={submit}
      noValidate
      className="contents"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          e.currentTarget.requestSubmit();
        }
      }}
    >
      <SheetBody className="flex flex-col gap-4 pb-5">
        {formError ? (
          <Callout tone="critical" role="alert">
            {formError}
          </Callout>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-sunken/60 px-3 py-2.5 text-small">
          {partner ? (
            <>
              <Link
                href={route(`/partners/${partner.id}`)}
                className="focus-ring inline-flex items-center gap-1 rounded-sm font-medium text-fg hover:underline"
              >
                {partner.name}
                <ArrowUpRight className="size-3.5 text-fg-subtle" aria-hidden="true" />
              </Link>
              <PartnerHealthBadge
                status={partner.status}
                score={partner.score}
                band={partner.band}
                size="sm"
              />
            </>
          ) : (
            <span className="text-fg-muted">No account</span>
          )}
          <span className="ml-auto">
            <SourceBadge task={task} showManual />
          </span>
        </div>

        <Field label="Title" required error={errors.title}>
          <Input
            ref={titleRef}
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoComplete="off"
            data-testid="task-sheet-title"
          />
        </Field>
        <Field label="Description" labelAside="Optional" error={errors.description}>
          <Textarea
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Context, links, next step…"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due date" required error={errors.dueDate}>
            <Input
              type="date"
              name="dueDate"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              data-testid="task-sheet-due"
            />
          </Field>
          <Field
            label="Reminder"
            labelAside="Optional"
            error={errors.remindAt}
            hint="Shows in the bell and fires in your calendar."
          >
            <Input
              type="datetime-local"
              name="remindAt"
              value={reminder}
              onChange={(e) => setReminder(e.target.value)}
              trailing={
                reminder ? (
                  <IconButton
                    aria-label="Remove reminder"
                    size="sm"
                    className="size-6 pointer-coarse:size-8"
                    icon={<X />}
                    onClick={() => setReminder("")}
                  />
                ) : undefined
              }
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldGroup label="Priority" error={errors.priority}>
            <SegmentedControl
              aria-label="Priority"
              fullWidth
              value={priority}
              onValueChange={setPriority}
              options={[
                { value: "low", label: "Low" },
                { value: "med", label: "Medium" },
                { value: "high", label: "High" },
              ]}
            />
          </FieldGroup>
          <FieldGroup label="Status" error={errors.status}>
            <SegmentedControl
              aria-label="Status"
              fullWidth
              value={status}
              onValueChange={setStatus}
              options={[
                { value: "open", label: "Open" },
                { value: "done", label: "Done" },
              ]}
            />
          </FieldGroup>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {canReassign ? (
            <Field label="Owner" error={errors.ownerId}>
              <NativeSelect value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
                {team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          ) : null}
          <Field
            label="Snoozed until"
            labelAside="Optional"
            error={errors.snoozedUntil}
            hint="Hidden from My Day until this date."
          >
            <Input
              type="date"
              name="snoozedUntil"
              value={snoozedUntil}
              onChange={(e) => setSnoozedUntil(e.target.value)}
            />
          </Field>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-line border-t pt-4 text-small">
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-caption text-fg-subtle">Owner</dt>
            <dd className="flex items-center gap-1.5 text-fg">
              {owner ? (
                <>
                  <Avatar name={owner.name} size="xs" />
                  <span className="truncate">{owner.name}</span>
                </>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-caption text-fg-subtle">Created</dt>
            <dd className="text-fg">
              <DateText value={task.createdAt} format="datetime" />
            </dd>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-caption text-fg-subtle">Completed</dt>
            <dd className="text-fg">
              {task.completedAt ? <DateText value={task.completedAt} format="datetime" /> : "—"}
            </dd>
          </div>
          {task.playbookKey ? (
            <div className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-caption text-fg-subtle">Playbook step</dt>
              <dd className="truncate font-mono text-caption text-fg">{task.playbookKey}</dd>
            </div>
          ) : null}
        </dl>
      </SheetBody>
      <SheetFooter>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" loading={pending} data-testid="task-sheet-save">
          Save changes
        </Button>
      </SheetFooter>
    </form>
  );
}
