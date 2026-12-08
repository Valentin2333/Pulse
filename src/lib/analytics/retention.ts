import type { Partner, RevenueMonthly } from "@/lib/types";
import type { RetentionResult } from "./types";

/** Trailing-12-month NRR and GRR per partner and for the portfolio. */
export function computeRetention(
  _partners: Partner[],
  _revenue: RevenueMonthly[],
  _asOf: string,
): RetentionResult {
  throw new Error("not implemented");
}
