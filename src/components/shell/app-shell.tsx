"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomTabBar } from "./bottom-tab-bar";
import { CommandPalette } from "./command-palette";
import { NewTaskDialog } from "./new-task-dialog";
import { type NewTaskDefaults, ShellContext, type ShellContextValue } from "./shell-context";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";
import type { ShellData } from "./types";

export const SIDEBAR_COOKIE = "pulse_sidebar";

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

const noop = () => () => {};

/**
 * App shell v2: collapsible sidebar (desktop) / icon rail (tablet) / top bar + bottom tabs
 * (phone), command palette, notification bell and the global New task dialog.
 */
export function AppShell({
  data,
  defaultCollapsed = false,
  children,
}: {
  data: ShellData | null;
  /** Sidebar state from the cookie, so the first paint is already correct. */
  defaultCollapsed?: boolean;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskDefaults, setTaskDefaults] = useState<NewTaskDefaults>({});
  const modKey = useSyncExternalStore(
    noop,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      // biome-ignore lint/suspicious/noDocumentCookie: tiny UI preference, read on the server.
      document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "expanded"}; path=/; max-age=31536000; samesite=lax`;
      return next;
    });
  }, []);

  const openNewTask = useCallback((defaults: NewTaskDefaults = {}) => {
    setPaletteOpen(false);
    setTaskDefaults(defaults);
    setTaskOpen(true);
  }, []);

  const openCommandPalette = useCallback(() => setPaletteOpen(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (document.querySelector("[role=dialog]")) return;
      if (e.key === "c") {
        e.preventDefault();
        openNewTask();
      } else if (e.key === "[") {
        e.preventDefault();
        toggleCollapsed();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openNewTask, toggleCollapsed]);

  const ctx = useMemo<ShellContextValue>(
    () => ({ data, openCommandPalette, openNewTask }),
    [data, openCommandPalette, openNewTask],
  );

  const counts = { myDay: data?.myDayCount ?? 0, alerts: data?.alertCount ?? 0 };

  return (
    <ShellContext.Provider value={ctx}>
      <TooltipProvider>
        <div
          data-shell=""
          data-sidebar={collapsed ? "collapsed" : "expanded"}
          className="min-h-dvh"
        >
          <a
            href="#main"
            className="-translate-y-24 fixed top-2 left-2 z-[60] rounded-md bg-fg px-3 py-2 font-medium text-canvas text-small shadow-lg transition-transform focus:translate-y-0"
          >
            Skip to content
          </a>
          <Sidebar
            collapsed={collapsed}
            onToggleCollapsed={toggleCollapsed}
            counts={counts}
            user={data?.user ?? null}
            team={data?.team ?? []}
          />
          <div className="flex min-h-dvh flex-col transition-[padding] duration-200 ease-standard md:pl-(--shell-sidebar)">
            <TopBar
              bell={data?.bell ?? []}
              onOpenPalette={openCommandPalette}
              onNewTask={() => openNewTask()}
              modKey={modKey}
            />
            <main
              id="main"
              tabIndex={-1}
              className="mx-auto w-full max-w-[1320px] flex-1 px-4 pt-6 pb-[calc(var(--tabbar-height)+env(safe-area-inset-bottom)+2rem)] outline-none sm:px-6 md:pt-8 md:pb-12 lg:px-10"
            >
              {children}
            </main>
          </div>
          <BottomTabBar counts={counts} user={data?.user ?? null} team={data?.team ?? []} />
        </div>
        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          partners={data?.partners ?? []}
          team={data?.team ?? []}
          user={data?.user ?? null}
          onNewTask={(partnerId) => openNewTask({ partnerId })}
        />
        <NewTaskDialog
          open={taskOpen}
          onOpenChange={setTaskOpen}
          partners={data?.partners ?? []}
          defaults={taskDefaults}
        />
      </TooltipProvider>
    </ShellContext.Provider>
  );
}
