import type { z } from "zod";
import type {
  ConnectorSchema,
  ContactPatchSchema,
  ContactSchema,
  connectorKinds,
  connectorStatuses,
  contactRoles,
  DailyMetricSchema,
  EscalationSchema,
  forecastCategories,
  fundingAssets,
  ImportErrorSchema,
  ImportJobSchema,
  importKinds,
  memberRoles,
  NewContactSchema,
  NewImportJobSchema,
  NewNoteSchema,
  NewTaskSchema,
  NoteSchema,
  noteTypes,
  PartnerSchema,
  partnerStatuses,
  partnerTypes,
  plans,
  RenewalPatchSchema,
  RenewalSchema,
  RevenueMonthlySchema,
  regions,
  renewalStages,
  sentiments,
  severities,
  TaskPatchSchema,
  TaskSchema,
  TeamMemberSchema,
  taskPriorities,
  taskSources,
  taskStatuses,
  teams,
  tiers,
} from "./schemas";

export type TeamMember = z.infer<typeof TeamMemberSchema>;
export type Partner = z.infer<typeof PartnerSchema>;
export type DailyMetric = z.infer<typeof DailyMetricSchema>;
export type Escalation = z.infer<typeof EscalationSchema>;
export type Note = z.infer<typeof NoteSchema>;
export type RevenueMonthly = z.infer<typeof RevenueMonthlySchema>;
export type Contact = z.infer<typeof ContactSchema>;
export type Renewal = z.infer<typeof RenewalSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type ImportError = z.infer<typeof ImportErrorSchema>;
export type ImportJob = z.infer<typeof ImportJobSchema>;
export type Connector = z.infer<typeof ConnectorSchema>;

export type NewNote = z.output<typeof NewNoteSchema>;
export type NewTask = z.output<typeof NewTaskSchema>;
export type TaskPatch = z.output<typeof TaskPatchSchema>;
export type RenewalPatch = z.output<typeof RenewalPatchSchema>;
export type ContactPatch = z.output<typeof ContactPatchSchema>;
export type NewContact = z.output<typeof NewContactSchema>;
export type NewImportJob = z.output<typeof NewImportJobSchema>;

export type PartnerType = (typeof partnerTypes)[number];
export type Region = (typeof regions)[number];
export type Plan = (typeof plans)[number];
export type Tier = (typeof tiers)[number];
export type PartnerStatus = (typeof partnerStatuses)[number];
export type FundingAsset = (typeof fundingAssets)[number];
export type Severity = (typeof severities)[number];
export type Team = (typeof teams)[number];
export type NoteType = (typeof noteTypes)[number];
export type MemberRole = (typeof memberRoles)[number];
export type ContactRole = (typeof contactRoles)[number];
export type Sentiment = (typeof sentiments)[number];
export type RenewalStage = (typeof renewalStages)[number];
export type ForecastCategory = (typeof forecastCategories)[number];
export type TaskPriority = (typeof taskPriorities)[number];
export type TaskStatus = (typeof taskStatuses)[number];
export type TaskSource = (typeof taskSources)[number];
export type ImportKind = (typeof importKinds)[number];
export type ConnectorKind = (typeof connectorKinds)[number];
export type ConnectorStatus = (typeof connectorStatuses)[number];
