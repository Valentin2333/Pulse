import {
  CalendarClock,
  Handshake,
  LifeBuoy,
  type LucideIcon,
  Presentation,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import type { CanonicalTone } from "@/components/ui/labels";
import type { EmailCategory } from "@/lib/domain/types";

export const CATEGORY_ORDER: EmailCategory[] = [
  "renewal",
  "qbr",
  "risk",
  "escalation",
  "expansion",
  "relationship",
];

export const categoryLabel: Record<EmailCategory, string> = {
  renewal: "Renewal",
  qbr: "QBR",
  risk: "Risk",
  escalation: "Escalation",
  expansion: "Expansion",
  relationship: "Relationship",
};

export const categoryIcon: Record<EmailCategory, LucideIcon> = {
  renewal: CalendarClock,
  qbr: Presentation,
  risk: TriangleAlert,
  escalation: LifeBuoy,
  expansion: TrendingUp,
  relationship: Handshake,
};

export const categoryTone: Record<EmailCategory, CanonicalTone> = {
  renewal: "accent",
  qbr: "info",
  risk: "warning",
  escalation: "critical",
  expansion: "positive",
  relationship: "neutral",
};
