"use client";

import { useEffect, useRef } from "react";
import { type LinkTabItem, LinkTabs } from "@/components/ui/tabs";

/** URL-driven account tabs; keeps the active tab scrolled into view on narrow screens. */
export function AccountTabs({ items, active }: { items: LinkTabItem[]; active: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the active tab changes.
  useEffect(() => {
    const current = ref.current?.querySelector<HTMLElement>("[aria-current=page]");
    current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);
  return (
    <div ref={ref}>
      <LinkTabs items={items} active={active} aria-label="Account sections" />
    </div>
  );
}
