import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "./cn";

export { EmptyState } from "./empty-state";

export interface Breadcrumb {
  label: ReactNode;
  /** Omit for the current page. */
  href?: string;
}

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Buttons on the right (stack under the title on phones). */
  actions?: ReactNode;
  breadcrumbs?: Breadcrumb[];
  /** Small line above the title (e.g. status badges or "Account 360"). */
  eyebrow?: ReactNode;
  /** Extra row under the description (meta chips, avatars, tabs). */
  children?: ReactNode;
  /**
   * Element for the title. Pages keep the default h1; use "p" (or "h2") for demos and previews
   * so the page still has exactly one h1.
   */
  titleAs?: "h1" | "h2" | "p";
  className?: string;
}

/** Page title block. One per page; renders the page's <h1>. */
export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  eyebrow,
  children,
  titleAs: Title = "h1",
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("mb-6 md:mb-8", className)}>
      {breadcrumbs && breadcrumbs.length > 0 ? <Breadcrumbs items={breadcrumbs} /> : null}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          {eyebrow ? <div className="mb-2 flex flex-wrap items-center gap-2">{eyebrow}</div> : null}
          <Title className="text-balance text-fg text-h1 md:text-[1.75rem] md:leading-9">
            {title}
          </Title>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-pretty text-body text-fg-muted">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      {children ? <div className="mt-4">{children}</div> : null}
    </header>
  );
}

export function Breadcrumbs({ items, className }: { items: Breadcrumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn("mb-3", className)}>
      <ol className="flex flex-wrap items-center gap-1 text-small text-fg-subtle">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li
              key={typeof item.label === "string" ? item.label : i}
              className="flex items-center gap-1"
            >
              {item.href && !last ? (
                <Link
                  href={item.href as Route}
                  className="focus-ring rounded-sm transition-colors hover:text-fg"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "text-fg-muted" : undefined}
                >
                  {item.label}
                </span>
              )}
              {last ? null : (
                <ChevronRight className="size-3.5 text-fg-disabled" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
