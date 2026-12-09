"use client";

import Link from "next/link";
import { CountBadge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { Tooltip } from "@/components/ui/tooltip";
import { ariaCurrent, isActive, type NavItem, route } from "./nav-config";

export interface NavCounts {
  myDay: number;
  alerts: number;
}

export function badgeFor(
  item: NavItem,
  counts: NavCounts,
): { count: number; label: string } | null {
  if (item.badge === "myDay") return { count: counts.myDay, label: "due or overdue" };
  if (item.badge === "alerts") return { count: counts.alerts, label: "active alerts" };
  return null;
}

/**
 * Sidebar link. In rail mode (`rail`), labels are hidden via CSS from the shell's
 * data-sidebar attribute and a tooltip names the destination.
 */
export function SidebarLink({
  item,
  pathname,
  counts,
  railTooltip,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  counts: NavCounts;
  /** Show a tooltip (only meaningful when labels are hidden). */
  railTooltip: boolean;
  onNavigate?: () => void;
}) {
  const active = isActive(item, pathname);
  const badge = badgeFor(item, counts);
  const link = (
    <Link
      href={route(item.href)}
      aria-current={ariaCurrent(item, pathname)}
      onClick={onNavigate}
      className={cn(
        "focus-ring group/nav relative flex h-8 items-center gap-2.5 rounded-md px-2 font-medium text-small transition-colors duration-100",
        "shell-rail:size-10 shell-rail:justify-center shell-rail:px-0",
        active ? "bg-active text-fg" : "text-fg-muted hover:bg-hover hover:text-fg",
      )}
    >
      <item.Icon
        className={cn(
          "size-4 shrink-0",
          active ? "text-accent-fg" : "text-fg-subtle group-hover/nav:text-fg-muted",
        )}
        aria-hidden="true"
        strokeWidth={active ? 2.25 : 2}
      />
      <span className="flex-1 truncate shell-rail:sr-only">{item.label}</span>
      {badge && badge.count > 0 ? (
        <>
          <CountBadge
            count={badge.count}
            tone={item.badge === "alerts" ? "critical" : "neutral"}
            label={badge.label}
            className="shell-rail:hidden"
          />
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1.5 right-1.5 hidden size-2 rounded-full ring-2 ring-surface shell-rail:block",
              item.badge === "alerts" ? "bg-critical" : "bg-accent",
            )}
          />
        </>
      ) : null}
    </Link>
  );
  return (
    <Tooltip
      content={badge && badge.count > 0 ? `${item.label} · ${badge.count}` : item.label}
      side="right"
      disabled={!railTooltip}
    >
      {link}
    </Tooltip>
  );
}
