import type { ReactNode } from "react";
import { AS_OF } from "@/lib/as-of";
import { formatDate } from "@/lib/format";
import { DemoBadge } from "./demo-badge";
import { Logo } from "./logo";
import { BottomTabBar, SidebarNav, TopNav } from "./nav";
import { ThemeCycleButton, ThemeToggle } from "./theme-toggle";

export function AppShell({ alertCount, children }: { alertCount: number; children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:pl-60">
      <a
        href="#main"
        className="-translate-y-20 fixed top-2 left-2 z-50 rounded-md bg-fg px-3 py-2 font-medium text-bg text-sm shadow-pop transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-line border-r bg-surface lg:flex">
        <header className="flex flex-col gap-3 px-5 pt-5">
          <Logo />
          <DemoBadge className="self-start" />
        </header>
        <nav aria-label="Main" className="mt-7 flex-1 px-3">
          <p className="mb-2 px-3 font-medium text-[11px] text-fg-subtle uppercase tracking-wider">
            Workspace
          </p>
          <SidebarNav alertCount={alertCount} />
        </nav>
        <div className="flex flex-col gap-3 border-line border-t p-4">
          <p className="text-fg-subtle text-xs">
            Data as of <time dateTime={AS_OF}>{formatDate(AS_OF)}</time>
          </p>
          <ThemeToggle />
        </div>
      </aside>

      {/* Tablet + phone top bar */}
      <header className="sticky top-0 z-30 border-line border-b bg-surface/85 backdrop-blur-md backdrop-saturate-150 lg:hidden">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-3 px-4 md:px-6">
          <Logo />
          <nav aria-label="Main" className="ml-3 hidden md:block">
            <TopNav alertCount={alertCount} />
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <DemoBadge />
            <ThemeCycleButton />
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-28 outline-none md:px-6 md:pt-8 md:pb-12 lg:px-10 lg:pt-10"
      >
        {children}
      </main>

      {/* Phone bottom tab bar */}
      <nav
        aria-label="Main"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-line border-t bg-surface/90 backdrop-blur-md backdrop-saturate-150 md:hidden"
      >
        <BottomTabBar alertCount={alertCount} />
      </nav>
    </div>
  );
}
