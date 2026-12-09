import { AS_OF, addDays } from "@/lib/as-of";
import type { FundingAsset, PartnerType, Plan, Region, Severity, Team, Tier } from "@/lib/types";
import {
  type Curve,
  type EscalationSpec,
  growth,
  type PartnerSpec,
  type Profile,
  piecewise,
} from "./partners";
import type { Rng } from "./prng";
import type { OwnerKey } from "./team";

/**
 * The 48 procedurally generated partners. Names, owner, tier, profile and days-to-renewal are
 * fixed here so the portfolio mix is controlled; everything else is drawn from the seeded PRNG.
 * All names are invented.
 */
type Row = [
  name: string,
  type: PartnerType,
  region: Region,
  tier: Tier,
  owner: OwnerKey,
  profile: Profile,
  renewIn: number,
];

export const GENERATED_ROWS: Row[] = [
  // Maya Lindqvist (UK & Europe)
  ["Quaystone Finance", "fintech", "UK", "core", "maya", "steady", 58],
  ["Alderglen Bank", "neobank", "UK", "strategic", "maya", "steady", 150],
  ["Selkie Money", "fintech", "EU", "scale", "maya", "soft", 12],
  ["Fjellmark Pay", "fintech", "EU", "scale", "maya", "growing", 88],
  ["Ironbark Neo", "neobank", "EU", "core", "maya", "steady", 240],
  ["Copperwick Wallet", "wallet", "UK", "scale", "maya", "new", 300],
  // Daniel Okafor (Europe)
  ["Lindenridge Bank", "neobank", "EU", "strategic", "daniel", "steady", 74],
  ["Bramblegate Market", "marketplace", "EU", "core", "daniel", "soft", 45],
  ["Tessellate Pay", "fintech", "EU", "scale", "daniel", "steady", 26],
  ["Larkspur Finance", "fintech", "EU", "scale", "daniel", "cold", 130],
  ["Gildmoor Market", "marketplace", "UK", "core", "daniel", "churned", -95],
  ["Heronsgate Pay", "fintech", "UK", "scale", "daniel", "steady", 205],
  ["Orrery Neobank", "neobank", "EU", "core", "daniel", "growing", 98],
  ["Kittiwake Neo", "neobank", "EU", "scale", "daniel", "new", 270],
  // Priya Raman (North America)
  ["Calloway Cards", "fintech", "US", "strategic", "priya", "growing", 118],
  ["Brindle Pay", "fintech", "US", "core", "priya", "risk", 24],
  ["Emberly Money", "neobank", "US", "scale", "priya", "steady", 152],
  ["Fernhollow Bank", "neobank", "US", "core", "priya", "steady", 160],
  ["Inkwell Finance", "fintech", "US", "scale", "priya", "soft", 83],
  ["Oakhaven Bank", "neobank", "US", "strategic", "priya", "steady", 330],
  ["Rushwick Finance", "fintech", "US", "scale", "priya", "steady", 207],
  ["Nettlebed Pay", "wallet", "US", "scale", "priya", "new", 215],
  // Tomás Ibarra (Latin America)
  ["Andesol Wallet", "wallet", "LATAM", "strategic", "tomas", "steady", 36],
  ["Cenote Money", "neobank", "LATAM", "core", "tomas", "growing", 66],
  ["Pampas Pay", "fintech", "LATAM", "scale", "tomas", "steady", 15],
  ["Sablewood Market", "marketplace", "LATAM", "scale", "tomas", "cold", 175],
  ["Yarrow Finance", "fintech", "LATAM", "scale", "tomas", "soft", 104],
  ["Bayleaf Market", "marketplace", "LATAM", "core", "tomas", "steady", 230],
  ["Driftwood Wallet", "wallet", "LATAM", "scale", "tomas", "drop", 61],
  ["Kelpford Pay", "fintech", "US", "scale", "tomas", "steady", 290],
  ["Foxglove Money", "neobank", "LATAM", "core", "tomas", "risk", 9],
  ["Moorhen Market", "marketplace", "LATAM", "scale", "tomas", "steady", 345],
  ["Quillon Pay", "fintech", "LATAM", "scale", "tomas", "new", 255],
  ["Velloria Neo", "neobank", "LATAM", "strategic", "tomas", "growing", 140],
  ["Zephyrine Pay", "fintech", "LATAM", "core", "tomas", "churned", -40],
  // Grace Tan (Asia Pacific)
  ["Mangrove Wallet", "wallet", "APAC", "strategic", "grace", "growing", 92],
  ["Rainmere Pay", "fintech", "APAC", "core", "grace", "steady", 199],
  ["Lotus Quay Bank", "neobank", "APAC", "strategic", "grace", "steady", 112],
  ["Rookery Wallet", "wallet", "APAC", "scale", "grace", "steady", 4],
  ["Pallas Wallet", "wallet", "APAC", "scale", "grace", "growing", 125],
  ["Thistledown Money", "fintech", "APAC", "scale", "grace", "soft", 57],
  ["Wrenfield Wallet", "wallet", "APAC", "scale", "grace", "cold", 190],
  ["Glimmerstone Finance", "fintech", "APAC", "core", "grace", "risk", 31],
  ["Hartwell Neo", "neobank", "APAC", "core", "grace", "steady", 260],
  ["Cobaltine Bank", "neobank", "APAC", "scale", "grace", "steady", 179],
  ["Duskfall Wallet", "wallet", "APAC", "scale", "grace", "new", 320],
  ["Ivywater Market", "marketplace", "APAC", "scale", "grace", "soft", 101],
  ["Underhill Pay", "fintech", "APAC", "scale", "grace", "growing", 220],
];

