import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "./cn";

/** Track of a segmented control (shared by SegmentedControl and SegmentedLinks). */
export function segmentTrackClass(fullWidth = false): string {
  return cn(
    "inline-flex items-center gap-0.5 rounded-lg border border-line bg-sunken p-0.5",
    fullWidth && "flex w-full",
  );
}

/**
 * One segment. Selected state: `data-state="checked"` (radio) or `aria-current="page"` (link).
 */
export function segmentClass(size: "sm" | "md" = "md", fullWidth = false): string {
  return cn(
    "focus-ring inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium text-fg-muted transition-[color,background-color,box-shadow] duration-150 hover:text-fg disabled:opacity-50 [&_svg]:size-3.5",
    "data-[state=checked]:bg-surface data-[state=checked]:text-fg data-[state=checked]:shadow-sm dark:data-[state=checked]:bg-gray-5",
    "aria-[current=page]:bg-surface aria-[current=page]:text-fg aria-[current=page]:shadow-sm dark:aria-[current=page]:bg-gray-5",
    size === "sm"
      ? "h-6 px-2 text-caption pointer-coarse:h-8"
      : "h-7 px-2.5 text-small pointer-coarse:h-9",
    fullWidth && "flex-1",
  );
}

export interface SegmentedLinkOption<V extends string = string> {
  value: V;
  label: ReactNode;
  href: string;
  count?: number;
  icon?: ReactNode;
}

/**
 * URL-driven segmented control: each segment is a link (works before hydration, shareable,
 * back-button friendly) and the current one has aria-current="page". Looks like SegmentedControl.
 */
export function SegmentedLinks<V extends string = string>({
  options,
  value,
  "aria-label": ariaLabel,
  size = "md",
  fullWidth = false,
  scroll = false,
  className,
}: {
  options: SegmentedLinkOption<V>[];
  value: V;
  /** Required accessible name of the navigation, e.g. "Scope". */
  "aria-label": string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  /** Scroll to top on navigation (default false: keeps the scroll position). */
  scroll?: boolean;
  className?: string;
}) {
  return (
    <nav aria-label={ariaLabel} className={cn(segmentTrackClass(fullWidth), className)}>
      {options.map((option) => (
        <Link
          key={option.value}
          href={option.href as Route}
          scroll={scroll}
          aria-current={option.value === value ? "page" : undefined}
          className={segmentClass(size, fullWidth)}
        >
          {option.icon}
          {option.label}
          {option.count !== undefined ? (
            <span className="tabular text-fg-subtle">{option.count}</span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
