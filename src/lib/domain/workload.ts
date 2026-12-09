import type { PartnerSummary } from "@/lib/portfolio";
import type { Renewal, Task, TeamMember } from "@/lib/types";
import type { MemberWorkload } from "./types";

/** Per-AM book and workload. Churned partners excluded. Sorted like `members`. */
export function teamWorkload(
  _members: TeamMember[],
  _summaries: PartnerSummary[],
  _tasks: Task[],
  _renewals: Renewal[],
  _today: string,
): MemberWorkload[] {
  throw new Error("not implemented");
}
