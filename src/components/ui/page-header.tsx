import type { ReactNode } from "react";
import { AS_OF } from "@/lib/as-of";
import { formatDate } from "@/lib/format";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <h1 className="text-balance font-semibold text-2xl text-fg tracking-tight md:text-[28px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-pretty text-fg-muted text-sm">{description}</p>
        ) : null}
        <p className="mt-1 text-fg-subtle text-xs lg:hidden">
          Data as of <time dateTime={AS_OF}>{formatDate(AS_OF)}</time>
        </p>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-line border-dashed bg-surface px-6 py-12 text-center">
      {icon ? (
        <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-surface-2 text-fg-subtle">
          {icon}
        </div>
      ) : null}
      <p className="font-medium text-fg text-sm">{title}</p>
      {children ? <div className="max-w-sm text-fg-subtle text-sm">{children}</div> : null}
    </div>
  );
}
