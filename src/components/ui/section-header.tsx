import type { ReactNode } from "react";
import { cn } from "./cn";

/** Heading for a section of a page (h2), with optional count, description and actions. */
export function SectionHeader({
  title,
  id,
  description,
  count,
  actions,
  level = 2,
  className,
}: {
  title: ReactNode;
  id?: string;
  description?: ReactNode;
  /** Shown muted after the title, e.g. 12. */
  count?: number;
  actions?: ReactNode;
  level?: 2 | 3;
  className?: string;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className={cn("mb-3 flex items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <Heading
          id={id}
          className={cn("flex items-baseline gap-2 text-fg", level === 2 ? "text-h2" : "text-h3")}
        >
          {title}
          {count !== undefined ? (
            <span className="tabular font-normal text-body text-fg-subtle">{count}</span>
          ) : null}
        </Heading>
        {description ? <p className="mt-0.5 text-fg-muted text-small">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
