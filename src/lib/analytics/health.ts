import type { DailyMetric, Escalation, Partner } from "@/lib/types";
import type { HealthScore } from "./types";

export interface HealthInput {
  partner: Partner;
  /** This partner's daily metrics (any order). */
  metrics: DailyMetric[];
  /** This partner's escalations. */
  escalations: Escalation[];
  asOf: string;
}

export function computeHealthScore(_input: HealthInput): HealthScore {
  throw new Error("not implemented");
}
