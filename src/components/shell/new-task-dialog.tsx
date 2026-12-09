"use client";

import { type FormEvent, useEffect, useId, useState, useTransition } from "react";
import { HealthBandBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Combobox } from "@/components/ui/combobox";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { SegmentedControl } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { createTask } from "@/lib/actions/tasks";
import { AS_OF } from "@/lib/as-of";
import { NewTaskSchema } from "@/lib/schemas";
import type { TaskPriority } from "@/lib/types";
import type { NewTaskDefaults } from "./shell-context";
import type { ShellPartner } from "./types";

type ReminderMode = "none" | "morning" | "custom";
type Errors = Record<string, string[] | undefined>;

const ClientSchema = NewTaskSchema.omit({ ownerId: true, source: true, playbookKey: true });

/** "2026-11-30" + "09:00" in the viewer's zone → ISO timestamp. */
function localToIso(date: string, time: string): string | null {
  const d = new Date(`${date}T${time}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function NewTaskDialog({
  open,
  onOpenChange,
  partners,
  defaults,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partners: ShellPartner[];
  defaults: NewTaskDefaults;
}) {
  const formId = useId();
  const [title, setTitle] = useState("");
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState(AS_OF);
  const [priority, setPriority] = useState<TaskPriority>("med");
  const [reminder, setReminder] = useState<ReminderMode>("none");
  const [customReminder, setCustomReminder] = useState(`${AS_OF}T09:00`);
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Reset to the given defaults every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setTitle(defaults.title ?? "");
    setPartnerId(defaults.partnerId ?? null);
    setDueDate(defaults.dueDate ?? AS_OF);
    setPriority("med");
    setReminder("none");
    setCustomReminder(`${defaults.dueDate ?? AS_OF}T09:00`);
    setDescription("");
    setErrors({});
    setFormError(null);
  }, [open, defaults]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let remindAt: string | null = null;
    if (reminder === "morning") remindAt = localToIso(dueDate, "09:00");
    if (reminder === "custom")
      remindAt = customReminder
        ? localToIso(customReminder.slice(0, 10), customReminder.slice(11, 16))
        : null;
    const input = { title, partnerId, dueDate, priority, remindAt, description };
    const local = ClientSchema.safeParse(input);
    if (!local.success) {
      const next: Errors = {};
      for (const issue of local.error.issues) {
        const key = String(issue.path[0] ?? "form");
        next[key] = [...(next[key] ?? []), issue.message];
      }
      if (reminder === "custom" && remindAt === null)
        next.remindAt = ["Pick a reminder date and time"];
      setErrors(next);
      setFormError(null);
      return;
    }
    if (reminder === "custom" && remindAt === null) {
      setErrors({ remindAt: ["Pick a reminder date and time"] });
      return;
    }
    startTransition(async () => {
      const result = await createTask(input);
      if (result.ok) {
        const partner = partners.find((p) => p.id === partnerId);
        toast.success("Task added", {
          description: partner ? `${result.data.title} · ${partner.name}` : result.data.title,
        });
        onOpenChange(false);
      } else {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
      }
    });
  };

  const options = partners.map((p) => ({
    value: p.id,
    label: p.name,
    keywords: p.ownerName ? [p.ownerName] : [],
    meta: p.status === "churned" ? undefined : <HealthBandBadge band={p.band} size="sm" />,
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="New task"
        description="Add a follow-up or reminder. It shows up in My Day on the due date."
        size="md"
      >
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
          <DialogBody className="flex flex-col gap-4 pb-4">
            {formError ? (
              <Callout tone="critical" role="alert">
                {formError}
              </Callout>
            ) : null}
            <Field label="Title" required error={errors.title}>
              <Input
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Send renewal proposal"
                autoComplete="off"
                autoFocus
              />
            </Field>
            <Field
              label="Partner"
              hint="Optional – leave empty for internal work."
              error={errors.partnerId}
            >
              <Combobox
                options={options}
                value={partnerId}
                onValueChange={setPartnerId}
                placeholder="No account"
                searchPlaceholder="Search partners…"
                emptyText="No partner matches"
                allowClear
                clearLabel="No account"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Due date" required error={errors.dueDate}>
                <Input
                  type="date"
                  name="dueDate"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </Field>
              <FieldGroup label="Priority">
                <SegmentedControl
                  aria-label="Priority"
                  fullWidth
                  value={priority}
                  onValueChange={setPriority}
                  className="h-9 pointer-coarse:h-10"
                  options={[
                    { value: "low", label: "Low" },
                    { value: "med", label: "Medium" },
                    { value: "high", label: "High" },
                  ]}
                />
              </FieldGroup>
            </div>
            <FieldGroup label="Reminder" error={errors.remindAt}>
              <div className="flex flex-col gap-2">
                <SegmentedControl
                  aria-label="Reminder"
                  fullWidth
                  value={reminder}
                  onValueChange={setReminder}
                  options={[
                    { value: "none", label: "None" },
                    { value: "morning", label: "9:00 on due date" },
                    { value: "custom", label: "Custom" },
                  ]}
                />
                {reminder === "custom" ? (
                  <Input
                    type="datetime-local"
                    aria-label="Reminder date and time"
                    value={customReminder}
                    onChange={(e) => setCustomReminder(e.target.value)}
                    aria-invalid={errors.remindAt ? true : undefined}
                  />
                ) : null}
              </div>
            </FieldGroup>
            <Field label="Description" error={errors.description} labelAside="Optional">
              <Textarea
                name="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Context, links, next step…"
                rows={3}
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <p className="mr-auto hidden items-center gap-1 text-caption text-fg-subtle md:flex">
              <Kbd>Ctrl</Kbd>
              <Kbd>↵</Kbd> to save
            </p>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={pending}>
              Add task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
