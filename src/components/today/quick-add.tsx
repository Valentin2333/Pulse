"use client";

import { Plus, Zap } from "lucide-react";
import { type FormEvent, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { createTask } from "@/lib/actions/tasks";
import { AS_OF, addDays } from "@/lib/as-of";
import { NewTaskSchema } from "@/lib/schemas";
import type { TaskPriority } from "@/lib/types";
import { nextMonday, weekdayShort } from "../tasks/helpers";

const QuickAddSchema = NewTaskSchema.pick({ title: true, dueDate: true, priority: true });
type Errors = Partial<Record<"title" | "dueDate" | "priority", string>>;

const PRESETS = [
  { label: "Today", date: AS_OF },
  { label: "Tomorrow", date: addDays(AS_OF, 1) },
  { label: "Next Mon", date: nextMonday(AS_OF) },
];

export function QuickAdd() {
  const titleRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(AS_OF);
  const [priority, setPriority] = useState<TaskPriority>("med");
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = QuickAddSchema.safeParse({ title, dueDate, priority });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "title" || key === "dueDate" || key === "priority") next[key] ??= issue.message;
      }
      setErrors(next);
      if (next.title) titleRef.current?.focus();
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await createTask(parsed.data);
      if (result.ok) {
        toast.success("Task added", {
          description: `${result.data.title} · ${weekdayShort(result.data.dueDate)}`,
        });
        setTitle("");
        setPriority("med");
        titleRef.current?.focus();
      } else {
        const fe = result.fieldErrors ?? {};
        setErrors({ title: fe.title?.[0], dueDate: fe.dueDate?.[0], priority: fe.priority?.[0] });
        toast.error("Could not add the task", { description: result.error });
      }
    });
  };

  return (
    <Card aria-labelledby="quick-add-heading" data-testid="quick-add">
      <CardHeader
        id="quick-add-heading"
        title="Quick add"
        icon={<Zap />}
        description="Capture a follow-up before it slips"
      />
      <form onSubmit={submit} noValidate className="flex flex-col gap-3 px-4 pt-3 pb-4 sm:px-5">
        <Field label="Task" hideLabel error={errors.title}>
          <Input
            ref={titleRef}
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Send QBR deck to Selkie"
            autoComplete="off"
            data-testid="quick-add-title"
          />
        </Field>
        <Field label="Due date" error={errors.dueDate}>
          <div className="flex flex-col gap-2">
            <Input
              type="date"
              name="dueDate"
              value={dueDate}
              min={AS_OF}
              onChange={(e) => setDueDate(e.target.value)}
              data-testid="quick-add-due"
            />
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setDueDate(p.date)}
                  aria-pressed={dueDate === p.date}
                  className="focus-ring h-6 rounded-full border border-line px-2 font-medium text-caption text-fg-muted transition-colors hover:border-line-strong hover:text-fg aria-pressed:border-accent-line aria-pressed:bg-accent-soft aria-pressed:text-accent-fg pointer-coarse:h-8"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </Field>
        <div className="flex items-end gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="font-medium text-fg text-small" id="quick-add-priority">
              Priority
            </span>
            <SegmentedControl<TaskPriority>
              aria-label="Priority"
              fullWidth
              size="sm"
              value={priority}
              onValueChange={setPriority}
              options={[
                { value: "low", label: "Low" },
                { value: "med", label: "Med" },
                { value: "high", label: "High" },
              ]}
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            loading={pending}
            leadingIcon={<Plus />}
            data-testid="quick-add-submit"
          >
            Add
          </Button>
        </div>
      </form>
    </Card>
  );
}
