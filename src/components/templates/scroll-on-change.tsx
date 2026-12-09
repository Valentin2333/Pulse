"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * On narrow screens (list stacked above the detail), scrolls the detail into view when the
 * selected template changes, so tapping a template shows it. No-op on the first render and on
 * wide screens where both are visible side by side.
 */
export function ScrollOnChange({
  watch,
  id,
  className,
  children,
}: {
  watch: string;
  id: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useRef(watch);
  useEffect(() => {
    if (seen.current === watch) return;
    seen.current = watch;
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });
  return (
    <div ref={ref} id={id} className={className}>
      {children}
    </div>
  );
}
