import { z } from "zod";

/** ISO calendar date, e.g. "2026-11-30". */
export const isoDate = z.iso.date();
/** ISO timestamp with offset, e.g. "2026-11-30T09:15:00.000Z". */
export const isoDateTime = z.iso.datetime({ offset: true });

export const partnerTypes = ["neobank", "fintech", "wallet", "marketplace"] as const;
export const regions = ["EU", "UK", "US", "LATAM", "APAC"] as const;
export const plans = ["starter", "growth", "enterprise"] as const;
export const tiers = ["strategic", "core", "scale"] as const;
export const partnerStatuses = ["onboarding", "live", "paused", "churned"] as const;
export const fundingAssets = ["USDC", "EURC", "USDT"] as const;
export const severities = ["low", "med", "high"] as const;
export const teams = ["Engineering", "Compliance", "Finance", "Product"] as const;
/** Activity log entry types. `email` = an email sent to the partner, `internal` = internal-only note. */
export const noteTypes = ["call", "meeting", "QBR", "email", "escalation", "internal"] as const;
export const memberRoles = ["am", "lead"] as const;
export const contactRoles = [
  "champion",
  "decision_maker",
  "exec_sponsor",
  "technical",
  "finance",
  "operations",
] as const;
export const sentiments = ["positive", "neutral", "negative"] as const;
export const renewalStages = [
  "not_started",
  "discovery",
  "proposal",
  "negotiation",
  "verbal",
  "closed_won",
  "closed_lost",
] as const;
export const forecastCategories = ["commit", "best_case", "at_risk", "omitted"] as const;
export const taskPriorities = ["low", "med", "high"] as const;
export const taskStatuses = ["open", "done"] as const;
export const taskSources = ["manual", "playbook", "alert", "import"] as const;
export const importKinds = ["daily_metrics", "contacts", "tasks"] as const;
export const importStatuses = ["completed", "partial", "failed"] as const;
export const connectorKinds = [
  "crm",
  "warehouse",
  "support",
  "billing",
  "calendar",
  "api",
] as const;
export const connectorStatuses = ["connected", "syncing", "error", "disconnected"] as const;

export const TeamMemberSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(120),
  email: z.email(),
  role: z.enum(memberRoles),
  /** Home region the member covers. */
  region: z.enum(regions),
  title: z.string().min(1).max(120),
});

export const PartnerSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(120),
  type: z.enum(partnerTypes),
  /** Home region (where the partner is headquartered / contracted). */
  region: z.enum(regions),
  /** Regions the partner actually issues cards in. Always includes `region`. */
  markets: z.array(z.enum(regions)).min(1),
  plan: z.enum(plans),
  tier: z.enum(tiers),
  contractStart: isoDate,
  renewalDate: isoDate,
  /** Annual contract value in USD. */
  annualContractValue: z.number().nonnegative(),
  /** Account manager (team member id). */
  ownerId: z.uuid(),
  status: z.enum(partnerStatuses),
  physicalCardsEnabled: z.boolean(),
});

export const DailyMetricSchema = z.object({
  partnerId: z.uuid(),
  date: isoDate,
  cardSpendUsd: z.number().nonnegative(),
  activeCards: z.number().int().nonnegative(),
  transactions: z.number().int().nonnegative(),
  /** Fraction 0–1 (0.045 = 4.5%). */
  declineRate: z.number().min(0).max(1),
  stablecoinFundingUsd: z.number().nonnegative(),
  fundingAsset: z.enum(fundingAssets),
  /** Fraction 0–1 of spend made on physical cards. */
  physicalCardSpendShare: z.number().min(0).max(1),
});

export const EscalationSchema = z.object({
  id: z.uuid(),
  partnerId: z.uuid(),
  openedAt: isoDateTime,
  resolvedAt: isoDateTime.nullable(),
  severity: z.enum(severities),
  team: z.enum(teams),
  summary: z.string().min(1).max(500),
});

/** Activity log entry (calls, meetings, emails, internal notes…). */
export const NoteSchema = z.object({
  id: z.uuid(),
  partnerId: z.uuid(),
  createdAt: isoDateTime,
  type: z.enum(noteTypes),
  /** Optional headline, e.g. an email subject. */
  subject: z.string().max(200).nullable(),
  body: z.string().min(1).max(5000),
  /** Team member who logged it; null for imported/system entries. */
  authorId: z.uuid().nullable(),
  /** Partner contact the activity was with, if any. */
  contactId: z.uuid().nullable(),
});

export const RevenueMonthlySchema = z.object({
  partnerId: z.uuid(),
  /** First day of the month, e.g. "2026-11-01". */
  month: isoDate,
  revenueUsd: z.number().nonnegative(),
});

export const ContactSchema = z.object({
  id: z.uuid(),
  partnerId: z.uuid(),
  name: z.string().min(1).max(120),
  title: z.string().min(1).max(120),
  email: z.email(),
  role: z.enum(contactRoles),
  sentiment: z.enum(sentiments),
  isPrimary: z.boolean(),
  lastContactedAt: isoDateTime.nullable(),
});

