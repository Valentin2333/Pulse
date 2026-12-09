"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { IconButton } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { SegmentedControl } from "@/components/ui/radio-group";
import { THEME_STORAGE_KEY } from "./theme-script";

export type Theme = "light" | "dark" | "system";

const THEMES: { value: Theme; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

const listeners = new Set<() => void>();

function readTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function systemDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const dark = theme === "dark" || (theme === "system" && systemDark());
  // Suppress colour transitions for one frame so the switch is instant, not a cross-fade.
  root.classList.add("theme-switching");
  root.classList.toggle("dark", dark);
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => root.classList.remove("theme-switching"));
  });
}

/** Current theme preference (null during SSR) and a setter that persists it. */
export function useTheme() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, readTheme, () => null);

  const setTheme = useCallback((next: Theme) => {
    try {
      if (next === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
      else window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage unavailable (private mode): still apply for this page view.
    }
    applyTheme(next);
    for (const listener of listeners) listener();
  }, []);

  /** Flip between light and dark based on what is currently shown. */
  const toggle = useCallback(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark");
  }, [setTheme]);

  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  return { theme, setTheme, toggle };
}

/** Three-way segmented control (light / dark / system). */
export function ThemeToggle({
  iconsOnly = false,
  className,
}: {
  iconsOnly?: boolean;
  className?: string;
}) {
  const { theme, setTheme } = useTheme();
  return (
    <SegmentedControl
      aria-label="Colour theme"
      size="sm"
      fullWidth
      className={className}
      value={theme ?? "system"}
      onValueChange={setTheme}
      options={THEMES.map(({ value, label, Icon }) => ({
        value,
        icon: <Icon aria-hidden="true" />,
        label: iconsOnly ? <span className="sr-only">{label}</span> : label,
      }))}
    />
  );
}

/** Single icon button that cycles light → dark → system. For compact headers and the rail. */
export function ThemeCycleButton({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const index = Math.max(
    0,
    THEMES.findIndex((t) => t.value === (theme ?? "system")),
  );
  const current = THEMES[index];
  const next = THEMES[(index + 1) % THEMES.length];
  if (current === undefined || next === undefined) return null;
  const Icon = current.Icon;
  return (
    <IconButton
      onClick={() => setTheme(next.value)}
      aria-label={`Theme: ${current.label}. Switch to ${next.label.toLowerCase()}`}
      title={`Theme: ${current.label}`}
      icon={<Icon aria-hidden="true" />}
      className={cn(className)}
    />
  );
}
