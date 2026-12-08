import { z } from "zod";

/** ISO calendar date, e.g. "2026-11-30". */
export const isoDate = z.iso.date();
/** ISO timestamp with offset, e.g. "2026-11-30T09:15:00.000Z". */
export const isoDateTime = z.iso.datetime({ offset: true });

export const partnerTypes = ["neobank", "fintech", "wallet", "marketplace"] as const;
export const regions = ["EU", "UK", "US", "LATAM", "APAC"] as const;
export const plans = ["starter", "growth", "enterprise"] as const;
export const partnerStatuses = ["onboarding", "live", "paused", "churned"] as const;
export const fundingAssets = ["USDC", "EURC", "USDT"] as const;
export const severities = ["low", "med", "high"] as const;
export const teams = ["Engineering", "Compliance", "Finance", "Product"] as const;
export const noteTypes = ["call", "QBR", "email", "escalation"] as const;

export const PartnerSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(120),
  type: z.enum(partnerTypes),
  /** Home region (where the partner is headquartered / contracted). */
  region: z.enum(regions),
  /** Regions the partner actually issues cards in. Always includes `region`. */
  markets: z.array(z.enum(regions)).min(1),
  plan: z.enum(plans),
  contractStart: isoDate,
  renewalDate: isoDate,
  /** Annual contract value in USD. */
  annualContractValue: z.number().nonnegative(),
  accountManager: z.string().min(1),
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

export const NoteSchema = z.object({
  id: z.uuid(),
  partnerId: z.uuid(),
  createdAt: isoDateTime,
  type: z.enum(noteTypes),
  body: z.string().min(1).max(2000),
  authorId: z.uuid().nullable(),
});

export const RevenueMonthlySchema = z.object({
  partnerId: z.uuid(),
  /** First day of the month, e.g. "2026-11-01". */
  month: isoDate,
  revenueUsd: z.number().nonnegative(),
});

/** Input for the "add note" form / server action. */
export const NewNoteSchema = z.object({
  partnerId: z.uuid(),
  type: z.enum(noteTypes),
  body: z.string().trim().min(3, "Note must be at least 3 characters").max(2000),
});

export const PartnerIdParamSchema = z.object({ id: z.uuid() });
