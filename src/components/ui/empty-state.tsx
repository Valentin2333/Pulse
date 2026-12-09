import type { ReactNode } from "react";
import { cn } from "./cn";

export interface EmptyStateProps {
  title: string;
  icon?: ReactNode;
  /** One or two sentences: why it is empty and what to do. */
  children?: ReactNode;
  description?: ReactNode;
  /** Primary (and optional secondary) action buttons. */
  action?: ReactNode;
  /** `card`: dashed bordered box (default). `plain`: inside an existing card. */
  variant?: "card" | "plain";
  size?: "sm" | "md";
  className?: string;
}

/** Calm empty state: icon, title, short explanation, one clear next action. */
export function EmptyState({
  title,
  icon,
  children,
  description,
  action,
  variant = "card",
  size = "md",
  className,
}: EmptyStateProps) {
  const body = description ?? children;
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        size === "md" ? "gap-2 px-6 py-12" : "gap-1.5 px-4 py-8",
        variant === "card" && "rounded-xl border border-line-strong border-dashed bg-surface/60",
        className,
      )}
    >
      {icon ? (
        <div
          className={cn(
            "mb-1 flex items-center justify-center rounded-xl border border-line bg-surface text-fg-subtle shadow-xs",
            size === "md" ? "size-10 [&_svg]:size-5" : "size-8 [&_svg]:size-4",
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
      ) : null}
      <p className={cn("font-medium text-fg", size === "md" ? "text-h3" : "text-body")}>{title}</p>
      {body ? <div className="max-w-sm text-pretty text-fg-muted text-small">{body}</div> : null}
      {action ? (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">{action}</div>
      ) : null}
    </div>
  );
}