const ACV_RANGE: Record<Tier, [number, number]> = {
  strategic: [250_000, 1_200_000],
  core: [60_000, 250_000],
  scale: [12_000, 60_000],
};
/** Base daily card spend (USD) at AS_OF. */
const SPEND_RANGE: Record<Tier, [number, number]> = {
  strategic: [320_000, 900_000],
  core: [70_000, 260_000],
  scale: [17_000, 60_000],
};

const NEIGHBOUR: Record<Region, Region | null> = {
  EU: "UK",
  UK: "EU",
  US: "LATAM",
  LATAM: "US",
  APAC: null,
};

const ASSETS: Record<Region, [FundingAsset, FundingAsset]> = {
  EU: ["EURC", "USDC"],
  UK: ["USDC", "EURC"],
  US: ["USDC", "USDT"],
  LATAM: ["USDT", "USDC"],
  APAC: ["USDT", "USDC"],
};

const ESCALATION_POOL: [Severity, Team, string][] = [
  ["low", "Engineering", "Sandbox credentials expired for the partner QA team."],
  ["med", "Engineering", "Webhook deliveries delayed by several minutes during a traffic peak."],
  ["low", "Finance", "Monthly invoice did not reflect the agreed volume tier."],
  ["med", "Compliance", "KYC document review backlog delaying new card issuance."],
  ["low", "Product", "Request for merchant-category spend controls in the dashboard."],
  ["med", "Engineering", "Intermittent 3DS challenge failures for one card range."],
  ["low", "Finance", "Funding top-up credited a day late after a bank holiday."],
  ["med", "Product", "Bulk virtual card issuance endpoint timing out for large batches."],
  ["low", "Compliance", "Clarification requested on cardholder terms for a new market."],
  ["med", "Finance", "Settlement file reconciliation mismatch on a single day's batch."],
];

const RISK_ESCALATIONS: [Team, string][] = [
  [
    "Engineering",
    "Authorisation latency spikes at peak hours causing customer complaints. Partner wants a fix plan before discussing the renewal.",
  ],
  [
    "Compliance",
    "Card issuance halted in one market pending a compliance review of onboarding controls.",
  ],
  [
    "Finance",
    "Disputed fees on the last three invoices; partner withholding payment until resolved.",
  ],
];

