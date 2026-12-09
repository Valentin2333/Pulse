"use client";

import { FlaskConical, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { IconButton } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Tooltip } from "@/components/ui/tooltip";
import { AS_OF } from "@/lib/as-of";
import { formatDate } from "@/lib/format";
import { DemoBadge } from "./demo-badge";
import { Logo, LogoMark } from "./logo";
import { NAV_GROUPS } from "./nav-config";
import { type NavCounts, SidebarLink } from "./nav-link";
import { PersonaSwitcher } from "./persona-switcher";
import { ThemeCycleButton, ThemeToggle } from "./theme-toggle";
import type { ShellMember } from "./types";

const RAIL_QUERY = "(min-width: 48rem) and (max-width: 63.98rem)";

function subscribeMedia(callback: () => void) {
  const media = window.matchMedia(RAIL_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/** True when the viewport forces the rail (tablet). Only used for tooltips, never layout. */
function useTabletRail(): boolean {
  return useSyncExternalStore(
    subscribeMedia,
    () => window.matchMedia(RAIL_QUERY).matches,
    () => false,
  );
}

export function Sidebar({
  collapsed,
  onToggleCollapsed,
  counts,
  user,
  team,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  counts: NavCounts;
  user: ShellMember | null;
  team: ShellMember[];
}) {
  const pathname = usePathname();
  const tabletRail = useTabletRail();
  const rail = collapsed || tabletRail;
  const asOf = formatDate(AS_OF);
  return (
    <aside
      data-print-hidden
      className="fixed inset-y-0 left-0 z-30 hidden w-(--shell-sidebar) flex-col overflow-hidden border-line border-r bg-surface transition-[width] duration-200 ease-standard md:flex dark:bg-[#0f0f12]"
    >
      <div className="flex h-(--topbar-height) shrink-0 items-center gap-2 px-3.5 shell-rail:justify-center shell-rail:px-0">
        <Logo className="shell-rail:hidden" />
        <span className="hidden shell-rail:flex">
          <Tooltip content="Pulse – My Day" side="right">
            <Link href="/" aria-label="Pulse – My Day" className="focus-ring rounded-md">
              <LogoMark />
            </Link>
          </Tooltip>
        </span>
        <Tooltip
          content={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          shortcut="["
          side="right"
        >
          <IconButton
            aria-label="Collapse sidebar"
            aria-expanded
            icon={<PanelLeftClose />}
            size="sm"
            onClick={onToggleCollapsed}
            className="ml-auto hidden text-fg-subtle lg:inline-flex shell-rail:hidden"
          />
        </Tooltip>
      </div>

      <nav
        aria-label="Main"
        className="scrollbar-none flex-1 overflow-y-auto px-2.5 pt-2 pb-4 shell-rail:px-2.5"
      >
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.label} className={cn(gi > 0 && "mt-5 shell-rail:mt-3")}>
            <p className="eyebrow mb-1 px-2 shell-rail:sr-only">{group.label}</p>
            {gi > 0 ? (
              <div
                className="mx-auto mb-3 hidden h-px w-6 bg-line shell-rail:block"
                aria-hidden="true"
              />
            ) : null}
            <ul className="flex flex-col gap-px shell-rail:items-center shell-rail:gap-1">
              {group.items.map((item) => (
                <li key={item.href}>
                  <SidebarLink item={item} pathname={pathname} counts={counts} railTooltip={rail} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer: demo notice, persona, theme. */}
      <div className="flex shrink-0 flex-col gap-2 border-line border-t p-2.5 shell-rail:items-center">
        <div className="flex flex-col gap-1.5 rounded-lg px-2 py-1.5 shell-rail:hidden">
          <DemoBadge className="self-start" />
          <p className="text-caption text-fg-subtle">
            Data as of <time dateTime={AS_OF}>{asOf}</time>
          </p>
        </div>
        <span className="hidden shell-rail:flex">
          <Tooltip content={`Demo – simulated data · as of ${asOf}`} side="right">
            <button
              type="button"
              aria-label={`Demo – simulated data, as of ${asOf}`}
              className="focus-ring flex size-8 cursor-default items-center justify-center rounded-full border border-warning-line bg-warning-soft text-warning-fg"
            >
              <FlaskConical className="size-3.5" aria-hidden="true" />
            </button>
          </Tooltip>
        </span>
        {user ? (
          <>
            <PersonaSwitcher user={user} team={team} className="shell-rail:hidden" />
            <span className="hidden shell-rail:flex">
              <PersonaSwitcher user={user} team={team} compact side="right" />
            </span>
          </>
        ) : null}
        <span className="hidden lg:in-data-[sidebar=collapsed]:flex">
          <Tooltip content="Expand sidebar" shortcut="[" side="right">
            <IconButton
              aria-label="Expand sidebar"
              aria-expanded={false}
              icon={<PanelLeftOpen />}
              onClick={onToggleCollapsed}
              className="text-fg-subtle"
            />
          </Tooltip>
        </span>
        <ThemeToggle iconsOnly className="shell-rail:hidden" />
        <span className="hidden shell-rail:flex">
          <ThemeCycleButton />
        </span>
      </div>
    </aside>
  );
}
