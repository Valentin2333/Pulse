"use client";

import { AlarmClock, BellRing, Check, Clock, Workflow } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { taskSourceLabel } from "@/components/ui/labels";
import { Tooltip } from "@/components/ui/tooltip";
import { AS_OF } from "@/lib/as-of";
import { formatDateTime } from "@/lib/format";
import type { Task } from "@/lib/types";
import { snoozeOptions, stepKeyOf } from "./helpers";

/** Source chip. Playbook tasks show their step, e.g. "Playbook T-60". Manual tasks show nothing. */
export function SourceBadge({
  task,
  showManual = false,
}: {
  task: Pick<Task, "source" | "playbookKey">;
  showManual?: boolean;
}) {
  if (task.source === "manual" && !showManual) return null;
  if (task.source === "playbook") {
    const step = stepKeyOf(task.playbookKey);
    return (
      <Badge tone="accent" size="sm" icon={<Workflow aria-hidden="true" />}>
        {step ? `Playbook ${step}` : "Playbook"}
      </Badge>
    );
  }
  if (task.source === "alert") {
    return (
      <Badge tone="warning" size="sm" icon={<BellRing aria-hidden="true" />}>
        {taskSourceLabel.alert}
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" size="sm">
      {taskSourceLabel[task.source]}
    </Badge>
  );
}

/** Alarm icon with the reminder time in a tooltip (time in the viewer's zone). */
export function ReminderIndicator({ remindAt }: { remindAt: string | null }) {
  if (remindAt === null) return null;
  const label = `Reminder ${formatDateTime(remindAt)}`;
  return (
    <Tooltip content={label}>
      <button
        type="button"
        aria-label={label}
        className="focus-ring relative z-[2] inline-flex size-5 items-center justify-center rounded-sm text-fg-subtle hover:text-fg"
      >
        <AlarmClock className="size-3.5" aria-hidden="true" />
      </button>
    </Tooltip>
  );
}

/** Round "complete" toggle: an empty circle that fills with a check on hover / when done. */
export function CompleteToggle({
  done,
  title,
  onToggle,
  disabled,
  className,
  "data-testid": testId,
}: {
  done: boolean;
  title: string;
  onToggle: () => void;
  disabled?: boolean;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <button
      type="button"
      aria-label={done ? `Reopen “${title}”` : `Complete “${title}”`}
      onClick={onToggle}
      disabled={disabled}
      data-testid={testId}
      className={cn(
        "group/complete focus-ring relative z-[2] inline-flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-[background-color,border-color,color] duration-150 before:absolute before:-inset-2.5 before:content-[''] disabled:opacity-50",
        done
          ? "border-positive bg-positive text-white"
          : "border-line-strong bg-surface text-transparent hover:border-positive hover:text-positive-fg dark:bg-sunken",
        className,
      )}
    >
      <Check className="size-3" strokeWidth={3} aria-hidden="true" />
    </button>
  );
}

/** Snooze presets menu. `trigger` must be a single focusable element. */
export function SnoozeMenu({
  onSnooze,
  trigger,
  align = "end",
}: {
  onSnooze: (until: string) => void;
  trigger: ReactNode;
  align?: "start" | "end";
}) {
  const options = snoozeOptions(AS_OF);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-56" data-testid="snooze-menu">
        <DropdownMenuLabel>Snooze until</DropdownMenuLabel>
        {options.map((o) => (
          <DropdownMenuItem
            key={o.key}
            icon={<Clock aria-hidden="true" />}
            shortcut={o.hint}
            onSelect={() => onSnooze(o.until)}
          >
            {o.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