const TOPICS: Record<PartnerType, string[]> = {
  neobank: [
    "Monthly ops review: approval rates healthy, chargebacks well under scheme thresholds.",
    "Their product team asked about premium card designs and metal card lead times.",
    "Discussed debit-to-card migration progress; most active customers have moved over.",
    "Reviewed fraud rules together; agreed to tighten velocity limits on new accounts only.",
    "Check-in on mobile wallet provisioning; success rate improved after the latest SDK update.",
    "Finance sync: settlement files balanced for the quarter, no open reconciliation items.",
    "They asked for benchmark data on spend per active card versus similar neobanks.",
  ],
  fintech: [
    "Weekly check-in: card activations steady, they want better reporting on decline reasons.",
    "Shared the new reporting export; they asked whether settlement files can arrive twice daily.",
    "Call with their payments lead about expanding spend controls for business customers.",
    "Reviewed the onboarding funnel; KYC pass rate good, activation could improve with a promo.",
    "Discussed their roadmap: employee expense cards and a rewards programme next year.",
    "Ops sync: physical card delivery times within target, no open issues.",
    "Their finance team asked for a breakdown of programme fees by card type.",
  ],
  wallet: [
    "Growth call: virtual card activations up month on month, driven by in-app referrals.",
    "Reviewed funding flows: top-ups mostly in one asset, weekend rebalancing works smoothly.",
    "They asked about travel features: FX markup transparency and multi-currency display.",
    "Discussed card limits for verified users and how to reduce early-life declines.",
    "Check-in: card usage peaks around paydays, no operational issues reported.",
    "Shared best practices on push provisioning to mobile wallets.",
  ],
  marketplace: [
    "Seller card spend steady; they asked about faster payouts to seller cards.",
    "Discussed reducing payout failures caused by stale seller bank details.",
    "Monthly review: seller onboarding volumes up, dispute rates flat.",
    "Their product lead asked for seller-level spend limits in the dashboard.",
    "Reviewed seasonal peaks and pre-provisioned card capacity for the holiday period.",
    "Check-in on settlement timing for sellers in their second market.",
  ],
};

const PROFILE_TOPIC: Partial<Record<Profile, string[]>> = {
  soft: [
    "Check-in: spend softer than plan this quarter as they cut paid acquisition. Renewal tone still positive.",
    "They are reviewing all vendor costs this quarter and asked for a usage-based pricing option.",
  ],
  risk: [
    "Tense call about the open escalation. They want a credible fix date before talking about the renewal.",
    "Their COO raised service quality on the call and mentioned they are speaking to other issuers.",
  ],
  drop: [
    "They moved a large customer cohort to a pilot with another issuer. Volumes down sharply; asked for a call with their CEO.",
  ],
  growing: [
    "Expansion conversation: they want to launch in a second market next year and asked about physical cards.",
    "Volumes well ahead of plan. Discussed moving to a higher plan tier at renewal.",
  ],
  new: [
    "Onboarding check-in: first cohorts live, provisioning to mobile wallets working well.",
    "Launch retrospective: activation good, they want a welcome-bonus playbook for the next cohort.",
  ],
};

const QBR_FOCUS = [
  "Agreed priorities for next quarter: decline-reason reporting and faster settlement.",
  "Reviewed the product roadmap; they are most interested in spend controls and card art options.",
  "Discussed expansion into a second market and the compliance timeline.",
  "Focus on reducing early-life declines and improving activation of new cards.",
  "Walked through programme economics; they asked about volume-based pricing tiers.",
  "Shared benchmarks against similar programmes; they want to grow physical card share.",
];

function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z]+/g, "");
}

