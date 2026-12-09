import type { PartnerDetail } from "@/lib/portfolio";
import type { Contact, Renewal, Task } from "@/lib/types";
import type { AccountBrief } from "./types";

export interface BriefInput {
  detail: PartnerDetail;
  contacts: Contact[];
  renewal: Renewal | null;
  tasks: Task[];
  today: string;
}

/** One-page account / QBR brief built only from the account's data. */
export function buildAccountBrief(_input: BriefInput): AccountBrief {
  throw new Error("not implemented");
}
