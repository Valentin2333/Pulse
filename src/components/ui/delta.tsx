import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatNumber, formatSignedPercent, MINUS } from "@/lib/format";
import { cn } from "./cn";

export type DeltaFormat = "percent" | "points" | "number";

function formatDelta(value: number, format: DeltaFormat, digits: number): string {
  if (format === "percent") return formatSignedPercent(value, digits);
  const rounded = Number(value.toFixed(digits));
  if (rounded === 0) return format === "points" ? "0 pts" : "0";
  const sign = rounded > 0 ? "+" : MINUS;
  const abs =
    format === "number" ? formatNumber(Math.abs(rounded)) : Math.abs(rounded).toFixed(digits);
  return `${sign}${abs}${format === "points" ? " pts" : ""}`;
}

/**
 * Signed change with direction arrow. Colour = direction × whether up is good;
 * the sign and arrow carry the meaning, so colour is never alone.
 */
export function Delta({
  value,
  upIsGood = true,
  format = "percent",
  digits = format === "percent" ? 1 : 0,
  size = "sm",
  className,
  label,
}: {
  /** Percent: a fraction (0.05 = +5.0%). Points / number: the raw difference. */
  value: number;
  upIsGood?: boolean;
  format?: DeltaFormat;
  digits?: number;
  size?: "xs" | "sm";
  className?: string;
  /** Visually hidden context, e.g. "vs previous 30 days". */
  label?: string;
}) {
  const text = formatDelta(value, format, digits);
  const flat = !/[1-9]/.test(text);
  const good = flat ? null : value > 0 === upIsGood;
  const Icon = flat ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight;
  const color = good === null ? "text-fg-subtle" : good ? "text-positive-fg" : "text-critical-fg";
  return (
    <span
      className={cn(
        "tabular inline-flex items-center gap-0.5 whitespace-nowrap font-medium",
        size === "sm" ? "text-small" : "text-caption",
        color,
        className,
      )}
    >
      <Icon
        className={size === "sm" ? "size-3.5 shrink-0" : "size-3 shrink-0"}
        aria-hidden="true"
        strokeWidth={2.25}
      />
      {text}
      {label ? <span className="sr-only"> {label}</span> : null}
    </span>
  );
}
