"use client";

import type { Route } from "next";
import Link from "next/link";
import { Tabs as TabsPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { CountBadge } from "./badge";
import { cn } from "./cn";

const listClass =
  "scrollbar-none -mb-px flex items-center gap-1 overflow-x-auto border-line border-b";

const triggerClass =
  "focus-ring-inset relative inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-md px-2.5 font-medium text-body text-fg-subtle transition-colors duration-150 hover:text-fg after:absolute after:inset-x-1.5 after:-bottom-px after:h-0.5 after:rounded-full after:bg-transparent after:transition-colors aria-selected:text-fg aria-selected:after:bg-accent aria-[current=page]:text-fg aria-[current=page]:after:bg-accent disabled:opacity-50 [&_svg]:size-4";

export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...rest }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn(listClass, className)} {...rest} />;
}

export function TabsTrigger({
  className,
  count,
  icon,
  children,
  ...rest
}: ComponentProps<typeof TabsPrimitive.Trigger> & { count?: number; icon?: ReactNode }) {
  return (
    <TabsPrimitive.Trigger className={cn(triggerClass, className)} {...rest}>
      {icon}
      {children}
      {count !== undefined && count > 0 ? <CountBadge count={count} /> : null}
    </TabsPrimitive.Trigger>
  );
}

export function TabsContent({ className, ...rest }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("pt-5 outline-none", className)} {...rest} />;
}

export interface LinkTabItem {
  /** Stable key, compared with `active`. */
  value: string;
  label: ReactNode;
  /** Full href for the tab, e.g. `/partners/123?tab=activity`. */
  href: string;
  count?: number;
  icon?: ReactNode;
}

/**
 * URL-driven tabs: each tab is a link (shareable, back-button friendly, works without JS).
 * The page decides `active` from its searchParams / segment. Rendered as a nav with
 * aria-current="page" on the active tab.
 */
export function LinkTabs({
  items,
  active,
  "aria-label": ariaLabel,
  className,
  scroll = false,
}: {
  items: LinkTabItem[];
  active: string;
  "aria-label": string;
  className?: string;
  /** Scroll to top on navigation (default false: tabs keep scroll position). */
  scroll?: boolean;
}) {
  return (
    <nav aria-label={ariaLabel} className={cn(listClass, className)}>
      {items.map((item) => (
        <Link
          key={item.value}
          href={item.href as Route}
          scroll={scroll}
          aria-current={item.value === active ? "page" : undefined}
          className={triggerClass}
        >
          {item.icon}
          {item.label}
          {item.count !== undefined && item.count > 0 ? <CountBadge count={item.count} /> : null}
        </Link>
      ))}
    </nav>
  );
}
