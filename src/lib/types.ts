import type { z } from "zod";
import type {
  DailyMetricSchema,
  EscalationSchema,
  fundingAssets,
  NewNoteSchema,
  NoteSchema,
  noteTypes,
  PartnerSchema,
  partnerStatuses,
  partnerTypes,
  plans,
  RevenueMonthlySchema,
  regions,
  severities,
  teams,
} from "./schemas";

export type Partner = z.infer<typeof PartnerSchema>;
export type DailyMetric = z.infer<typeof DailyMetricSchema>;
export type Escalation = z.infer<typeof EscalationSchema>;
export type Note = z.infer<typeof NoteSchema>;
export type RevenueMonthly = z.infer<typeof RevenueMonthlySchema>;
export type NewNote = z.infer<typeof NewNoteSchema>;

export type PartnerType = (typeof partnerTypes)[number];
export type Region = (typeof regions)[number];
export type Plan = (typeof plans)[number];
export type PartnerStatus = (typeof partnerStatuses)[number];
export type FundingAsset = (typeof fundingAssets)[number];
export type Severity = (typeof severities)[number];
export type Team = (typeof teams)[number];
export type NoteType = (typeof noteTypes)[number];
