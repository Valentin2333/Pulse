import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatSignedPercent } from "@/lib/format";

/**
 * Signed change with direction arrow. Colour = direction × whether up is good;
 * the sign and arrow carry the meaning, so colour is never alone.
 */
export function Delta({
  value,
  upIsGood = true,
  className = "",
  label,
}: {
  value: number;
  upIsGood?: boolean;
  className?: string;
  /** Visually hidden context, e.g. "vs previous 30 days". */
  label?: string;
}) {
  const text = formatSignedPercent(value);
  const flat = text === "0.0%";
  const good = flat ? null : value > 0 === upIsGood;
  const Icon = flat ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight;
  const color = good === null ? "text-fg-subtle" : good ? "text-good-fg" : "text-crit-fg";
  return (
    <span
      className={`tabular inline-flex items-center gap-0.5 whitespace-nowrap font-medium ${color} ${className}`}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" strokeWidth={2.25} />
      {text}
      {label ? <span className="sr-only"> {label}</span> : null}
    </span>
  );
}
