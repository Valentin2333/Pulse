"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "@/components/ui/toast";
import { updateRenewal } from "@/lib/actions/renewals";
import type { ForecastCategory, RenewalStage } from "@/lib/types";
import type { RenewalItem } from "./items";

export interface RenewalItemPatch {
  stage?: RenewalStage;
  forecast?: ForecastCategory;
}

/**
 * Optimistic stage / forecast updates for a list of renewals. The server action revalidates the
 * page, so the confirmed data replaces the optimistic copy; on error the copy rolls back.
 */
export function useRenewalUpdates(items: RenewalItem[]) {
  const [pending, startTransition] = useTransition();
  const [optimistic, apply] = useOptimistic(
    items,
    (state: RenewalItem[], update: { id: string; patch: RenewalItemPatch }) =>
      state.map((i) => (i.id === update.id ? { ...i, ...update.patch } : i)),
  );
  const [pendingIds, markPending] = useOptimistic(
    new Set<string>(),
    (state: Set<string>, id: string) => new Set(state).add(id),
  );

  const update = (item: RenewalItem, patch: RenewalItemPatch, success: string) => {
    startTransition(async () => {
      apply({ id: item.id, patch });
      markPending(item.id);
      const result = await updateRenewal({ id: item.id, patch }).catch(() => ({
        ok: false as const,
        error: "Could not reach the server.",
      }));
      if (result.ok) toast.success(success, { description: item.partnerName });
      else toast.error(result.error, { description: `${item.partnerName} was not changed.` });
    });
  };

  return { items: optimistic, update, pending, pendingIds };
}
