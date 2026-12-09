"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { route } from "@/components/shell/nav-config";
import { SegmentedControl } from "@/components/ui/radio-group";
import type { Scope } from "./url";

/** My book / All accounts. Hrefs are built on the server so the URL stays the single source of truth. */
export function ScopeToggle({
  value,
  hrefs,
  counts,
  mineLabel = "My book",
  allLabel = "All accounts",
}: {
  value: Scope;
  hrefs: Record<Scope, string>;
  counts?: Partial<Record<Scope, number>>;
  mineLabel?: string;
  allLabel?: string;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(value);
  return (
    <SegmentedControl<Scope>
      aria-label="Scope"
      value={optimistic}
      onValueChange={(next) =>
        startTransition(() => {
          setOptimistic(next);
          router.push(route(hrefs[next]), { scroll: false });
        })
      }
      options={[
        { value: "mine", label: mineLabel, count: counts?.mine },
        { value: "all", label: allLabel, count: counts?.all },
      ]}
    />
  );
}
