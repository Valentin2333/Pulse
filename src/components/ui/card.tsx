import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  as: Tag = "section",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article" | "li";
  "aria-labelledby"?: string;
  "aria-label"?: string;
  "data-testid"?: string;
}) {
  return (
    <Tag {...rest} className={`rounded-xl border border-line bg-surface shadow-card ${className}`}>
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  id,
  description,
  action,
  className = "",
}: {
  title: ReactNode;
  id?: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5 ${className}`}
    >
      <div className="min-w-0">
        <h2 id={id} className="font-semibold text-fg text-sm tracking-tight">
          {title}
        </h2>
        {description ? <p className="mt-0.5 text-fg-subtle text-xs">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
