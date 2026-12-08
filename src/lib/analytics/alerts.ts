import type { DailyMetric, Escalation, Note, Partner } from "@/lib/types";
import type { Alert } from "./types";

export interface AlertInput {
  partner: Partner;
  metrics: DailyMetric[];
  escalations: Escalation[];
  notes: Note[];
  asOf: string;
}

export function computeAlerts(_input: AlertInput): Alert[] {
  throw new Error("not implemented");
}
