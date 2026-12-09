import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { buttonClass } from "./button";
import { cn } from "./cn";

/**
 * Simple previous / next pagination with "Showing 1–25 of 60". URL-driven: pass `hrefFor`.
 */
export function Pagination({
  page,
  pageSize,
  total,
  hrefFor,
  className,
  itemLabel = "results",
}: {
  /** 1-based page. */
  page: number;
  pageSize: number;
  total: number;
  hrefFor: (page: number) => string;
  className?: string;
  itemLabel?: string;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const prev = page > 1 ? hrefFor(page - 1) : null;
  const next = page < pageCount ? hrefFor(page + 1) : null;
  const disabled = "pointer-events-none opacity-40";
  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center justify-between gap-3 pt-3", className)}
    >
      <p className="tabular text-caption text-fg-subtle">
        {from}–{to} of {total} {itemLabel}
      </p>
      <div className="flex items-center gap-1.5">
        <Link
          href={(prev ?? hrefFor(page)) as Route}
          aria-disabled={prev === null || undefined}
          tabIndex={prev === null ? -1 : undefined}
          className={cn(
            buttonClass({ variant: "secondary", size: "sm" }),
            prev === null && disabled,
          )}
          scroll={false}
        >
          <ChevronLeft aria-hidden="true" />
          Previous
        </Link>
        <span className="tabular px-1 text-caption text-fg-subtle">
          {page} / {pageCount}
        </span>
        <Link
          href={(next ?? hrefFor(page)) as Route}
          aria-disabled={next === null || undefined}
          tabIndex={next === null ? -1 : undefined}
          className={cn(
            buttonClass({ variant: "secondary", size: "sm" }),
            next === null && disabled,
          )}
          scroll={false}
        >
          Next
          <ChevronRight aria-hidden="true" />
        </Link>
      </div>
    </nav>
  );
}
