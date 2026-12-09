"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { route } from "@/components/shell/nav-config";
import { NativeSelect } from "@/components/ui/input";

export interface NavSelectOption {
  value: string;
  label: string;
  /** Where choosing this option navigates (built on the server). */
  href: string;
}

/** A filter select whose options are links: changing it replaces the URL. */
export function NavSelect({
  value,
  options,
  "aria-label": ariaLabel,
  className,
}: {
  value: string;
  options: NavSelectOption[];
  "aria-label": string;
  className?: string;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(value);
  return (
    <NativeSelect
      size="sm"
      aria-label={ariaLabel}
      value={optimistic}
      className={className}
      onChange={(e) => {
        const next = options.find((o) => o.value === e.target.value);
        if (next === undefined) return;
        startTransition(() => {
          setOptimistic(next.value);
          router.replace(route(next.href), { scroll: false });
        });
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </NativeSelect>
  );
}
