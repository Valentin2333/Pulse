import { AS_OF, daysBetween } from "@/lib/as-of";
import type {
  FundingAsset,
  NoteType,
  PartnerStatus,
  PartnerType,
  Plan,
  Region,
  Severity,
  Team,
  Tier,
} from "@/lib/types";
import type { OwnerKey } from "./team";

/** Multiplier on a partner's base daily level for a given ISO date. */
export type Curve = (date: string) => number;

export interface EscalationSpec {
  openedOn: string;
  /** Days until resolved; null = still open. */
  resolveDays: number | null;
  severity: Severity;
  team: Team;
  summary: string;
  /** Skip the matching "escalation" note (the AM didn't log it). */
  silent?: boolean;
}

export interface NoteSpec {
  on: string;
  type: NoteType;
  body: string;
}

/**
 * Behaviour archetype of a generated partner (story partners have hand-written curves and
 * no profile). Drives curves, notes, renewal stage and seeded tasks.
 */
export type Profile = "steady" | "growing" | "new" | "soft" | "risk" | "drop" | "cold" | "churned";

export interface PartnerSpec {
  key: string;
  profile?: Profile;
  name: string;
  type: PartnerType;
  region: Region;
  markets: Region[];
  plan: Plan;
  contractStart: string;
  renewalDate: string;
  annualContractValue: number;
  /** Owning account manager. */
  owner: OwnerKey;
  tier: Tier;
  status: PartnerStatus;
  physicalCardsEnabled: boolean;
  /** Base daily card spend in USD (before curve, weekday seasonality and noise). */
  spendLevel: number;
  spendCurve: Curve;
  /** Active-card curve; defaults to the spend curve. */
  cardCurve?: Curve;
  /** Average daily spend per active card. */
  spendPerCard: number;
  avgTicket: number;
  declineBase: number;
  /** Returns a decline rate for story periods, or null for the normal behaviour. */
  declineOverride?: (date: string) => number | null;
  primaryAsset: FundingAsset;
  secondaryAsset: FundingAsset;
  /** Share of days funded in the secondary asset. */
  secondaryShare: number;
  physicalShare: number;
  /** Fraction of monthly spend billed as interchange share / processing fee. */
  takeRate: number;
  /** Last day with activity (churned partners). */
  activeUntil?: string;
  /** Generated notes are kept strictly before this date. */
  notesBefore?: string;
  /** Month of the first QBR cycle (0 = Dec, 1 = Jan, 2 = Feb). */
  qbrPhase: 0 | 1 | 2;
  qbrFocus: string;
  /** Routine call/email bodies, used in order. */
  topics: string[];
  escalations: EscalationSpec[];
  storyNotes: NoteSpec[];
}

const offset = (date: string): number => daysBetween(AS_OF, date);

/** Compound growth of `monthlyRate`, equal to 1 on AS_OF. */
export function growth(monthlyRate: number): Curve {
  return (date) => (1 + monthlyRate) ** (offset(date) / 30.44);
}

