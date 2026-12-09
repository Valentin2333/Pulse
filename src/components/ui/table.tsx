import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

/**
 * Table primitives. Pattern for responsive data:
 *
 *   <Table className="hidden md:block">…</Table>          // ≥ md: real table
 *   <DataCardList className="md:hidden">…</DataCardList>  // phones: stacked cards
 *
 * Numbers: pass `numeric` to TableHead and TableCell (right-aligned, tabular figures).
 * Clickable rows: put a <RowLink> in the primary cell; it stretches over the whole row.
 */
export function Table({
  children,
  className,
  tableClassName,
  maxHeight,
  stickyHeader = true,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "data-testid": testId,
}: {
  children: ReactNode;
  /** Wrapper (card) classes. */
  className?: string;
  tableClassName?: string;
  /** Scroll vertically inside the card (header sticks to the card top), e.g. "28rem". */
  maxHeight?: string;
  /** Sticky header (default true). Without maxHeight it sticks below the app top bar. */
  stickyHeader?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "data-testid"?: string;
}) {
  return (
    <div
      data-sticky={stickyHeader ? (maxHeight ? "container" : "page") : undefined}
      data-testid={testId}
      className={cn(
        "group/table min-w-0 rounded-xl border border-line bg-surface shadow-xs",
        maxHeight ? "overflow-auto" : "overflow-x-auto lg:overflow-visible",
        className,
      )}
      style={maxHeight ? { maxHeight } : undefined}
    >
      <table
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={cn("w-full border-separate border-spacing-0 text-body", tableClassName)}
      >
        {children}
      </table>
    </div>
  );
}

export function TableCaption({ children, className }: { children: ReactNode; className?: string }) {
  return <caption className={cn("sr-only", className)}>{children}</caption>;
}

export function TableHeader({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <thead
      className={cn(
        "[&_th]:bg-surface/95 [&_th]:backdrop-blur-sm",
        "group-data-[sticky=container]/table:[&_th]:sticky group-data-[sticky=container]/table:[&_th]:top-0",
        "lg:group-data-[sticky=page]/table:[&_th]:sticky lg:group-data-[sticky=page]/table:[&_th]:top-(--topbar-height)",
        "[&_th]:z-10 [&_th:first-child]:rounded-tl-xl [&_th:last-child]:rounded-tr-xl",
        className,
      )}
    >
      {children}
    </thead>
  );
}

export function TableBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <tbody
      className={cn(
        "[&>tr:last-child>td]:border-b-0 [&>tr:last-child>td:first-child]:rounded-bl-xl [&>tr:last-child>td:last-child]:rounded-br-xl",
        className,
      )}
    >
      {children}
    </tbody>
  );
}

export function TableRow({
  children,
  className,
  interactive = false,
  selected = false,
  ...rest
}: ComponentProps<"tr"> & {
  /** Hover wash + pointer; use with a RowLink inside. */
  interactive?: boolean;
  selected?: boolean;
}) {
  return (
    <tr
      {...rest}
      aria-selected={selected || undefined}
      className={cn(
        "relative [&>td]:transition-colors [&>td]:duration-100",
        interactive && "cursor-pointer hover:[&>td]:bg-hover focus-within:[&>td]:bg-hover",
        selected && "[&>td]:bg-accent-soft/60",
        className,
      )}
    >
      {children}
    </tr>
  );
}

export type SortDirection = "ascending" | "descending" | "none";

export interface TableHeadProps extends Omit<ComponentProps<"th">, "children"> {
  children: ReactNode;
  numeric?: boolean;
  /** Current sort state of this column. Setting it makes the header sortable. */
  sort?: SortDirection;
  /** URL-driven sorting: href to apply when the header is activated. */
  sortHref?: string;
  /** Client-side sorting callback (used when no sortHref). */
  onSort?: () => void;
  /** Hide below a breakpoint, e.g. "hidden lg:table-cell". */
  className?: string;
}

