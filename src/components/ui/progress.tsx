import type { ReactNode } from "react";
import { toneSolidClass } from "./badge";
import { cn } from "./cn";
import { canonicalTone, type Tone } from "./labels";

export interface ProgressProps {
  value: number;
  max?: number;
  tone?: Tone;
  size?: "xs" | "sm" | "md";
  /** Accessible name (required when no visible label is associated). */
  "aria-label"?: string;
  /** Text read instead of the raw number, e.g. "3 of 5 steps". */
  valueText?: string;
  className?: string;
}

/** Linear progress / meter bar. Rendered as role="progressbar" with aria-valuenow. */
export function Progress({
  value,
  max = 100,
  tone = "accent",
  size = "sm",
  valueText,
  className,
  ...rest
}: ProgressProps) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      aria-label={rest["aria-label"]}
      className={cn(
        "w-full overflow-hidden rounded-full bg-gray-4 dark:bg-gray-5",
        size === "xs" ? "h-1" : size === "sm" ? "h-1.5" : "h-2",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-standard",
          toneSolidClass[canonicalTone(tone)],
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Labelled meter: label + value on one line, bar below. */
export function Meter({
  label,
  value,
  max = 100,
  display,
  hint,
  tone = "accent",
  className,
}: {
  label: ReactNode;
  value: number;
  max?: number;
  /** Formatted value shown on the right, e.g. "19 / 20". Defaults to value / max. */
  display?: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const text = typeof display === "string" ? display : `${value} of ${max}`;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3 text-small">
        <span className="font-medium text-fg">{label}</span>
        <span className="tabular text-fg-muted">{display ?? `${value} / ${max}`}</span>
      </div>
      <Progress
        value={value}
        max={max}
        tone={tone}
        aria-label={typeof label === "string" ? label : undefined}
        valueText={text}
      />
      {hint ? <p className="text-caption text-fg-subtle">{hint}</p> : null}
    </div>
  );
}
