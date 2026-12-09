"use client";

import { AlarmClock, Bell, CalendarClock, CircleAlert, Inbox } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";
import { CountBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { RelativeDate } from "@/components/ui/date-text";
import { EmptyState } from "@/components/ui/empty-state";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip } from "@/components/ui/tooltip";
import { formatTime } from "@/lib/format";
import { route } from "./nav-config";
import type { BellItem, BellItemKind } from "./types";

const GROUPS: { kind: BellItemKind; label: string }[] = [
  { kind: "overdue", label: "Overdue" },
  { kind: "due_today", label: "Due today" },
  { kind: "reminder", label: "Reminders" },
];

const kindIcon = {
  overdue: CircleAlert,
  due_today: CalendarClock,
  reminder: AlarmClock,
} as const;

const kindClass: Record<BellItemKind, string> = {
  overdue: "bg-critical-soft text-critical-fg",
  due_today: "bg-warning-soft text-warning-fg",
  reminder: "bg-info-soft text-info-fg",
};

export function itemHref(item: BellItem): string {
  return item.partnerId ? `/partners/${item.partnerId}?tab=tasks` : "/tasks";
}

/** Bell with a popover of overdue tasks, tasks due today and due reminders. */
export function NotificationBell({ items }: { items: BellItem[] }) {
  const [open, setOpen] = useState(false);
  const urgent = items.filter((i) => i.kind !== "reminder").length;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip content="Notifications">
        <PopoverTrigger
          aria-label={`Notifications: ${items.length} item${items.length === 1 ? "" : "s"}`}
          className={cn(
            buttonClass({ variant: "ghost", size: "md" }),
            "relative size-9 px-0 pointer-coarse:size-10 [&_svg]:size-[18px]",
          )}
        >
          <Bell aria-hidden="true" />
          {items.length > 0 ? (
            <CountBadge
              count={items.length}
              tone={urgent > 0 ? "critical" : "accent"}
              className="absolute top-0.5 right-0.5 h-4 min-w-4 px-1 text-[10px] ring-2 ring-canvas"
            />
          ) : null}
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-1rem))] p-0">
        <div className="flex items-center justify-between border-line border-b px-4 py-3">
          <p className="font-semibold text-fg text-h3">Notifications</p>
          <span className="text-caption text-fg-subtle">{items.length} open</span>
        </div>
        {items.length === 0 ? (
          <EmptyState
            variant="plain"
            size="sm"
            icon={<Inbox />}
            title="You're all caught up"
            description="Overdue tasks, tasks due today and reminders show up here."
          />
        ) : (
          <div className="max-h-[min(28rem,70dvh)] overflow-y-auto overscroll-contain py-1">
            {GROUPS.map((group) => {
              const groupItems = items.filter((i) => i.kind === group.kind);
              if (groupItems.length === 0) return null;
              return (
                <section key={group.kind} aria-label={group.label} className="py-1">
                  <h3 className="eyebrow px-4 pt-2 pb-1">
                    {group.label} · {groupItems.length}
                  </h3>
                  <ul>
                    {groupItems.map((item) => {
                      const Icon = kindIcon[item.kind];
                      return (
                        <li key={`${item.kind}-${item.taskId}`}>
                          <Link
                            href={itemHref(item) as Route}
                            onClick={() => setOpen(false)}
                            className="focus-ring-inset flex items-start gap-3 px-4 py-2.5 transition-colors hover:bg-hover"
                          >
                            <span
                              className={cn(
                                "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full [&_svg]:size-3.5",
                                kindClass[item.kind],
                              )}
                              aria-hidden="true"
                            >
                              <Icon />
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="line-clamp-2 font-medium text-fg text-small">
                                {item.title}
                              </span>
                              <span className="truncate text-caption text-fg-subtle">
                                {item.partnerName ?? "No account"} ·{" "}
                                {item.kind === "reminder" && item.remindAt ? (
                                  <>Reminder {formatTime(item.remindAt)}</>
                                ) : (
                                  <RelativeDate value={item.dueDate} due />
                                )}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
        <div className="border-line border-t p-2">
          <Link
            href={route("/tasks")}
            onClick={() => setOpen(false)}
            className={cn(buttonClass({ variant: "ghost", size: "sm" }), "w-full")}
          >
            View all tasks
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
