"use client";

import { BellRing, CalendarClock, LayoutGrid } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  href: Route;
  label: string;
  Icon: typeof LayoutGrid;
  match: (pathname: string) => boolean;
}

const ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Portfolio",
    Icon: LayoutGrid,
    match: (p) => p === "/" || p.startsWith("/partners"),
  },
  { href: "/renewals", label: "Renewals", Icon: CalendarClock, match: (p) => p === "/renewals" },
  { href: "/alerts", label: "Alerts", Icon: BellRing, match: (p) => p === "/alerts" },
];

function ariaCurrent(item: NavItem, pathname: string): "page" | "true" | undefined {
  if (pathname === item.href) return "page";
  return item.match(pathname) ? "true" : undefined;
}

function CountBadge({ count, className = "" }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      data-testid="nav-alert-count"
      className={`tabular inline-flex min-w-5 items-center justify-center rounded-full bg-crit px-1.5 font-semibold text-[11px] text-white leading-5 ${className}`}
    >
      {count}
      <span className="sr-only"> active alerts</span>
    </span>
  );
}

export function SidebarNav({ alertCount }: { alertCount: number }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-0.5">
      {ITEMS.map((item) => {
        const active = item.match(pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={ariaCurrent(item, pathname)}
              className={`group flex h-9 items-center gap-3 rounded-lg px-3 font-medium text-sm transition-colors ${
                active
                  ? "bg-surface-2 text-fg ring-1 ring-line"
                  : "text-fg-muted hover:bg-surface-2 hover:text-fg"
              }`}
            >
              <item.Icon
                className={`size-4 ${active ? "text-accent" : "text-fg-subtle group-hover:text-fg-muted"}`}
                aria-hidden="true"
              />
              <span className="flex-1">{item.label}</span>
              {item.href === "/alerts" ? <CountBadge count={alertCount} /> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Inline nav for the tablet top bar. */
export function TopNav({ alertCount }: { alertCount: number }) {
  const pathname = usePathname();
  return (
    <ul className="flex items-center gap-1">
      {ITEMS.map((item) => {
        const active = item.match(pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={ariaCurrent(item, pathname)}
              className={`inline-flex h-8 items-center gap-2 rounded-md px-2.5 font-medium text-sm transition-colors ${
                active ? "bg-surface-2 text-fg" : "text-fg-muted hover:bg-surface-2 hover:text-fg"
              }`}
            >
              {item.label}
              {item.href === "/alerts" ? <CountBadge count={alertCount} /> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Native-feeling bottom tab bar for phones. */
export function BottomTabBar({ alertCount }: { alertCount: number }) {
  const pathname = usePathname();
  return (
    <ul className="grid grid-cols-3">
      {ITEMS.map((item) => {
        const active = item.match(pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={ariaCurrent(item, pathname)}
              className={`flex h-14 flex-col items-center justify-center gap-1 font-medium text-[11px] transition-colors ${
                active ? "text-accent-fg" : "text-fg-subtle hover:text-fg"
              }`}
            >
              <span className="relative">
                <item.Icon
                  className="size-5"
                  aria-hidden="true"
                  strokeWidth={active ? 2.25 : 1.75}
                />
                {item.href === "/alerts" ? (
                  <CountBadge
                    count={alertCount}
                    className="-top-1.5 -right-3 absolute min-w-4 px-1 text-[10px] leading-4"
                  />
                ) : null}
              </span>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
