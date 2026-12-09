import { Check } from "lucide-react";
import { cn } from "@/components/ui/cn";

export interface StepperStep {
  key: string;
  label: string;
}

/**
 * Horizontal progress indicator for a linear wizard. Completed steps can be revisited when
 * `onSelect` is given (and `canSelect` allows it); the current step has aria-current="step".
 */
export function Stepper({
  steps,
  current,
  onSelect,
  canSelect,
}: {
  steps: StepperStep[];
  /** 0-based index of the current step. */
  current: number;
  onSelect?: (index: number) => void;
  canSelect?: (index: number) => boolean;
}) {
  return (
    <ol
      aria-label="Import steps"
      className="flex items-center gap-2 sm:gap-3"
      data-testid="import-stepper"
    >
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        const selectable = done && onSelect !== undefined && (canSelect?.(i) ?? true);
        const marker = (
          <span
            className={cn(
              "tabular flex size-6 shrink-0 items-center justify-center rounded-full border font-semibold text-caption transition-colors",
              done && "border-accent bg-accent text-fg-on-accent",
              active && "border-accent bg-accent-soft text-accent-fg ring-3 ring-accent/15",
              !(done || active) && "border-line-strong bg-surface text-fg-subtle",
            )}
            aria-hidden="true"
          >
            {done ? <Check className="size-3.5" strokeWidth={2.75} /> : i + 1}
          </span>
        );
        const text = (
          <span
            className={cn(
              "truncate font-medium text-small",
              active ? "text-fg" : done ? "text-fg-muted" : "text-fg-subtle",
              // Phones: only the current step's label is visible.
              !active && "max-sm:sr-only",
            )}
          >
            {step.label}
          </span>
        );
        const status = done ? " (completed)" : active ? "" : " (not started)";
        return (
          <li
            key={step.key}
            aria-current={active ? "step" : undefined}
            className={cn("flex min-w-0 items-center gap-2 sm:gap-3", active && "shrink-0")}
          >
            {selectable ? (
              <button
                type="button"
                onClick={() => onSelect?.(i)}
                className="focus-ring -m-1 flex min-w-0 items-center gap-2 rounded-md p-1 hover:[&>span:last-child]:text-fg"
              >
                {marker}
                {text}
                <span className="sr-only">
                  {status}, go back to step {i + 1}
                </span>
              </button>
            ) : (
              <span className="flex min-w-0 items-center gap-2">
                {marker}
                {text}
                <span className="sr-only">
                  Step {i + 1} of {steps.length}
                  {status}
                </span>
              </span>
            )}
            {i < steps.length - 1 ? (
              <span
                className={cn(
                  "h-px w-4 shrink-0 sm:w-8 lg:w-12",
                  done ? "bg-accent" : "bg-line-strong",
                )}
                aria-hidden="true"
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
