import type { ReactNode } from "react";
import { cn } from "./cn";

/** Keyboard key hint. Hidden from touch-only layouts by the caller (e.g. `hidden md:inline-flex`). */
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center gap-0.5 rounded-[5px] border border-line border-b-2 bg-surface px-1 font-medium font-sans text-[11px] text-fg-subtle leading-none dark:bg-raised",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