/** Linear interpolation between dated points; flat outside the first/last point. */
export function piecewise(points: [string, number][]): Curve {
  return (date) => {
    const first = points[0];
    const last = points[points.length - 1];
    if (first === undefined || last === undefined) return 1;
    if (date <= first[0]) return first[1];
    if (date >= last[0]) return last[1];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      if (a === undefined || b === undefined) continue;
      if (date <= b[0]) {
        const t = daysBetween(a[0], date) / daysBetween(a[0], b[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return last[1];
  };
}

const times =
  (...curves: Curve[]): Curve =>
  (date) =>
    curves.reduce((acc, c) => acc * c(date), 1);

/** ~8%/month for most of the year, accelerating to ~18%/month from October. */
const fastGrowth: Curve = (date) => {
  const d = offset(date);
  const pivot = -61;
  if (d >= pivot) return 1.18 ** (d / 30.44);
  return 1.18 ** (pivot / 30.44) * 1.08 ** ((d - pivot) / 30.44);
};

export const partnerSpecs: PartnerSpec[] = [
  {
    // Story 1: churning UK fintech.
    key: "harbourline",
    name: "Harbourline Money",
    type: "fintech",
    region: "UK",
    markets: ["UK", "EU"],
    plan: "growth",
    contractStart: "2024-01-10",
    renewalDate: "2027-01-09",
    annualContractValue: 96_000,
    owner: "maya",
    tier: "core",
    status: "live",
    physicalCardsEnabled: true,
    spendLevel: 115_000,
    spendCurve: times(
      growth(0.01),
      piecewise([
        ["2026-09-30", 1],
        ["2026-10-31", 0.85],
        ["2026-11-01", 0.66],
        ["2026-11-30", 0.32],
      ]),
    ),
    cardCurve: times(
      growth(0.008),
      piecewise([
        ["2026-09-30", 1],
        ["2026-10-31", 0.93],
        ["2026-11-30", 0.66],
      ]),
    ),
    spendPerCard: 22,
    avgTicket: 54,
    declineBase: 0.024,
    primaryAsset: "EURC",
    secondaryAsset: "USDC",
    secondaryShare: 0.42,
    physicalShare: 0.31,
    takeRate: 0.007,
    notesBefore: "2026-10-11",
    qbrPhase: 2,
    qbrFocus: "Discussed EU expansion pacing and the physical card reissue for UK customers.",
    topics: [
      "Weekly check-in with their Head of Payments. Card activations steady; they want a clearer view of authorisation latency per region.",
      "Shared the new reporting export. They asked whether settlement files can be delivered twice daily instead of once.",
      "Call about the EU rollout: Dutch and Irish cohorts live, spend per card slightly below UK. They are testing a cashback promo.",
      "Followed up on the volume discount question from finance. Agreed to revisit pricing as part of the renewal conversation.",
      "Ops sync: physical card reissue completed for UK customers. Delivery times averaged 4 days, partner happy with the vendor switch.",
    ],
    escalations: [
      {
        openedOn: "2026-03-12",
        resolveDays: 3,
        severity: "med",
        team: "Engineering",
        summary: "3DS challenge failures for a subset of UK cardholders after a scheme update.",
      },
      {
        openedOn: "2026-07-08",
        resolveDays: 9,
        severity: "low",
        team: "Finance",
        summary: "Monthly invoice did not reflect the agreed volume discount tier.",
      },
      {
        openedOn: "2026-10-20",
        resolveDays: null,
        severity: "high",
        team: "Engineering",
        summary:
          "Authorisation timeouts at peak hours causing intermittent declines. Partner reports customer complaints and has paused card marketing until fixed.",
        silent: true,
      },
    ],
    storyNotes: [
      {
        on: "2026-09-24",
        type: "call",
        body: "Their new CFO is reviewing all vendor contracts ahead of the January renewal. Heard informally that they are running an RFP for card issuing.",
      },
      {
        on: "2026-10-11",
        type: "email",
        body: "Sent renewal options (2-year term with a lower platform fee) and asked for a call with the CFO. No reply yet.",
      },
    ],
  },
  {
    // Story 2: fast-growing LATAM wallet.
    key: "verdeo",
    name: "Verdeo Wallet",
    type: "wallet",
    region: "LATAM",
    markets: ["LATAM"],
    plan: "growth",
    contractStart: "2025-06-16",
    renewalDate: "2027-06-15",
    annualContractValue: 120_000,
    owner: "maya",
    tier: "core",
    status: "live",
    physicalCardsEnabled: false,
    spendLevel: 450_000,
    spendCurve: fastGrowth,
    spendPerCard: 12,
    avgTicket: 28,
    declineBase: 0.017,
    primaryAsset: "USDC",
    secondaryAsset: "USDT",
    secondaryShare: 0.22,
    physicalShare: 0,
    takeRate: 0.006,
    qbrPhase: 1,
    qbrFocus:
      "They are evaluating a second market (Mexico first, then the US corridor) and asked about physical card lead times.",
    topics: [
      "Growth call: virtual card activations up again month on month, driven by the in-app referral programme. No operational issues.",
      "Their CEO asked whether we can support physical cards for top-tier users. Sent the physical programme overview and pricing.",
      "Reviewed funding flows: mostly USDC, USDT on weekends when their liquidity provider rebalances. Settlement running smoothly.",
      "Discussed plan tiers: at the current run rate they are well beyond the Growth plan assumptions. Will prepare an Enterprise proposal.",
      "Quick sync on the referral campaign: they expect another step up in December and want to pre-provision card capacity.",
    ],
    escalations: [
      {
        openedOn: "2026-04-14",
        resolveDays: 2,
        severity: "low",
        team: "Product",
        summary:
          "Request for a bulk virtual card issuance endpoint to support an onboarding campaign.",
      },
      {
        openedOn: "2026-09-03",
        resolveDays: 5,
        severity: "med",
        team: "Engineering",
        summary: "Webhook delivery lag (up to 4 minutes) during the referral campaign launch.",
      },
    ],
    storyNotes: [
      {
        on: "2026-10-06",
        type: "call",
        body: "Referral campaign launched last week and spend accelerated sharply. They want to talk about launching in a second region in Q1.",
      },
    ],
  },
  {
    // Story 3: US neobank with a decline-rate spike.
    key: "brightpath",
    name: "Brightpath Bank",
    type: "neobank",
    region: "US",
    markets: ["US"],
    plan: "enterprise",
    contractStart: "2023-04-11",
    renewalDate: "2027-04-10",
    annualContractValue: 360_000,
    owner: "priya",
    tier: "strategic",
    status: "live",
    physicalCardsEnabled: true,
    spendLevel: 680_000,
    spendCurve: times(
      growth(0.015),
      // Higher declines mean less approved spend.
      piecewise([
        ["2026-11-09", 1],
        ["2026-11-10", 0.93],
      ]),
    ),
    cardCurve: growth(0.012),
    spendPerCard: 18,
    avgTicket: 42,
    declineBase: 0.015,
    declineOverride: (date) => (date >= "2026-11-10" ? 0.08 : null),
    primaryAsset: "USDC",
    secondaryAsset: "USDT",
    secondaryShare: 0.12,
    physicalShare: 0.44,
    takeRate: 0.005,
    qbrPhase: 2,
    qbrFocus: "Reviewed the fraud-rule roadmap and their plan to migrate legacy debit customers.",
    topics: [
      "Monthly ops review: approval rates healthy, chargeback ratio well under scheme thresholds.",
      "Their risk team asked for more granular MCC controls. Shared the rule engine docs and offered a working session.",
      "Discussed the legacy debit migration: about 30% of customers moved so far, physical card share remains high.",
      "Finance sync on the settlement reconciliation fix. They confirmed the October files balanced.",
    ],
    escalations: [
      {
        openedOn: "2026-01-22",
        resolveDays: 6,
        severity: "med",
        team: "Compliance",
        summary: "KYC refresh backlog flagged in the monthly programme review.",
      },
      {
        openedOn: "2026-05-19",
        resolveDays: 1,
        severity: "low",
        team: "Engineering",
        summary: "Sandbox credentials expired for the partner QA team.",
      },
      {
        openedOn: "2026-08-27",
        resolveDays: 11,
        severity: "med",
        team: "Finance",
        summary: "Funding reconciliation mismatch of about $42k on a settlement file.",
      },
      {
        openedOn: "2026-11-12",
        resolveDays: null,
        severity: "high",
        team: "Compliance",
        summary:
          "Decline rate jumped to ~8% after the partner deployed a new fraud-rule set. Compliance is reviewing MCC blocks and velocity limits before a rollback.",
      },
    ],
    storyNotes: [
      {
        on: "2026-11-11",
        type: "email",
        body: "Partner support flagged a surge in cardholder complaints about declined grocery and fuel transactions since 10 Nov. Pulled decline reason codes for review.",
      },
      {
        on: "2026-11-19",
        type: "call",
        body: "Joint call with their risk lead and our Compliance team. Root cause is an over-broad velocity rule; rollback planned once compliance signs off on the replacement.",
      },
    ],
  },
  {
    // Story 4: paused APAC fintech.
    key: "kestrel",
    name: "Kestrel Pay",
    type: "fintech",
    region: "APAC",
    markets: ["APAC"],
    plan: "starter",
    contractStart: "2025-02-21",
    renewalDate: "2027-02-20",
    annualContractValue: 36_000,
    owner: "daniel",
    tier: "scale",
    status: "paused",
    physicalCardsEnabled: false,
    spendLevel: 10_000,
    spendCurve: piecewise([
      ["2026-07-01", 4],
      ["2026-07-15", 1],
    ]),
    spendPerCard: 22,
    avgTicket: 48,
    declineBase: 0.021,
    primaryAsset: "USDT",
    secondaryAsset: "USDC",
    secondaryShare: 0.15,
    physicalShare: 0,
    takeRate: 0.007,
    qbrPhase: 1,
    qbrFocus: "They expect to resume new card issuance once their restructuring is complete.",
    topics: [
      "Check-in on their funding schedule. Top-ups arriving weekly in USDT, a few days late on occasion.",
      "Partner confirmed card issuance will stay paused for existing customers only. Existing cards continue to work.",
      "Sent a reminder about the renewal timeline and asked for an updated restart plan.",
    ],
    escalations: [
      {
        openedOn: "2026-06-02",
        resolveDays: 14,
        severity: "med",
        team: "Finance",
        summary:
          "Funding top-ups delayed; partner requested a programme pause pending internal restructuring.",
      },
    ],
    storyNotes: [
      {
        on: "2026-07-14",
        type: "email",
        body: "Programme paused at the partner's request: no new card issuance, existing cards stay active. Restart date to be confirmed after their board meeting.",
      },
      {
        on: "2026-11-17",
        type: "call",
        body: "Spoke with their COO. Restructuring done, they hope to restart issuance in Q1 but want to revisit the plan before the February renewal.",
      },
    ],
  },
  {
    // Story 5: churned EU marketplace, offboarded August 2026.
    key: "ostara",
    name: "Ostara Market",
    type: "marketplace",
    region: "EU",
    markets: ["EU"],
    plan: "growth",
    contractStart: "2024-03-01",
    renewalDate: "2026-08-31",
    annualContractValue: 72_000,
    owner: "maya",
    tier: "core",
    status: "churned",
    physicalCardsEnabled: false,
    spendLevel: 100_000,
    spendCurve: piecewise([
      ["2026-05-31", 1],
      ["2026-08-15", 0.4],
    ]),
    spendPerCard: 35,
    avgTicket: 66,
    declineBase: 0.019,
    primaryAsset: "EURC",
    secondaryAsset: "USDC",
    secondaryShare: 0.35,
    physicalShare: 0,
    takeRate: 0.006,
    activeUntil: "2026-08-15",
    notesBefore: "2026-08-21",
    qbrPhase: 0,
    qbrFocus: "Main ask remains multi-currency seller wallets.",
    topics: [
      "Seller payouts running smoothly. They asked again about multi-currency balances for sellers outside the eurozone.",
      "Their product lead shared a roadmap that leans heavily on multi-currency wallets. Flagged the gap to our Product team.",
      "Partner confirmed they are evaluating an alternative provider. Asked for a final pricing proposal.",
    ],
    escalations: [
      {
        openedOn: "2026-02-10",
        resolveDays: 4,
        severity: "med",
        team: "Engineering",
        summary: "Seller payout batch failed twice due to an expired API key rotation.",
      },
      {
        openedOn: "2026-05-06",
        resolveDays: 12,
        severity: "high",
        team: "Product",
        summary:
          "Partner requires multi-currency wallets we do not support; cited as the main reason to evaluate alternatives.",
      },
      {
        openedOn: "2026-07-21",
        resolveDays: 7,
        severity: "low",
        team: "Finance",
        summary: "Final invoice and offboarding settlement of remaining balances.",
      },
    ],
    storyNotes: [
      {
        on: "2026-06-12",
        type: "call",
        body: "Partner gave formal notice: they will not renew and will migrate to a provider with multi-currency wallets by mid-August.",
      },
      {
        on: "2026-08-20",
        type: "email",
        body: "Offboarding complete. All cards closed on 15 Aug and remaining balances returned. Logged lessons learned on the multi-currency gap.",
      },
    ],
  },
  {
    // Story 6: new US fintech, signed June 2026.
    key: "northwind",
    name: "Northwind Pay",
    type: "fintech",
    region: "US",
    markets: ["US"],
    plan: "starter",
    contractStart: "2026-06-01",
    renewalDate: "2027-06-01",
    annualContractValue: 30_000,
    owner: "priya",
    tier: "scale",
    status: "live",
    physicalCardsEnabled: false,
    spendLevel: 32_000,
    spendCurve: growth(0.12),
    spendPerCard: 20,
    avgTicket: 46,
    declineBase: 0.022,
    primaryAsset: "USDC",
    secondaryAsset: "USDT",
    secondaryShare: 0.1,
    physicalShare: 0,
    takeRate: 0.008,
    qbrPhase: 2,
    qbrFocus: "Onboarding retrospective; next milestone is their first marketing push in January.",
    topics: [
      "Launch-week check-in: first cards issued, provisioning to mobile wallets mostly working.",
      "Reviewed their onboarding funnel. KYC pass rate is good; card activation could improve with a welcome bonus.",
      "Shared best practices from other fintechs on reducing early-life declines.",
      "Monthly check-in: steady growth in active cards, no open issues. They asked about the Growth plan pricing.",
    ],
    escalations: [
      {
        openedOn: "2026-06-18",
        resolveDays: 3,
        severity: "low",
        team: "Engineering",
        summary:
          "Card provisioning to mobile wallets failing for a small subset of devices during launch week.",
      },
    ],
    storyNotes: [
      {
        on: "2026-06-02",
        type: "call",
        body: "Kick-off call after contract signature. Go-live planned for this week with an initial employee pilot.",
      },
    ],
  },
  {
    // Story 7: EU neobank funded almost entirely in USDC.
    key: "tidewater",
    name: "Tidewater Neo",
    type: "neobank",
    region: "EU",
    markets: ["EU"],
    plan: "growth",
    contractStart: "2024-03-26",
    renewalDate: "2027-03-25",
    annualContractValue: 96_000,
    owner: "maya",
    tier: "core",
    status: "live",
    physicalCardsEnabled: true,
    spendLevel: 150_000,
    spendCurve: growth(0.025),
    spendPerCard: 18,
    avgTicket: 38,
    declineBase: 0.016,
    primaryAsset: "USDC",
    secondaryAsset: "USDT",
    secondaryShare: 0.02,
    physicalShare: 0.27,
    takeRate: 0.006,
    qbrPhase: 1,
    qbrFocus:
      "Treasury still converts EUR to USDC before every top-up; we suggested a direct EURC rail to cut FX costs.",
    topics: [
      "Monthly sync: spend growing steadily, approval rate stable. They funded exclusively in USDC again this month.",
      "Their treasury lead asked how other EU partners handle FX on top-ups. Shared a short note on EURC funding.",
      "Physical card share holding around a quarter of spend. They plan a metal card for premium customers next year.",
      "Call about their Spanish launch; expected to go live in spring with the same programme setup.",
    ],
    escalations: [
      {
        openedOn: "2026-04-02",
        resolveDays: 2,
        severity: "low",
        team: "Finance",
        summary: "Duplicate funding confirmation emails for a single USDC top-up.",
      },
    ],
    storyNotes: [],
  },
  {
    // Steady, large EU marketplace.
    key: "meridian",
    name: "Meridian Marketplace",
    type: "marketplace",
    region: "EU",
    markets: ["EU", "UK"],
    plan: "enterprise",
    contractStart: "2023-01-21",
    renewalDate: "2027-01-20",
    annualContractValue: 300_000,
    owner: "daniel",
    tier: "strategic",
    status: "live",
    physicalCardsEnabled: true,
    spendLevel: 500_000,
    spendCurve: growth(0.02),
    spendPerCard: 35,
    avgTicket: 68,
    declineBase: 0.014,
    primaryAsset: "EURC",
    secondaryAsset: "USDC",
    secondaryShare: 0.4,
    physicalShare: 0.22,
    takeRate: 0.0055,
    qbrPhase: 2,
    qbrFocus: "Renewal terms discussed early; they want a 3-year deal with UK volume tiers.",
    topics: [
      "Monthly ops review: seller card spend up, settlement in EURC and USDC both clean.",
      "Discussed UK seller growth and the impact of the new VAT rules on card usage.",
      "They asked for a dedicated sandbox for their payments squad. Raised with Engineering.",
      "Pre-renewal call: positive feedback on reliability, asked for improved dispute tooling.",
      "Shared draft renewal proposal with UK volume tiers. Legal review on their side next week.",
    ],
    escalations: [
      {
        openedOn: "2026-01-15",
        resolveDays: 3,
        severity: "med",
        team: "Engineering",
        summary: "Card program API returned intermittent 502s during their January sales event.",
      },
      {
        openedOn: "2026-06-24",
        resolveDays: 5,
        severity: "low",
        team: "Product",
        summary: "Request to expose seller-level spend limits in the dashboard.",
      },
      {
        openedOn: "2026-09-30",
        resolveDays: 2,
        severity: "med",
        team: "Compliance",
        summary: "Clarification needed on UK seller onboarding documentation requirements.",
      },
    ],
    storyNotes: [],
  },
  {
    // Amber: UK fintech, mild decline, open pricing escalation, renewal in ~20 days.
    key: "saltmarsh",
    name: "Saltmarsh Finance",
    type: "fintech",
    region: "UK",
    markets: ["UK"],
    plan: "growth",
    contractStart: "2024-12-21",
    renewalDate: "2026-12-20",
    annualContractValue: 84_000,
    owner: "maya",
    tier: "core",
    status: "live",
    physicalCardsEnabled: true,
    spendLevel: 85_000,
    spendCurve: times(
      growth(0.005),
      piecewise([
        ["2026-10-01", 1],
        ["2026-11-30", 0.78],
      ]),
    ),
    cardCurve: times(
      growth(0.004),
      piecewise([
        ["2026-10-01", 1],
        ["2026-11-30", 0.93],
      ]),
    ),
    spendPerCard: 22,
    avgTicket: 52,
    declineBase: 0.025,
    primaryAsset: "USDC",
    secondaryAsset: "EURC",
    secondaryShare: 0.3,
    physicalShare: 0.36,
    takeRate: 0.0065,
    qbrPhase: 2,
    qbrFocus: "Renewal on the agenda; they are price sensitive after a competing quote.",
    topics: [
      "Check-in: spend flat, they are focused on reducing customer acquisition cost this quarter.",
      "Discussed decline reasons; most are insufficient funds, nothing programme-related.",
      "They mentioned a competing quote with lower per-card fees. Asked for our best renewal terms.",
      "Sent a revised renewal proposal with a lower platform fee in exchange for a 2-year term.",
    ],
    escalations: [
      {
        openedOn: "2026-08-11",
        resolveDays: 6,
        severity: "low",
        team: "Finance",
        summary: "Invoice currency mismatch (GBP vs USD) on the July statement.",
      },
      {
        openedOn: "2026-11-04",
        resolveDays: null,
        severity: "med",
        team: "Product",
        summary:
          "Partner requests tiered per-card pricing before signing the renewal; competing quote received.",
      },
    ],
    storyNotes: [
      {
        on: "2026-11-24",
        type: "call",
        body: "Renewal call: they will decide by mid-December. Spend softened over the last two months as they cut paid acquisition.",
      },
    ],
  },
  {
    // Steady APAC wallet.
    key: "sunda",
    name: "Sunda Wallet",
    type: "wallet",
    region: "APAC",
    markets: ["APAC"],
    plan: "growth",
    contractStart: "2025-02-06",
    renewalDate: "2027-02-05",
    annualContractValue: 60_000,
    owner: "daniel",
    tier: "core",
    status: "live",
    physicalCardsEnabled: false,
    spendLevel: 80_000,
    spendCurve: growth(0.015),
    spendPerCard: 12,
    avgTicket: 26,
    declineBase: 0.019,
    primaryAsset: "USDT",
    secondaryAsset: "USDC",
    secondaryShare: 0.25,
    physicalShare: 0,
    takeRate: 0.0065,
    qbrPhase: 0,
    qbrFocus: "Interested in travel-focused card features for their Singapore user base.",
    topics: [
      "Monthly sync: steady growth, card usage peaks around paydays. No open issues.",
      "Discussed travel features: FX markup transparency and multi-currency display.",
      "Their compliance team asked for an updated AML policy pack. Sent the latest version.",
      "Renewal preview: happy with the programme, expect to renew on similar terms.",
    ],
    escalations: [],
    storyNotes: [],
  },
  {
    // Steady US neobank with a LATAM corridor.
    key: "arbor",
    name: "Arbor Neobank",
    type: "neobank",
    region: "US",
    markets: ["US", "LATAM"],
    plan: "enterprise",
    contractStart: "2024-03-16",
    renewalDate: "2027-03-15",
    annualContractValue: 240_000,
    owner: "priya",
    tier: "core",
    status: "live",
    physicalCardsEnabled: true,
    spendLevel: 230_000,
    spendCurve: growth(0.02),
    spendPerCard: 18,
    avgTicket: 40,
    declineBase: 0.017,
    primaryAsset: "USDC",
    secondaryAsset: "USDT",
    secondaryShare: 0.18,
    physicalShare: 0.4,
    takeRate: 0.006,
    qbrPhase: 1,
    qbrFocus:
      "Their LATAM remittance corridor keeps growing; reviewing card limits for cross-border users.",
    topics: [
      "Monthly ops review: approval rates stable, LATAM corridor now a fifth of spend.",
      "Discussed raising daily limits for verified cross-border customers.",
      "They asked about Apple Pay and Google Pay provisioning stats. Shared the dashboard export.",
      "Check-in: no issues, planning a holiday-season cashback campaign.",
    ],
    escalations: [
      {
        openedOn: "2026-02-26",
        resolveDays: 8,
        severity: "med",
        team: "Compliance",
        summary: "Sanctions screening false positives delaying card issuance for LATAM customers.",
      },
      {
        openedOn: "2026-10-07",
        resolveDays: 1,
        severity: "low",
        team: "Engineering",
        summary: "Delayed transaction webhooks for about 20 minutes after a deploy.",
      },
    ],
    storyNotes: [],
  },
  {
    // Amber: small LATAM marketplace, mild decline, renewal in ~33 days.
    key: "coralis",
    name: "Coralis Market",
    type: "marketplace",
    region: "LATAM",
    markets: ["LATAM", "US"],
    plan: "starter",
    contractStart: "2025-01-02",
    renewalDate: "2027-01-02",
    annualContractValue: 24_000,
    owner: "maya",
    tier: "scale",
    status: "live",
    physicalCardsEnabled: false,
    spendLevel: 23_000,
    spendCurve: times(
      growth(0.008),
      piecewise([
        ["2026-10-01", 1],
        ["2026-11-30", 0.85],
      ]),
    ),
    cardCurve: growth(0.002),
    spendPerCard: 35,
    avgTicket: 62,
    declineBase: 0.027,
    primaryAsset: "USDT",
    secondaryAsset: "USDC",
    secondaryShare: 0.3,
    physicalShare: 0,
    takeRate: 0.0075,
    qbrPhase: 0,
    qbrFocus:
      "Seller activity softening; they are exploring a loyalty programme to re-engage sellers.",
    topics: [
      "Check-in: seller card spend slightly down, they attribute it to seasonality in their categories.",
      "Discussed reducing payout failures; most were due to stale seller bank details.",
      "They asked whether a cheaper plan exists for low-volume periods. Explained the Starter terms.",
    ],
    escalations: [
      {
        openedOn: "2026-09-16",
        resolveDays: 10,
        severity: "med",
        team: "Engineering",
        summary: "Seller payout file failures caused delayed card top-ups for some sellers.",
      },
    ],
    storyNotes: [
      {
        on: "2026-11-20",
        type: "call",
        body: "Pre-renewal call: spend down vs October. They want to renew but are asking for a lighter commitment.",
      },
    ],
  },
];
