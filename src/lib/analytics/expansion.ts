import type { DailyMetric, Partner } from "@/lib/types";
import type { ExpansionSuggestion, HealthScore } from "./types";

export interface ExpansionInput {
  partner: Partner;
  metrics: DailyMetric[];
  health: HealthScore;
  /** 75th percentile of last-30-day spend across live partners. */
  portfolioSpendP75: number;
  asOf: string;
}

export function computeExpansionSuggestions(_input: ExpansionInput): ExpansionSuggestion[] {
  throw new Error("not implemented");
}
