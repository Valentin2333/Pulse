"use client";

import { createContext, useContext } from "react";
import type { ShellData } from "./types";

export interface NewTaskDefaults {
  partnerId?: string | null;
  title?: string;
  dueDate?: string;
}

export interface ShellContextValue {
  /** Null while the data layer is unavailable. */
  data: ShellData | null;
  openCommandPalette: () => void;
  /** Opens the global "New task" dialog, optionally prefilled (e.g. with the current partner). */
  openNewTask: (defaults?: NewTaskDefaults) => void;
}

export const ShellContext = createContext<ShellContextValue | null>(null);

/**
 * Access shell-level actions from any client component under the app shell:
 *   const { openNewTask } = useShell(); openNewTask({ partnerId });
 */
export function useShell(): ShellContextValue {
  const ctx = useContext(ShellContext);
  if (ctx === null) throw new Error("useShell must be used inside <AppShell>");
  return ctx;
}

/** Like useShell, but returns null outside the shell (e.g. in isolated previews). */
export function useOptionalShell(): ShellContextValue | null {
  return useContext(ShellContext);
}
