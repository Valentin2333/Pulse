import type { HealthBand } from "@/lib/analytics/types";
import type { MemberRole, PartnerStatus, TaskPriority } from "@/lib/types";

/** Minimal partner payload for the command palette and the task form. */
export interface ShellPartner {
  id: string;
  name: string;
  band: HealthBand;
  score: number;
  status: PartnerStatus;
  ownerName: string | null;
}

export interface ShellMember {
  id: string;
  name: string;
  role: MemberRole;
  title: string;
}

export type BellItemKind = "overdue" | "due_today" | "reminder";

export interface BellItem {
  taskId: string;
  kind: BellItemKind;
  title: string;
  dueDate: string;
  remindAt: string | null;
  priority: TaskPriority;
  partnerId: string | null;
  partnerName: string | null;
}

export interface ShellData {
  user: ShellMember;
  team: ShellMember[];
  partners: ShellPartner[];
  bell: BellItem[];
  /** Overdue + due today, for the My Day badge. */
  myDayCount: number;
  /** Active alerts on the user's book (all accounts for the team lead). */
  alertCount: number;
}