function minusYears(isoDate: string, years: number): string {
  return `${Number(isoDate.slice(0, 4)) - years}${isoDate.slice(4)}`;
}

function roundTo(x: number, step: number): number {
  return Math.round(x / step) * step;
}

const ago = (days: number): string => addDays(AS_OF, -days);

const times =
  (...curves: Curve[]): Curve =>
  (date) =>
    curves.reduce((acc, c) => acc * c(date), 1);

function curvesFor(
  profile: Profile,
  rng: Rng,
  activeUntil: string | undefined,
): { spend: Curve; cards: Curve } {
  switch (profile) {
    case "growing": {
      const g = rng.range(0.03, 0.055);
      return { spend: growth(g), cards: growth(g * 0.85) };
    }
    case "new": {
      const g = rng.range(0.07, 0.1);
      return { spend: growth(g), cards: growth(g * 0.9) };
    }
    case "soft":
      return {
        spend: times(
          growth(0.008),
          piecewise([
            [ago(60), 1],
            [AS_OF, rng.range(0.7, 0.76)],
          ]),
        ),
        cards: times(
          growth(0.005),
          piecewise([
            [ago(60), 1],
            [AS_OF, rng.range(0.88, 0.92)],
          ]),
        ),
      };
    case "risk":
      return {
        spend: times(
          growth(0.005),
          piecewise([
            [ago(60), 1],
            [AS_OF, rng.range(0.6, 0.66)],
          ]),
        ),
        cards: piecewise([
          [ago(60), 1],
          [AS_OF, rng.range(0.78, 0.82)],
        ]),
      };
    case "drop":
      return {
        spend: times(
          growth(0.01),
          piecewise([
            [ago(40), 1],
            [ago(25), 0.75],
            [AS_OF, 0.4],
          ]),
        ),
        cards: piecewise([
          [ago(40), 1],
          [AS_OF, 0.72],
        ]),
      };
    case "churned": {
      const end = activeUntil ?? AS_OF;
      const ramp = piecewise([
        [addDays(end, -75), 1],
        [end, 0.45],
      ]);
      return { spend: times(growth(0.008), ramp), cards: ramp };
    }
    default: {
      const g = rng.range(0.004, 0.022);
      return { spend: growth(g), cards: growth(g * 0.8) };
    }
  }
}

function escalationsFor(
  profile: Profile,
  contractStart: string,
  activeUntil: string | undefined,
  rng: Rng,
): EscalationSpec[] {
  const first = contractStart > "2025-12-15" ? addDays(contractStart, 14) : "2025-12-15";
  const last = activeUntil ?? ago(20);
  const span = Math.max(0, Math.round((Date.parse(last) - Date.parse(first)) / 86_400_000));
  const out: EscalationSpec[] = [];
  const count = span < 30 ? rng.int(0, 1) : rng.int(0, 3);
  const used = new Set<number>();
  for (let i = 0; i < count; i++) {
    const idx = rng.int(0, ESCALATION_POOL.length - 1);
    const entry = ESCALATION_POOL[idx];
    if (entry === undefined || used.has(idx)) continue;
    used.add(idx);
    const [severity, team, summary] = entry;
    out.push({
      openedOn: addDays(first, rng.int(0, span)),
      resolveDays: rng.int(1, 12),
      severity,
      team,
      summary,
    });
  }
  if (profile === "risk") {
    const [team, summary] = rng.pick(RISK_ESCALATIONS);
    out.push({ openedOn: ago(rng.int(9, 24)), resolveDays: null, severity: "high", team, summary });
  }
  if (profile === "soft" && rng.chance(0.5)) {
    out.push({
      openedOn: ago(rng.int(6, 20)),
      resolveDays: null,
      severity: "med",
      team: "Product",
      summary: "Partner asked for revised pricing and lower per-card fees ahead of the renewal.",
    });
  }
  return out.sort((a, b) => a.openedOn.localeCompare(b.openedOn));
}

