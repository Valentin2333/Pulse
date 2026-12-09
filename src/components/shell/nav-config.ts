import {
  BellRing,
  Building2,
  CalendarClock,
  CheckSquare,
  Database,
  type LucideIcon,
  Mails,
  Palette,
  Sun,
  Users,
} from "lucide-react";
import type { Route } from "next";

export type NavBadge = "myDay" | "alerts";

export interface NavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
  /** Which counter (if any) to show. */
  badge?: NavBadge;
  /** Also active on these path prefixes. */
  prefixes?: string[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Work",
    items: [
      { href: "/", label: "My Day", Icon: Sun, badge: "myDay" },
      { href: "/tasks", label: "Tasks", Icon: CheckSquare },
      { href: "/alerts", label: "Alerts", Icon: BellRing, badge: "alerts" },
    ],
  },
  {
    label: "Accounts",
    items: [
      { href: "/partners", label: "Partners", Icon: Building2, prefixes: ["/partners/"] },
      { href: "/renewals", label: "Renewals", Icon: CalendarClock },
      { href: "/team", label: "Team", Icon: Users },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/data", label: "Data hub", Icon: Database },
      { href: "/templates", label: "Templates", Icon: Mails },
      { href: "/design-system", label: "Design system", Icon: Palette },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** Phone bottom bar: four primary destinations; everything else lives under "More". */
export const TAB_BAR_HREFS = ["/", "/partners", "/tasks", "/alerts"] as const;

export function isActive(item: NavItem, pathname: string): boolean {
  if (item.href === "/") return pathname === "/";
  if (pathname === item.href || pathname.startsWith(`${item.href}/`)) return true;
  return item.prefixes?.some((p) => pathname.startsWith(p)) ?? false;
}

export function ariaCurrent(item: NavItem, pathname: string): "page" | "true" | undefined {
  if (pathname === item.href) return "page";
  return isActive(item, pathname) ? "true" : undefined;
}

/** Typed-routes escape hatch for hrefs built at runtime or pages not generated yet. */
export function route(href: string): Route {
  return href as Route;
}
