"use client";

import { Plus, Search } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip } from "@/components/ui/tooltip";
import { Logo } from "./logo";
import { NotificationBell } from "./notification-bell";
import type { BellItem } from "./types";

/** Sticky top bar for all sizes: search / ⌘K, notifications, New task. */
export function TopBar({
  bell,
  onOpenPalette,
  onNewTask,
  modKey,
}: {
  bell: BellItem[];
  onOpenPalette: () => void;
  onNewTask: () => void;
  /** "⌘" on Apple platforms, "Ctrl" elsewhere. */
  modKey: string;
}) {
  return (
    <header
      data-print-hidden
      className="sticky top-0 z-20 border-line border-b bg-canvas/80 backdrop-blur-md backdrop-saturate-150 supports-[not(backdrop-filter:blur(1px))]:bg-canvas"
    >
      <div className="flex h-(--topbar-height) items-center gap-2 px-3 sm:px-4 lg:px-6">
        <Logo className="md:hidden" />

        {/* Search trigger: full field on ≥ sm, icon on phones. */}
        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Search partners, pages and actions"
          aria-keyshortcuts="Control+K Meta+K"
          className={cn(
            "focus-ring group hidden h-9 w-full max-w-sm items-center gap-2 rounded-lg border border-line bg-surface px-3 text-left text-fg-subtle text-small shadow-xs transition-colors hover:border-line-strong hover:text-fg-muted sm:flex dark:bg-sunken",
          )}
        >
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="flex-1 truncate">Search partners, pages, actions…</span>
          <span className="flex items-center gap-0.5" aria-hidden="true">
            <Kbd>{modKey}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>

        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <IconButton
            aria-label="Search"
            icon={<Search />}
            onClick={onOpenPalette}
            className="sm:hidden"
          />
          <NotificationBell items={bell} />
          <Tooltip content="New task" shortcut="C">
            <IconButton
              aria-label="New task"
              icon={<Plus />}
              variant="primary"
              size="sm"
              onClick={onNewTask}
              className="ml-1 sm:hidden"
            />
          </Tooltip>
          <Button
            variant="primary"
            size="sm"
            leadingIcon={<Plus aria-hidden="true" />}
            onClick={onNewTask}
            className="ml-1 hidden sm:inline-flex"
          >
            New task
          </Button>
        </div>
      </div>
    </header>
  );
}
