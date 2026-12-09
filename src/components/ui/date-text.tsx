import { AS_OF } from "@/lib/as-of";
import {
  formatDate,
  formatDateShort,
  formatDateTime,
  formatDue,
  formatRelativeDate,
} from "@/lib/format";
import { cn } from "./cn";

export type DateFormat = "date" | "short" | "datetime" | "relative" | "due";

/**
 * A `<time>` element with a consistent format and the full date as a tooltip.
 * `relative` / `due` are computed against the demo clock (AS_OF), never the real clock.
 */
export function DateText({
  value,
  format = "date",
  reference = AS_OF,
  className,
}: {
  /** ISO date or timestamp. */
  value: string;
  format?: DateFormat;
  reference?: string;
  className?: string;
}) {
  const text =
    format === "date"
      ? formatDate(value)
      : format === "short"
        ? formatDateShort(value)
        : format === "datetime"
          ? formatDateTime(value, "UTC")
          : format === "due"
            ? formatDue(value, reference)
            : formatRelativeDate(value, reference);
  const full = value.length > 10 ? formatDateTime(value, "UTC") : formatDate(value);
  return (
    <time dateTime={value} title={full} className={cn("whitespace-nowrap", className)}>
      {text}
    </time>
  );
}

/** Relative date ("in 3 days", "yesterday") against AS_OF; overdue dates can be highlighted. */
export function RelativeDate({
  value,
  reference = AS_OF,
  highlightOverdue = false,
  due = false,
  className,
}: {
  value: string;
  reference?: string;
  /** Colour past dates critical (for due dates of open work). */
  highlightOverdue?: boolean;
  /** Phrase as a due date ("Due today", "Overdue by 2 days"). */
  due?: boolean;
  className?: string;
}) {
  const overdue = value.slice(0, 10) < reference.slice(0, 10);
  return (
    <DateText
      value={value}
      reference={reference}
      format={due ? "due" : "relative"}
      className={cn(highlightOverdue && overdue && "font-medium text-critical-fg", className)}
    />
  );
}
