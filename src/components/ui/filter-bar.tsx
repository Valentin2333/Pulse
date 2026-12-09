import type { ReactNode } from "react";
import { cn } from "./cn";

/**
 * One row of filters above a list or chart. Wraps on small screens; on phones it becomes a
 * horizontally scrollable strip when `scroll` is set.
 *
 *   <FilterBar>
 *     <FilterBarSearch><Input leadingIcon={<Search/>} … /></FilterBarSearch>
 *     <NativeSelect size="sm" …/>
 *     <FilterBarSpacer />
 *     <FilterBarCount>11 partners</FilterBarCount>
 *   </FilterBar>
 */
export function FilterBar({
  children,
  className,
  scroll = false,
  "aria-label": ariaLabel = "Filters",
}: {
  children: ReactNode;
  className?: string;
  /** Single scrollable row on phones instead of wrapping. */
  scroll?: boolean;
  "aria-label"?: string;
}) {
  return (
    <search aria-label={ariaLabel} className={cn("mb-4 block", className)}>
      <div
        className={cn(
          "flex items-center gap-2",
          scroll
            ? "scrollbar-none -mx-4 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
            : "flex-wrap",
        )}
      >
        {children}
      </div>
    </search>
  );
}

/** Search input slot: grows to fill, full width on phones. */
export function FilterBarSearch({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full min-w-48 sm:w-auto sm:max-w-72 sm:flex-1", className)}>
      {children}
    </div>
  );
}

/** Pushes following items to the right. */
export function FilterBarSpacer() {
  return <div className="hidden flex-1 sm:block" aria-hidden="true" />;
}

/** Result count, announced politely when it changes. */
export function FilterBarCount({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      aria-live="polite"
      className={cn("tabular whitespace-nowrap text-caption text-fg-subtle", className)}
    >
      {children}
    </p>
  );
}
