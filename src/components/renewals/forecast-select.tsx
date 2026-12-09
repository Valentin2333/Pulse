"use client";

import { useOptimistic, useTransition } from "react";
import { NativeSelect } from "@/components/ui/input";
import { forecastLabel } from "@/components/ui/labels";
import { toast } from "@/components/ui/toast";
import { updateRenewal } from "@/lib/actions/renewals";
import { forecastCategories } from "@/lib/schemas";
import type { ForecastCategory } from "@/lib/types";

/** Inline forecast change for one renewal (optimistic, toast on result). */
export function ForecastSelect({
  renewalId,
  partnerName,
  value,
}: {
  renewalId: string;
  partnerName: string;
  value: ForecastCategory;
}) {
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(value);
  return (
    <NativeSelect
      size="sm"
      aria-label={`Forecast for ${partnerName}`}
      value={optimistic}
      aria-busy={pending || undefined}
      data-testid="forecast-select"
      className="w-32"
      onChange={(e) => {
        const next = forecastCategories.find((f) => f === e.target.value);
        if (next === undefined) return;
        startTransition(async () => {
          setOptimistic(next);
          const result = await updateRenewal({ id: renewalId, patch: { forecast: next } }).catch(
            () => ({ ok: false as const, error: "Could not reach the server." }),
          );
          if (result.ok) {
            toast.success(`Forecast set to ${forecastLabel[next]}`, { description: partnerName });
          } else {
            toast.error(result.error, { description: `${partnerName} was not changed.` });
          }
        });
      }}
    >
      {forecastCategories.map((f) => (
        <option key={f} value={f}>
          {forecastLabel[f]}
        </option>
      ))}
    </NativeSelect>
  );
}
