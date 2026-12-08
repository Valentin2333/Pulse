import type { DailyMetric, Escalation, Note, Partner, RevenueMonthly } from "@/lib/types";

export interface Dataset {
  partners: Partner[];
  dailyMetrics: DailyMetric[];
  escalations: Escalation[];
  notes: Note[];
  revenueMonthly: RevenueMonthly[];
}
