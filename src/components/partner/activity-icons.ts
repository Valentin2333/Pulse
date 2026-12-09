import {
  CheckCircle2,
  CircleDot,
  Lock,
  Mail,
  Phone,
  Presentation,
  TriangleAlert,
  Users,
} from "lucide-react";
import type { Tone } from "@/components/ui/labels";
import type { NoteType } from "@/lib/types";
import type { ActivityKind } from "./activity-events";

export const NOTE_ICON: Record<NoteType, typeof Phone> = {
  call: Phone,
  meeting: Users,
  QBR: Presentation,
  email: Mail,
  internal: Lock,
  escalation: TriangleAlert,
};

export const ACTIVITY_ICON: Record<ActivityKind, typeof Phone> = {
  ...NOTE_ICON,
  escalation_opened: CircleDot,
  escalation_resolved: CheckCircle2,
  task_done: CheckCircle2,
};

export const ACTIVITY_TONE: Record<ActivityKind, Tone> = {
  call: "info",
  meeting: "info",
  QBR: "accent",
  email: "neutral",
  internal: "neutral",
  escalation: "warning",
  escalation_opened: "critical",
  escalation_resolved: "positive",
  task_done: "positive",
};