/** The open (or most recent) renewal opportunity for a partner. One per partner. */
export const RenewalSchema = z.object({
  id: z.uuid(),
  partnerId: z.uuid(),
  renewalDate: isoDate,
  currentAcv: z.number().nonnegative(),
  /** Proposed ACV for the next term; null until a proposal exists. */
  proposedAcv: z.number().nonnegative().nullable(),
  stage: z.enum(renewalStages),
  forecast: z.enum(forecastCategories),
  nextStep: z.string().max(300).nullable(),
  updatedAt: isoDateTime,
});

export const TaskSchema = z.object({
  id: z.uuid(),
  /** null = not tied to an account (e.g. "prepare team forecast"). */
  partnerId: z.uuid().nullable(),
  ownerId: z.uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullable(),
  dueDate: isoDate,
  /** When to surface a reminder (bell + calendar alarm); null = no reminder. */
  remindAt: isoDateTime.nullable(),
  priority: z.enum(taskPriorities),
  status: z.enum(taskStatuses),
  source: z.enum(taskSources),
  /** For playbook tasks: e.g. "T-90:qbr". Unique per partner + renewal date. */
  playbookKey: z.string().max(60).nullable(),
  /** Hidden from My Day until this date. */
  snoozedUntil: isoDate.nullable(),
  createdAt: isoDateTime,
  completedAt: isoDateTime.nullable(),
});

export const ImportErrorSchema = z.object({
  /** 1-based data row number (header = row 0). */
  row: z.number().int().nonnegative(),
  field: z.string().nullable(),
  message: z.string(),
});

export const ImportJobSchema = z.object({
  id: z.uuid(),
  kind: z.enum(importKinds),
  filename: z.string().min(1).max(255),
  totalRows: z.number().int().nonnegative(),
  acceptedRows: z.number().int().nonnegative(),
  rejectedRows: z.number().int().nonnegative(),
  status: z.enum(importStatuses),
  /** First errors only (capped at 50). */
  errors: z.array(ImportErrorSchema).max(50),
  createdBy: z.uuid().nullable(),
  createdAt: isoDateTime,
});

export const ConnectorSchema = z.object({
  id: z.uuid(),
  kind: z.enum(connectorKinds),
  /** Generic product category name, never a real vendor, e.g. "CRM". */
  name: z.string().min(1).max(80),
  description: z.string().max(300),
  status: z.enum(connectorStatuses),
  lastSyncAt: isoDateTime.nullable(),
  recordsSynced: z.number().int().nonnegative(),
  /** True when the sync is simulated in this demo. */
  simulated: z.boolean(),
});

// ---- Inputs (forms, server actions, API) ----

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

/** Input for logging an activity. */
export const NewNoteSchema = z.object({
  partnerId: z.uuid(),
  type: z.enum(noteTypes),
  subject: optionalText(200),
  body: trimmed(3, 5000, "Note"),
  contactId: z
    .uuid()
    .nullable()
    .optional()
    .transform((v) => v ?? null),
});

export const NewTaskSchema = z.object({
  partnerId: z
    .uuid()
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  ownerId: z.uuid(),
  title: trimmed(3, 200, "Title"),
  description: optionalText(2000),
  dueDate: isoDate,
  remindAt: isoDateTime
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  priority: z.enum(taskPriorities).default("med"),
  source: z.enum(taskSources).default("manual"),
  playbookKey: z
    .string()
    .max(60)
    .nullable()
    .optional()
    .transform((v) => v ?? null),
});

export const TaskPatchSchema = z
  .object({
    title: trimmed(3, 200, "Title"),
    description: optionalText(2000),
    dueDate: isoDate,
    remindAt: isoDateTime.nullable(),
    priority: z.enum(taskPriorities),
    status: z.enum(taskStatuses),
    snoozedUntil: isoDate.nullable(),
    ownerId: z.uuid(),
  })
  .partial();

export const RenewalPatchSchema = z
  .object({
    stage: z.enum(renewalStages),
    forecast: z.enum(forecastCategories),
    proposedAcv: z.number().nonnegative().nullable(),
    nextStep: optionalText(300),
  })
  .partial();

export const ContactPatchSchema = z
  .object({
    sentiment: z.enum(sentiments),
    role: z.enum(contactRoles),
    isPrimary: z.boolean(),
    lastContactedAt: isoDateTime.nullable(),
  })
  .partial();

export const NewContactSchema = z.object({
  partnerId: z.uuid(),
  name: trimmed(2, 120, "Name"),
  title: trimmed(2, 120, "Title"),
  email: z.email("Enter a valid email"),
  role: z.enum(contactRoles),
  sentiment: z.enum(sentiments).default("neutral"),
  isPrimary: z.boolean().default(false),
});

export const NewImportJobSchema = ImportJobSchema.omit({ id: true, createdAt: true });

export const PartnerIdParamSchema = z.object({ id: z.uuid() });
