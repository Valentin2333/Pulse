import type { Alert, HealthScore } from "@/lib/analytics";
import { makeHealth, makePartner, OWNER_ID, PID } from "@/lib/analytics/test-helpers";
import type { PartnerSummary } from "@/lib/portfolio";
import type { Contact, Escalation, Partner, Renewal, Task, TeamMember } from "@/lib/types";

/** Domain test fixtures. Reuses the analytics builders for partners and metrics. */

export {
  ASOF,
  makeEscalation,
  makeHealth,
  makePartner,
  OWNER_ID,
  PID,
} from "@/lib/analytics/test-helpers";

export const TODAY = "2026-11-30";
export const PID2 = "00000000-0000-4000-8000-000000000002";
export const OWNER2_ID = "00000000-0000-4000-8000-0000000000a2";

/** Deterministic uuid from a small number, e.g. uid(7) → "...000000000007". */
export function uid(n: number, prefix = "0000"): string {
  return `00000000-0000-4000-8000-${prefix}${String(n).padStart(8, "0")}`;
}

export function makeMember(overrides: Partial<TeamMember> = {}): TeamMember {
  return {
    id: OWNER_ID,
    name: "Maya Lindqvist",
    email: "maya.lindqvist@pulse.example",
    role: "am",
    region: "EU",
    title: "Senior Account Manager",
    ...overrides,
  };
}

export function makeRenewal(overrides: Partial<Renewal> = {}): Renewal {
  return {
    id: uid(1, "7777"),
    partnerId: PID,
    renewalDate: "2027-03-30",
    currentAcv: 250_000,
    proposedAcv: null,
    stage: "not_started",
    forecast: "best_case",
    nextStep: null,
    updatedAt: "2026-11-01T09:00:00.000Z",
    ...overrides,
  };
}

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: uid(1, "5555"),
    partnerId: PID,
    ownerId: OWNER_ID,
    title: "Follow up on card programme",
    description: null,
    dueDate: TODAY,
    remindAt: null,
    priority: "med",
    status: "open",
    source: "manual",
    playbookKey: null,
    snoozedUntil: null,
    createdAt: "2026-11-01T09:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

export function makeContact(overrides: Partial<Contact> = {}): Contact {
  return {
    id: uid(1, "cccc"),
    partnerId: PID,
    name: "Jordan Reyes",
    title: "Head of Payments",
    email: "jordan.reyes@acme.example",
    role: "champion",
    sentiment: "positive",
    isPrimary: true,
    lastContactedAt: "2026-11-20T10:00:00.000Z",
    ...overrides,
  };
}

export function makeAlert(overrides: Partial<Alert> = {}): Alert {
  const partnerId = overrides.partnerId ?? PID;
  const rule = overrides.rule ?? "SPEND_DROP";
  return {
    id: `${partnerId}:${rule}`,
    partnerId,
    rule,
    severity: "high",
    title: "Spend down 41%",
    message: "Card spend fell 41.0%.",
    evidence: {},
    ...overrides,
  };
}

/** Health score with the five standard components, so lookups by key work. */
export function makeFullHealth(
  score = 75,
  values: { declineRate?: number; highSevEscalations?: number } = {},
): HealthScore {
  const base = makeHealth(score >= 70 ? "green" : score >= 40 ? "amber" : "red", score);
  const component = (key: HealthScore["components"][number]["key"], value: number) => ({
    key,
    label: key,
    value,
    displayValue: String(value),
    points: 0,
    maxPoints: 0,
    reason: "",
  });
  return {
    ...base,
    components: [
      component("spendTrend", 0),
      component("cardTrend", 0),
      component("declineRate", values.declineRate ?? 0.03),
      component("highSevEscalations", values.highSevEscalations ?? 0),
      component("renewal", 120),
    ],
  };
}

export function makeSummary(
  overrides: Partial<PartnerSummary> & { partner?: Partner } = {},
): PartnerSummary {
  const partner = overrides.partner ?? makePartner();
  return {
    partner,
    owner: makeMember(),
    renewal: null,
    health: makeFullHealth(),
    alerts: [],
    suggestions: [],
    retention: undefined,
    risk: "low",
    spend: { last30: 1_640_000, previous30: 1_500_000, change: 0.0933 },
    activeCards: { last30: 12_400, previous30: 12_000, change: 0.033 },
    daysToRenewal: 120,
    openEscalations: 0,
    ...overrides,
  };
}

export function makeOpenEscalation(overrides: Partial<Escalation> = {}): Escalation {
  return {
    id: uid(1, "eeee"),
    partnerId: PID,
    openedAt: "2026-11-10T10:00:00.000Z",
    resolvedAt: null,
    severity: "high",
    team: "Engineering",
    summary: "3DS challenge failures on EU issuing BIN",
    ...overrides,
  };
}
