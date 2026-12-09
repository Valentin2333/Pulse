import type { CanonicalTone } from "@/components/ui/labels";
import type { importStatuses } from "@/lib/schemas";
import type { ImportKind } from "@/lib/types";

export type ImportStatus = (typeof importStatuses)[number];

export const importKindLabel: Record<ImportKind, string> = {
  daily_metrics: "Daily metrics",
  contacts: "Contacts",
  tasks: "Tasks",
};

export const importStatusLabel: Record<ImportStatus, string> = {
  completed: "Completed",
  partial: "Partial",
  failed: "Failed",
};

export const importStatusTone: Record<ImportStatus, CanonicalTone> = {
  completed: "positive",
  partial: "warning",
  failed: "critical",
};

/** Data hub tabs, in display order. */
export const DATA_TABS = ["import", "connectors", "api", "history"] as const;
export type DataTab = (typeof DATA_TABS)[number];