/** Column header. With `sort`, renders a button/link and sets aria-sort on the th. */
export function TableHead({
  children,
  numeric = false,
  sort,
  sortHref,
  onSort,
  className,
  ...rest
}: TableHeadProps) {
  const sortable = sort !== undefined && (sortHref !== undefined || onSort !== undefined);
  const Icon = sort === "ascending" ? ArrowUp : sort === "descending" ? ArrowDown : ChevronsUpDown;
  const inner = sortable ? (
    <>
      <span>{children}</span>
      <Icon
        className={cn(
          "size-3.5 shrink-0 transition-opacity",
          sort === "none"
            ? "opacity-0 group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60"
            : "text-fg",
        )}
        aria-hidden="true"
      />
    </>
  ) : (
    children
  );
  const sortClass = cn(
    "group/sort focus-ring -mx-1.5 inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 hover:text-fg",
    numeric && "flex-row-reverse",
    sort !== "none" && "text-fg",
  );
  return (
    <th
      scope="col"
      aria-sort={sortable ? sort : undefined}
      className={cn(
        "h-10 whitespace-nowrap border-line border-b px-3 text-left align-middle font-medium text-caption text-fg-subtle first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5",
        numeric && "text-right",
        className,
      )}
      {...rest}
    >
      {sortable && sortHref !== undefined ? (
        <Link href={sortHref as Route} scroll={false} className={sortClass}>
          {inner}
        </Link>
      ) : sortable ? (
        <button type="button" onClick={onSort} className={sortClass}>
          {inner}
        </button>
      ) : (
        inner
      )}
    </th>
  );
}

export function TableCell({
  children,
  numeric = false,
  muted = false,
  className,
  ...rest
}: ComponentProps<"td"> & { numeric?: boolean; muted?: boolean }) {
  return (
    <td
      {...rest}
      className={cn(
        "h-12 border-line-subtle border-b px-3 py-2.5 align-middle first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5",
        numeric && "tabular text-right",
        muted ? "text-fg-muted" : "text-fg",
        className,
      )}
    >
      {children}
    </td>
  );
}

/** Link that makes the whole row clickable (stretched ::after). Keep one per row. */
export function RowLink({
  href,
  children,
  className,
  ...rest
}: { href: string; children: ReactNode; className?: string } & Omit<ComponentProps<"a">, "href">) {
  return (
    <Link
      href={href as Route}
      className={cn(
        "font-medium text-fg outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-sm focus-visible:after:outline-2 focus-visible:after:outline-ring focus-visible:after:-outline-offset-2",
        className,
      )}
      {...rest}
    >
      {children}
    </Link>
  );
}

/** Phone fallback for tables: a list of cards. */
export function DataCardList({
  children,
  className,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <ul
      aria-label={ariaLabel}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xs [&>li+li]:border-line-subtle [&>li+li]:border-t",
        className,
      )}
    >
      {children}
    </ul>
  );
}

/** One row as a card: title (+ link), trailing status, and key/value meta. ≥ 56px tall. */
export function DataCard({
  title,
  href,
  subtitle,
  trailing,
  meta,
  children,
  className,
}: {
  title: ReactNode;
  href?: string;
  subtitle?: ReactNode;
  /** Right side of the title row (badge, amount). */
  trailing?: ReactNode;
  /** Compact key/value pairs shown in a 2-column grid. */
  meta?: { label: string; value: ReactNode }[];
  children?: ReactNode;
  className?: string;
}) {
  return (
    <li
      className={cn("relative px-4 py-3.5 transition-colors", href && "active:bg-hover", className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {href ? (
            <RowLink href={href} className="block truncate">
              {title}
            </RowLink>
          ) : (
            <p className="truncate font-medium text-fg">{title}</p>
          )}
          {subtitle ? (
            <p className="mt-0.5 truncate text-caption text-fg-subtle">{subtitle}</p>
          ) : null}
        </div>
        {trailing ? <div className="flex shrink-0 items-center gap-2">{trailing}</div> : null}
      </div>
      {meta && meta.length > 0 ? (
        <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5">
          {meta.map((m) => (
            <div key={m.label} className="flex min-w-0 flex-col">
              <dt className="text-caption text-fg-subtle">{m.label}</dt>
              <dd className="tabular truncate text-fg text-small">{m.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {children}
    </li>
  );
}
