"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CountBadge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { Sheet, SheetBody, SheetContent } from "@/components/ui/sheet";
import { AS_OF } from "@/lib/as-of";
import { formatDate } from "@/lib/format";
import { DemoBadge } from "./demo-badge";
import { ALL_NAV_ITEMS, ariaCurrent, isActive, route, TAB_BAR_HREFS } from "./nav-config";
import { badgeFor, type NavCounts } from "./nav-link";
import { PersonaSwitcher } from "./persona-switcher";
import { ThemeToggle } from "./theme-toggle";
import type { ShellMember } from "./types";

const TABS = TAB_BAR_HREFS.map((href) => ALL_NAV_ITEMS.find((i) => i.href === href)).filter(
  (i) => i !== undefined,
);
const MORE = ALL_NAV_ITEMS.filter((i) => !(TAB_BAR_HREFS as readonly string[]).includes(i.href));

const tabClass =
  "focus-ring-inset relative flex h-full flex-col items-center justify-center gap-1 font-medium text-[11px] transition-colors";

/** Native-feeling bottom tab bar for phones, with a "More" sheet for the rest. */
export function BottomTabBar({
  counts,
  user,
  team,
}: {
  counts: NavCounts;
  user: ShellMember | null;
  team: ShellMember[];
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE.some((i) => isActive(i, pathname));

  // Close the sheet after navigation.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname change is the trigger.
  useEffect(() => setMoreOpen(false), [pathname]);

  return (
    <nav
      aria-label="Main"
      data-print-hidden
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-line border-t bg-surface/90 backdrop-blur-lg backdrop-saturate-150 md:hidden"
    >
      <ul className="grid h-(--tabbar-height) grid-cols-5">
        {TABS.map((item) => {
          const active = isActive(item, pathname);
          const badge = badgeFor(item, counts);
          return (
            <li key={item.href}>
              <Link
                href={route(item.href)}
                aria-current={ariaCurrent(item, pathname)}
                className={cn(
                  tabClass,
                  active ? "text-accent-fg" : "text-fg-subtle active:text-fg",
                )}
              >
                <span className="relative" aria-hidden="true">
                  <item.Icon
                    className="size-[22px]"
                    aria-hidden="true"
                    strokeWidth={active ? 2.25 : 1.75}
                  />
                  {badge ? (
                    <CountBadge
                      count={badge.count}
                      tone={item.badge === "alerts" ? "critical" : "accent"}
                      className="-top-1.5 -right-2.5 absolute h-4 min-w-4 px-1 text-[10px] ring-2 ring-surface"
                    />
                  ) : null}
                </span>
                {item.label}
                {badge && badge.count > 0 ? (
                  <span className="sr-only">
                    {" "}
                    ({badge.count} {badge.label})
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
        <li>
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={cn(tabClass, "w-full", moreActive ? "text-accent-fg" : "text-fg-subtle")}
            >
              <Ellipsis
                className="size-[22px]"
                aria-hidden="true"
                strokeWidth={moreActive ? 2.25 : 1.75}
              />
              More
            </button>
            <SheetContent side="bottom" title="More" hideTitle>
              <SheetBody className="flex flex-col gap-5 px-4 pt-0 pb-5">
                <ul className="grid grid-cols-2 gap-2">
                  {MORE.map((item) => {
                    const active = isActive(item, pathname);
                    return (
                      <li key={item.href}>
                        <Link
                          href={route(item.href)}
                          aria-current={ariaCurrent(item, pathname)}
                          className={cn(
                            "focus-ring flex h-16 flex-col justify-center gap-1.5 rounded-xl border px-3.5 font-medium text-small transition-colors",
                            active
                              ? "border-accent-line bg-accent-soft text-accent-fg"
                              : "border-line bg-surface text-fg active:bg-hover",
                          )}
                        >
                          <item.Icon className="size-[18px]" aria-hidden="true" />
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                {user ? (
                  <div className="flex flex-col gap-1.5">
                    <p className="eyebrow px-1">Acting as</p>
                    <div className="rounded-xl border border-line bg-surface p-1">
                      <PersonaSwitcher user={user} team={team} side="top" />
                    </div>
                  </div>
                ) : null}
                <div className="flex flex-col gap-1.5">
                  <p className="eyebrow px-1">Theme</p>
                  <ThemeToggle />
                </div>
                <div className="flex items-center justify-between gap-3 px-1">
                  <DemoBadge />
                  <p className="text-caption text-fg-subtle">
                    As of <time dateTime={AS_OF}>{formatDate(AS_OF)}</time>
                  </p>
                </div>
              </SheetBody>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </nav>
  );
}