function pickSome<T>(items: readonly T[], count: number, rng: Rng): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < count && pool.length > 0) {
    out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0] as T);
  }
  return out;
}

/** Specs for the generated partners, in GENERATED_ROWS order. */
export function generatedSpecs(rng: Rng): PartnerSpec[] {
  return GENERATED_ROWS.map(([name, type, region, tier, owner, profile, renewIn]) => {
    const renewalDate = addDays(AS_OF, renewIn);
    const term = profile === "new" ? 1 : renewIn > 250 ? 3 : rng.int(2, 3);
    const contractStart = addDays(minusYears(renewalDate, term), 1);
    const activeUntil = profile === "churned" ? addDays(renewalDate, -rng.int(5, 15)) : undefined;

    const u = rng.next();
    const [acvLo, acvHi] = ACV_RANGE[tier];
    // Skewed towards the lower end of each tier, like real books.
    const acv = roundTo(acvLo + (acvHi - acvLo) * u ** 1.6, 1000);
    const [spLo, spHi] = SPEND_RANGE[tier];
    const spendLevel = roundTo(
      spLo + (spHi - spLo) * Math.min(1, u ** 1.4 + rng.range(-0.08, 0.08)),
      500,
    );

    const neighbour = NEIGHBOUR[region];
    const markets: Region[] =
      neighbour !== null && rng.chance(tier === "strategic" ? 0.7 : 0.3)
        ? [region, neighbour]
        : [region];
    const plan: Plan =
      tier === "strategic"
        ? "enterprise"
        : tier === "core"
          ? rng.chance(0.75)
            ? "growth"
            : "enterprise"
          : rng.chance(0.6)
            ? "starter"
            : "growth";
    const physicalCardsEnabled = rng.chance(
      type === "neobank" ? 0.75 : type === "fintech" ? 0.55 : 0.25,
    );
    const [primaryAsset, secondaryAsset] = ASSETS[region];
    const curves = curvesFor(profile, rng, activeUntil);
    const declineBase =
      profile === "risk"
        ? rng.range(0.028, 0.031)
        : profile === "soft"
          ? rng.range(0.024, 0.029)
          : rng.range(0.012, 0.024);

    const topics = pickSome(TOPICS[type], rng.int(3, 5), rng);
    const profileTopics = PROFILE_TOPIC[profile];
    if (profileTopics !== undefined) topics.push(rng.pick(profileTopics));

    const spec: PartnerSpec = {
      key: slug(name),
      profile,
      name,
      type,
      region,
      markets,
      plan,
      tier,
      contractStart,
      renewalDate,
      annualContractValue: acv,
      owner,
      status: profile === "churned" ? "churned" : "live",
      physicalCardsEnabled,
      spendLevel,
      spendCurve: curves.spend,
      cardCurve: curves.cards,
      spendPerCard: roundTo(rng.range(12, 36), 1),
      avgTicket: roundTo(rng.range(24, 70), 1),
      declineBase,
      primaryAsset,
      secondaryAsset,
      secondaryShare: rng.range(0.08, 0.4),
      physicalShare: rng.range(0.22, 0.45),
      takeRate: rng.range(0.005, 0.008),
      qbrPhase: rng.int(0, 2) as 0 | 1 | 2,
      qbrFocus: rng.pick(QBR_FOCUS),
      topics,
      escalations: escalationsFor(profile, contractStart, activeUntil, rng),
      storyNotes: [],
    };
    if (activeUntil !== undefined) {
      spec.activeUntil = activeUntil;
      spec.notesBefore = addDays(activeUntil, 6);
      spec.storyNotes.push({
        on: addDays(activeUntil, 5),
        type: "email",
        body: "Offboarding complete. All cards closed and remaining balances returned. Logged the reasons for churn for the product team.",
      });
    }
    if (profile === "cold") spec.notesBefore = ago(rng.int(52, 70));
    return spec;
  });
}
