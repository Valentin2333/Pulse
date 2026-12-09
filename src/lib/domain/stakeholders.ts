import type { Contact } from "@/lib/types";
import type { StakeholderGap } from "./types";

/**
 * Relationship coverage gaps: no exec sponsor (high for strategic accounts), no champion,
 * single-threaded (≤ 1 contact reached in 90 days), negative sentiment, champion not reached in 60 days.
 */
export function stakeholderGaps(
  _contacts: Contact[],
  _today: string,
  _tier: "strategic" | "core" | "scale",
): StakeholderGap[] {
  throw new Error("not implemented");
}
