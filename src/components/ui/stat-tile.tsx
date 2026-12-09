import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "./cn";

export interface StatTileProps {
  label: ReactNode;
  /** Pre-formatted value, e.g. "$63.9M". */
  value: ReactNode;
  /** Small unit or denominator after the value, e.g. "/ 11". */
  unit?: ReactNode;
  /** A <Delta> or short trend text. */
  delta?: ReactNode;
  /** Muted context after the delta, e.g. "vs prev. 30d". */
  hint?: ReactNode;
  icon?: ReactNode;
  /** Optional footer slot (sparkline, meter, link). */
  footer?: ReactNode;
  /** Makes the whole tile a link (internal route). */
  href?: string;
  /** `card` (default) or `plain` for use inside an existing card / KPI strip. */
  variant?: "card" | "plain";
  className?: string;
  "data-testid"?: string;
}

/** KPI tile: label, headline number, delta + context. Numbers use proportional figures. */
export function StatTile({
  label,
  value,
  unit,
  delta,
  hint,
  icon,
  footer,
  href,
  variant = "card",
  className,
  ...rest
}: StatTileProps) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate font-medium text-fg-muted text-small">{label}</p>
        {icon ? (
          <span className="flex text-fg-subtle [&_svg]:size-4" aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2 flex items-baseline gap-1.5 text-fg">
        <span className="font-semibold text-[1.625rem] leading-8 tracking-tight">{value}</span>
        {unit ? <span className="text-body text-fg-subtle">{unit}</span> : null}
      </p>
      {delta || hint ? (
        <p className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 text-caption text-fg-subtle">
          {delta}
          {hint ? <span className="truncate">{hint}</span> : null}
        </p>
      ) : null}
      {footer ? <div className="mt-3">{footer}</div> : null}
    </>
  );
  const classes = cn(
    "flex min-w-0 flex-col",
    variant === "card" && "rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5",
    href &&
      "focus-ring transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-md",
    className,
  );
  if (href) {
    return (
      <Link href={href as Route} className={classes} {...rest}>
        {body}
      </Link>
    );
  }
  return (
    <div className={classes} {...rest}>
      {body}
    </div>
  );
}

/** Responsive KPI grid: 2 columns on phones, up to `columns` on desktop. */
export function StatGrid({
  children,
  columns = 4,
  className,
}: {
  children: ReactNode;
  columns?: 2 | 3 | 4 | 5;
  className?: string;
}) {
  const cols: Record<number, string> = {
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
    5: "lg:grid-cols-5",
  };
  return (
    <div className={cn("grid grid-cols-2 gap-3 lg:gap-4", cols[columns], className)}>
      {children}
    </div>
  );
}
