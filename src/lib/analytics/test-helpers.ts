import { addDays } from "@/lib/as-of";
import type { DailyMetric, Escalation, Note, Partner, RevenueMonthly } from "@/lib/types";
import type { HealthBand, HealthScore } from "./types";

/** Test fixtures: small hand-built records with sensible defaults. */

export const ASOF = "2026-11-30";
export const PID = "00000000-0000-4000-8000-000000000001";
export const OWNER_ID = "00000000-0000-4000-8000-0000000000a1";

export function makePartner(overrides: Partial<Partner> = {}): Partner {
  return {
    id: PID,
    name: "Acme Pay",
    type: "fintech",
    region: "EU",
    markets: ["EU"],
    plan: "growth",
    contractStart: "2024-01-01",
    renewalDate: "2027-06-30",
    annualContractValue: 250_000,
    tier: "core",
    ownerId: OWNER_ID,
    status: "live",
    physicalCardsEnabled: true,
    ...overrides,
  };
}

export function makeMetric(overrides: Partial<DailyMetric> = {}): DailyMetric {
  return {
    partnerId: PID,
    date: ASOF,
    cardSpendUsd: 0,
    activeCards: 0,
    transactions: 0,
    declineRate: 0,
    stablecoinFundingUsd: 0,
    fundingAsset: "USDC",
    physicalCardSpendShare: 0,
    ...overrides,
  };
}

/** One metric per day for `days` days ending on `end` (inclusive). */
export function series(
  end: string,
  days: number,
  overrides: Partial<DailyMetric> = {},
): DailyMetric[] {
  return Array.from({ length: days }, (_, i) =>
    makeMetric({ ...overrides, date: addDays(end, -i) }),
  );
}

/** 60 days ending on asOf: previous-30 window uses `previous`, last-30 window uses `last`. */
export function twoWindows(
  previous: Partial<DailyMetric>,
  last: Partial<DailyMetric>,
  asOf = ASOF,
): DailyMetric[] {
  return [...series(addDays(asOf, -30), 30, previous), ...series(asOf, 30, last)];
}

export function makeEscalation(overrides: Partial<Escalation> = {}): Escalation {
  return {
    id: "00000000-0000-4000-8000-00000000e001",
    partnerId: PID,
    openedAt: "2026-11-01T10:00:00.000Z",
    resolvedAt: null,
    severity: "high",
    team: "Engineering",
    summary: "Card authorisations failing",
    ...overrides,
  };
}

export function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: "00000000-0000-4000-8000-00000000a001",
    partnerId: PID,
    createdAt: "2026-11-20T10:00:00.000Z",
    type: "call",
    subject: null,
    body: "Weekly sync",
    authorId: null,
    contactId: null,
    ...overrides,
  };
}

export function makeRevenue(partnerId: string, month: string, revenueUsd: number): RevenueMonthly {
  return { partnerId, month, revenueUsd };
}

export function makeHealth(band: HealthBand, score = 75): HealthScore {
  return { score, band, components: [] };
}
