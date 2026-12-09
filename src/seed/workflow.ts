import { computeHealthScore } from "@/lib/analytics/health";
import type { HealthBand } from "@/lib/analytics/types";
import { AS_OF, addDays, daysBetween } from "@/lib/as-of";
import { playbookKey, RENEWAL_PLAYBOOK } from "@/lib/domain/playbook";
import { formatDate } from "@/lib/format";
import type {
  Connector,
  Contact,
  ContactRole,
  DailyMetric,
  Escalation,
  ForecastCategory,
  ImportJob,
  Note,
  Partner,
  Region,
  Renewal,
  RenewalStage,
  Sentiment,
  Task,
  TaskPriority,
} from "@/lib/types";
import type { PartnerSpec } from "./partners";
import type { Rng } from "./prng";
import type { MemberKey, Team } from "./team";

/** One partner with everything generated so far. */
export interface PartnerContext {
  spec: PartnerSpec;
  partner: Partner;
  /** Daily metrics from METRICS_START to AS_OF. */
  metrics: DailyMetric[];
  escalations: Escalation[];
  notes: Note[];
}

const ago = (days: number): string => addDays(AS_OF, -days);
/** Earlier / later of two ISO dates (string comparison; Math.min would coerce to NaN). */
const earlier = (a: string, b: string): string => (a <= b ? a : b);
const later = (a: string, b: string): string => (a >= b ? a : b);

/** Timestamp on `date` between the given UTC hours. */
function stamp(rng: Rng, date: string, fromHour = 8, toHour = 17): string {
  const h = String(rng.int(fromHour, toHour)).padStart(2, "0");
  const m = String(rng.int(0, 59)).padStart(2, "0");
  return `${date}T${h}:${m}:00.000Z`;
}

function ascii(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "");
}

function domainOf(partnerName: string): string {
  return `${ascii(partnerName)
    .toLowerCase()
    .replace(/[^a-z]+/g, "")}.example`;
}

export function healthBandOf(ctx: PartnerContext): HealthBand {
  return computeHealthScore({
    partner: ctx.partner,
    metrics: ctx.metrics,
    escalations: ctx.escalations,
    asOf: AS_OF,
  }).band;
}

// ---------------------------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------------------------

const FIRST: Record<Region, string[]> = {
  EU: [
    "Lena",
    "Matteo",
    "Sophie",
    "Jonas",
    "Clara",
    "Luca",
    "Elena",
    "Pieter",
    "Ines",
    "Marek",
    "Amélie",
    "Tobias",
  ],
  UK: [
    "Oliver",
    "Hannah",
    "James",
    "Amelia",
    "Rhys",
    "Charlotte",
    "Tom",
    "Anjali",
    "George",
    "Fiona",
    "Callum",
    "Imogen",
  ],
  US: [
    "Ethan",
    "Maria",
    "Jordan",
    "Ashley",
    "Marcus",
    "Rachel",
    "Kevin",
    "Danielle",
    "Brian",
    "Natalie",
    "Andre",
    "Lauren",
  ],
  LATAM: [
    "Camila",
    "Mateo",
    "Valentina",
    "Diego",
    "Lucía",
    "Santiago",
    "Isabela",
    "Rafael",
    "Mariana",
    "Joaquín",
    "Gabriela",
    "Felipe",
  ],
  APAC: [
    "Wei",
    "Aiko",
    "Arjun",
    "Mei",
    "Hana",
    "Ravi",
    "Siti",
    "Kenji",
    "Jun",
    "Ananya",
    "Min-jun",
    "Nurul",
  ],
};

const LAST: Record<Region, string[]> = {
  EU: [
    "Vogel",
    "Rossi",
    "Dubois",
    "Jansen",
    "Novak",
    "Moreau",
    "Keller",
    "Costa",
    "Lindgren",
    "Weber",
    "Ferraro",
    "Kowalski",
  ],
  UK: [
    "Hughes",
    "Patel",
    "Walsh",
    "Clarke",
    "Bennett",
    "Shah",
    "Murray",
    "Doyle",
    "Fletcher",
    "Grant",
    "Ahmed",
    "Price",
  ],
  US: [
    "Carter",
    "Nguyen",
    "Brooks",
    "Ramirez",
    "Coleman",
    "Foster",
    "Kim",
    "Hayes",
    "Bryant",
    "Diaz",
    "Sullivan",
    "Reed",
  ],
  LATAM: [
    "González",
    "Silva",
    "Rojas",
    "Pereira",
    "Herrera",
    "Castro",
    "Morales",
    "Souza",
    "Vargas",
    "Mendoza",
    "Ortiz",
    "Ribeiro",
  ],
  APAC: [
    "Chen",
    "Tanaka",
    "Sharma",
    "Lim",
    "Sato",
    "Iyer",
    "Rahman",
    "Wong",
    "Park",
    "Nair",
    "Ong",
    "Hashimoto",
  ],
};

const TITLES: Record<ContactRole, string[]> = {
  champion: ["Head of Payments", "Head of Card Programmes", "Director of Partnerships"],
  decision_maker: ["Chief Operating Officer", "VP Product", "Chief Financial Officer"],
  exec_sponsor: ["Chief Executive Officer", "Co-founder & CEO", "Managing Director"],
  technical: ["Engineering Lead", "Head of Platform Engineering", "Payments Engineering Manager"],
  finance: ["Finance Director", "Treasury Lead", "Head of Treasury"],
  operations: ["Head of Operations", "Card Operations Manager", "Customer Operations Lead"],
};

interface ContactPlan {
  role: ContactRole;
  title?: string;
  sentiment?: Sentiment;
  primary?: boolean;
  /** Force lastContactedAt to this many days ago (null = never) and keep notes off this contact. */
  lastContactDays?: number | null;
}

/**
 * Hand-designed stakeholder maps, including deliberate coverage gaps:
 * negative champion (Harbourline), cold champion (Tidewater), single-threaded (Coralis),
 * strategic accounts without an exec sponsor (Meridian, Oakhaven, Andesol).
 */
const CONTACT_PLANS: Record<string, ContactPlan[]> = {
  harbourline: [
    { role: "champion", title: "Head of Payments", sentiment: "negative", primary: true },
    {
      role: "decision_maker",
      title: "Chief Financial Officer",
      sentiment: "neutral",
      lastContactDays: 70,
    },
    { role: "technical", title: "Engineering Lead", sentiment: "neutral" },
    { role: "operations", title: "Card Operations Manager", sentiment: "positive" },
  ],
  tidewater: [
    { role: "finance", title: "Treasury Lead", sentiment: "positive", primary: true },
    {
      role: "champion",
      title: "Head of Card Programmes",
      sentiment: "positive",
      lastContactDays: 74,
    },
    { role: "operations", title: "Head of Operations", sentiment: "neutral" },
  ],
  coralis: [
    { role: "champion", title: "Head of Payments", sentiment: "neutral", primary: true },
    { role: "finance", title: "Finance Director", sentiment: "neutral", lastContactDays: null },
  ],
  saltmarsh: [
    { role: "champion", title: "Head of Payments", sentiment: "neutral", primary: true },
    { role: "decision_maker", title: "Chief Financial Officer", sentiment: "neutral" },
    {
      role: "exec_sponsor",
      title: "Chief Executive Officer",
      sentiment: "neutral",
      lastContactDays: 96,
    },
    { role: "finance", title: "Finance Director", sentiment: "positive" },
  ],
  verdeo: [
    { role: "champion", title: "Head of Card Programmes", sentiment: "positive", primary: true },
    { role: "exec_sponsor", title: "Co-founder & CEO", sentiment: "positive" },
    { role: "technical", title: "Head of Platform Engineering", sentiment: "positive" },
    { role: "finance", title: "Treasury Lead", sentiment: "neutral" },
  ],
  meridian: [
    { role: "champion", title: "Director of Partnerships", sentiment: "positive", primary: true },
    { role: "decision_maker", title: "Chief Operating Officer", sentiment: "positive" },
    { role: "technical", title: "Payments Engineering Manager", sentiment: "neutral" },
    { role: "finance", title: "Finance Director", sentiment: "neutral" },
    { role: "operations", title: "Head of Operations", sentiment: "positive" },
  ],
  oakhavenbank: [
    { role: "champion", title: "Head of Card Programmes", sentiment: "positive", primary: true },
    { role: "decision_maker", title: "VP Product", sentiment: "neutral" },
    { role: "technical", title: "Engineering Lead", sentiment: "positive" },
    { role: "finance", title: "Head of Treasury", sentiment: "neutral" },
  ],
  andesolwallet: [
    { role: "champion", title: "Head of Payments", sentiment: "positive", primary: true },
    { role: "decision_maker", title: "Chief Operating Officer", sentiment: "neutral" },
    { role: "technical", title: "Head of Platform Engineering", sentiment: "positive" },
    { role: "operations", title: "Customer Operations Lead", sentiment: "positive" },
  ],
  brightpath: [
    { role: "champion", title: "Head of Card Programmes", sentiment: "positive", primary: true },
    { role: "technical", title: "Head of Risk Engineering", sentiment: "neutral" },
    { role: "decision_maker", title: "Chief Operating Officer", sentiment: "neutral" },
    { role: "exec_sponsor", title: "Chief Executive Officer", sentiment: "positive" },
    { role: "finance", title: "Finance Director", sentiment: "positive" },
  ],
};

function genericPlan(spec: PartnerSpec, rng: Rng): ContactPlan[] {
  const count =
    spec.tier === "strategic"
      ? rng.int(4, 6)
      : spec.tier === "core"
        ? rng.int(3, 5)
        : rng.int(2, 4);
  const extras: ContactRole[] = ["technical", "finance", "operations"];
  const wantsSponsor =
    spec.tier === "strategic" || (spec.tier === "core" ? rng.chance(0.5) : rng.chance(0.15));
  const roles: ContactRole[] = ["champion", "decision_maker"];
  if (wantsSponsor) roles.push("exec_sponsor");
  while (roles.length < count && extras.length > 0) {
    roles.push(extras.splice(rng.int(0, extras.length - 1), 1)[0] as ContactRole);
  }
  const risky = spec.profile === "risk" || spec.profile === "drop";
  return roles.map((role, i) => {
    let sentiment: Sentiment = rng.chance(0.6) ? "positive" : "neutral";
    if (risky && role === "decision_maker") sentiment = rng.chance(0.5) ? "negative" : "neutral";
    if (risky && role === "champion") sentiment = "neutral";
    return { role, sentiment, primary: i === 0 };
  });
}

export function buildContacts(ctx: PartnerContext, rng: Rng): Contact[] {
  const { spec, partner } = ctx;
  const plan = CONTACT_PLANS[spec.key] ?? genericPlan(spec, rng);
  const firsts = [...FIRST[partner.region]];
  const lasts = [...LAST[partner.region]];
  return plan.map((c): Contact => {
    const first = firsts.splice(rng.int(0, firsts.length - 1), 1)[0] ?? "Alex";
    const last = lasts.splice(rng.int(0, lasts.length - 1), 1)[0] ?? "Morgan";
    const local = ascii(`${first}.${last}`)
      .toLowerCase()
      .replace(/[^a-z.]+/g, "");
    const forced = c.lastContactDays;
    return {
      id: rng.uuid(),
      partnerId: partner.id,
      name: `${first} ${last}`,
      title: c.title ?? rng.pick(TITLES[c.role]),
      email: `${local}@${domainOf(partner.name)}`,
      role: c.role,
      sentiment: c.sentiment ?? "neutral",
      isPrimary: c.primary === true,
      lastContactedAt:
        forced === undefined ? null : forced === null ? null : stamp(rng, ago(forced), 9, 16),
    };
  });
}

/** Contacts whose lastContactedAt is fixed by design (kept off seeded notes). */
function pinnedContactIds(spec: PartnerSpec, contacts: Contact[]): Set<string> {
  const plan = CONTACT_PLANS[spec.key];
  const out = new Set<string>();
  if (plan === undefined) return out;
  plan.forEach((c, i) => {
    const contact = contacts[i];
    if (c.lastContactDays !== undefined && contact !== undefined) out.add(contact.id);
  });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Activity log enrichment
// ---------------------------------------------------------------------------------------------

const MEETING_SUBJECTS = ["Monthly sync", "Roadmap review", "Ops review", "Programme planning"];

function quarterLabel(iso: string): string {
  const month = Number(iso.slice(5, 7));
  return `Q${Math.ceil(month / 3)} ${iso.slice(0, 4)}`;
}

function emailSubject(body: string): string {
  const b = body.toLowerCase();
  if (b.includes("offboarding")) return "Offboarding complete";
  if (b.includes("renewal") || b.includes("proposal")) return "Renewal options";
  if (b.includes("pricing") || b.includes("plan")) return "Pricing and plan options";
  if (b.includes("decline") || b.includes("complaint")) return "Declined transactions: next steps";
  return "Follow-up from our call";
}

const INTERNAL_NOTES = [
  "Account plan refreshed: priorities are activation, decline reasons and a second-market conversation.",
  "Internal: shared account context with Support so escalations get routed to the right team.",
  "Internal: reviewed programme economics with Finance ahead of the renewal conversation.",
];

/**
 * Seeded authorship (owner), subjects, contacts on notes and, for generated partners, some
 * meetings and an internal note. Story partners keep their v1 notes' types and dates.
 * Also derives each contact's lastContactedAt from the notes logged with them.
 */
export function enrichActivity(
  ctx: PartnerContext,
  contacts: Contact[],
  ownerId: string,
  rng: Rng,
): { notes: Note[]; contacts: Contact[] } {
  const generated = ctx.spec.profile !== undefined;
  const pinned = pinnedContactIds(ctx.spec, contacts);
  const free = contacts.filter((c) => !pinned.has(c.id));
  const primary = free.find((c) => c.isPrimary) ?? free[0];

  const notes = ctx.notes.map((n): Note => {
    let type = n.type;
    if (generated && type === "call" && rng.chance(0.3)) type = "meeting";
    const reachable = type === "call" || type === "meeting" || type === "QBR" || type === "email";
    let contactId: string | null = null;
    if (reachable && primary !== undefined && rng.chance(0.85)) {
      contactId = rng.chance(0.55) ? primary.id : rng.pick(free).id;
    }
    const subject =
      type === "email"
        ? emailSubject(n.body)
        : type === "QBR"
          ? `${quarterLabel(n.createdAt)} business review`
          : type === "meeting"
            ? rng.pick(MEETING_SUBJECTS)
            : null;
    return { ...n, type, subject, contactId, authorId: ownerId };
  });

  // An internal note for generated accounts, kept before the notes cap so "cold" accounts stay cold.
  if (generated && rng.chance(0.6)) {
    const cap = ctx.spec.notesBefore ?? addDays(AS_OF, 1);
    const on = addDays(cap, -rng.int(3, 30));
    if (on >= ctx.partner.contractStart && on <= AS_OF) {
      notes.push({
        id: rng.uuid(),
        partnerId: ctx.partner.id,
        createdAt: stamp(rng, on),
        type: "internal",
        subject: null,
        body: rng.pick(INTERNAL_NOTES),
        authorId: ownerId,
        contactId: null,
      });
    }
  }

  const lastBy = new Map<string, string>();
  for (const n of notes) {
    if (n.contactId === null) continue;
    const prev = lastBy.get(n.contactId);
    if (prev === undefined || n.createdAt > prev) lastBy.set(n.contactId, n.createdAt);
  }
  const updated = contacts.map((c): Contact => {
    if (pinned.has(c.id)) return c;
    const last = lastBy.get(c.id);
    if (last !== undefined) return { ...c, lastContactedAt: last };
    // Never logged in Pulse: either never reached or reached a while ago (pre-dating the log).
    return {
      ...c,
      lastContactedAt: rng.chance(0.35) ? null : stamp(rng, ago(rng.int(25, 120)), 9, 16),
    };
  });

  notes.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return { notes, contacts: updated };
}

// ---------------------------------------------------------------------------------------------
// Renewals
// ---------------------------------------------------------------------------------------------

const NEXT_STEP: Record<RenewalStage, string[]> = {
  not_started: [
    "Kick off the renewal at T-120 with the champion.",
    "Confirm decision makers and procurement timeline.",
  ],
  discovery: [
    "Run the pre-renewal QBR and confirm priorities for the next term.",
    "Map the buying committee and confirm budget timing.",
  ],
  proposal: [
    "Walk the champion through the proposal and agree a decision date.",
    "Proposal sent; follow up with finance on pricing questions.",
  ],
  negotiation: [
    "Agree final pricing and term; send the order form.",
    "Resolve the open redlines with their legal team.",
  ],
  verbal: [
    "Verbal yes received; chase the signed order form.",
    "Collect signatures from their CFO.",
  ],
  closed_won: ["Renewed. Plan the kickoff for the new term."],
  closed_lost: ["Churned. Offboarding complete."],
};

interface RenewalOverride {
  stage: RenewalStage;
  forecast: ForecastCategory;
  proposedAcv: number | null;
  nextStep: string;
}

const RENEWAL_OVERRIDES: Record<string, RenewalOverride> = {
  saltmarsh: {
    stage: "negotiation",
    forecast: "at_risk",
    proposedAcv: 78_000,
    nextStep:
      "Decision promised by mid-December. They want tiered per-card pricing to match a competing quote.",
  },
  harbourline: {
    stage: "proposal",
    forecast: "at_risk",
    proposedAcv: 90_000,
    nextStep:
      "Get a call with the new CFO. Fix the authorisation timeouts before pushing the 2-year option.",
  },
  verdeo: {
    stage: "proposal",
    forecast: "commit",
    proposedAcv: 216_000,
    nextStep:
      "Early renewal: Enterprise upgrade with physical cards and a second market, under review by their CEO.",
  },
};

function stageFor(days: number, band: HealthBand, rng: Rng): RenewalStage {
  if (days <= 30) return band === "green" && rng.chance(0.5) ? "verbal" : "negotiation";
  if (days <= 60) return rng.chance(0.8) ? "proposal" : "discovery";
  if (days <= 90) return rng.chance(0.7) ? "discovery" : "proposal";
  if (days <= 120) return rng.chance(0.5) ? "discovery" : "not_started";
  return "not_started";
}

const HAS_PROPOSAL: RenewalStage[] = ["proposal", "negotiation", "verbal", "closed_won"];

export function buildRenewal(ctx: PartnerContext, band: HealthBand, rng: Rng): Renewal {
  const { spec, partner } = ctx;
  const id = rng.uuid();
  const base = {
    id,
    partnerId: partner.id,
    renewalDate: partner.renewalDate,
    currentAcv: partner.annualContractValue,
  };
  if (partner.status === "churned") {
    const end = spec.activeUntil ?? partner.renewalDate;
    return {
      ...base,
      proposedAcv: null,
      stage: "closed_lost",
      forecast: "omitted",
      nextStep: "Churned. Offboarding complete.",
      updatedAt: stamp(rng, addDays(end, 5)),
    };
  }
  const days = daysBetween(AS_OF, partner.renewalDate);
  const override = RENEWAL_OVERRIDES[spec.key];
  const updatedAt = stamp(rng, ago(rng.int(0, days > 120 ? 45 : 14)));
  if (override !== undefined) return { ...base, ...override, updatedAt };

  const stage = stageFor(days, band, rng);
  let forecast: ForecastCategory;
  if (partner.status === "paused" || band === "red") forecast = "at_risk";
  else if (band === "amber") forecast = "best_case";
  else forecast = stage === "not_started" && rng.chance(0.25) ? "best_case" : "commit";

  const uplift = band === "green" ? rng.range(0.03, 0.15) : rng.range(-0.05, 0.03);
  const proposedAcv = HAS_PROPOSAL.includes(stage)
    ? Math.round((partner.annualContractValue * (1 + uplift)) / 500) * 500
    : null;
  return { ...base, proposedAcv, stage, forecast, nextStep: rng.pick(NEXT_STEP[stage]), updatedAt };
}

// ---------------------------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------------------------

/** Playbook milestones left out on purpose so the playbook generator has work to do. */
const MISSING_STEPS = new Set(["harbourline:T-60", "coralis:T-30"]);

type Due = "overdue" | "today" | "upcoming" | "done" | "snoozed";

interface TaskSeed {
  partner: Partner | null;
  title: string;
  description?: string;
  priority: TaskPriority;
  due: Due;
  /** Explicit due offset from AS_OF (negative = past). */
  offset?: number;
  remind?: boolean;
}

function taskFrom(seed: TaskSeed, ownerId: string, rng: Rng): Task {
  const offset =
    seed.offset ??
    (seed.due === "overdue"
      ? -rng.int(1, 9)
      : seed.due === "today"
        ? 0
        : seed.due === "done"
          ? -rng.int(2, 25)
          : rng.int(1, 20));
  const dueDate = addDays(AS_OF, offset);
  const createdOn = addDays(dueDate, -rng.int(3, 14));
  const createdAt = stamp(rng, earlier(createdOn, AS_OF), 7, 10);
  let completedAt: string | null = null;
  if (seed.due === "done") {
    const doneOn = addDays(dueDate, -rng.int(0, 2));
    completedAt = stamp(rng, doneOn > createdOn ? doneOn : dueDate, 11, 17);
  }
  return {
    id: rng.uuid(),
    partnerId: seed.partner?.id ?? null,
    ownerId,
    title: seed.title,
    description: seed.description ?? null,
    dueDate,
    remindAt: seed.remind === true ? `${dueDate}T08:30:00.000Z` : null,
    priority: seed.priority,
    status: seed.due === "done" ? "done" : "open",
    source: "manual",
    playbookKey: null,
    snoozedUntil: seed.due === "snoozed" ? addDays(AS_OF, rng.int(2, 5)) : null,
    createdAt,
    completedAt,
  };
}

function playbookTasks(ctx: PartnerContext, ownerId: string, rng: Rng): Task[] {
  const { partner, spec } = ctx;
  if (partner.status === "churned") return [];
  const out: Task[] = [];
  for (const step of RENEWAL_PLAYBOOK) {
    const dueDate = addDays(partner.renewalDate, -step.daysBefore);
    const age = daysBetween(dueDate, AS_OF);
    if (age < 0 || MISSING_STEPS.has(`${spec.key}:${step.key}`)) continue;
    // Old milestones were done; recent ones are open or (sometimes) not created yet.
    const done = age > 10 || (age > 3 && rng.chance(0.3));
    if (!done && rng.chance(0.4)) continue;
    const createdOn = addDays(dueDate, -7);
    const createdAt = `${earlier(createdOn, AS_OF)}T06:00:00.000Z`;
    const doneOn = addDays(dueDate, rng.int(-3, 2));
    out.push({
      id: rng.uuid(),
      partnerId: partner.id,
      ownerId,
      // Same shape as duePlaybookTasks() so seeded and generated milestones look alike.
      title: `${step.title} · ${partner.name}`,
      description: `${step.description} Renewal date: ${formatDate(partner.renewalDate)}.`,
      dueDate,
      remindAt: null,
      priority: step.priority,
      status: done ? "done" : "open",
      source: "playbook",
      playbookKey: playbookKey(partner.renewalDate, step),
      snoozedUntil: null,
      createdAt,
      completedAt: done ? stamp(rng, earlier(later(doneOn, createdOn), AS_OF), 10, 17) : null,
    });
  }
  return out;
}

function byKey(contexts: PartnerContext[], key: string): Partner {
  const ctx = contexts.find((c) => c.spec.key === key);
  if (ctx === undefined) throw new Error(`Unknown partner key ${key}`);
  return ctx.partner;
}

/** Hand-written, story-aware tasks for the default persona and the v1 accounts. */
function storyTasks(contexts: PartnerContext[]): Partial<Record<MemberKey, TaskSeed[]>> {
  const p = (key: string) => byKey(contexts, key);
  return {
    maya: [
      {
        partner: p("saltmarsh"),
        title: "Chase Saltmarsh Finance for a renewal decision",
        description:
          "They promised a decision by mid-December. Confirm whether tiered pricing closes the gap with the competing quote.",
        priority: "high",
        due: "overdue",
        offset: -2,
        remind: true,
      },
      {
        partner: p("harbourline"),
        title: "Book a call with the Harbourline CFO about the renewal",
        description:
          "No reply to the renewal options email since 11 Oct. Try via the Head of Payments.",
        priority: "high",
        due: "overdue",
        offset: -6,
      },
      {
        partner: p("harbourline"),
        title: "Follow up with Engineering on Harbourline authorisation timeouts",
        description:
          "High-severity escalation open since 20 Oct. Need a fix date to share with the partner.",
        priority: "high",
        due: "today",
        remind: true,
      },
      {
        partner: p("tidewater"),
        title: "Send EURC funding proposal to Tidewater treasury",
        priority: "med",
        due: "today",
      },
      { partner: null, title: "Update renewal forecast in CRM", priority: "med", due: "today" },
      {
        partner: p("coralis"),
        title: "Prepare lighter-commitment options for Coralis Market",
        priority: "med",
        due: "overdue",
        offset: -1,
      },
      {
        partner: p("verdeo"),
        title: "Draft Enterprise upgrade proposal for Verdeo Wallet",
        description: "Include physical cards for top-tier users and the second-market rollout.",
        priority: "high",
        due: "upcoming",
        offset: 3,
        remind: true,
      },
      {
        partner: p("selkiemoney"),
        title: "Follow up on 3DS failures with Selkie Money",
        priority: "med",
        due: "upcoming",
        offset: 2,
      },
      {
        partner: p("tidewater"),
        title: "Prep QBR deck for Tidewater Neo",
        priority: "med",
        due: "upcoming",
        offset: 6,
      },
      {
        partner: p("quaystonefinance"),
        title: "Check physical card reissue timeline with Quaystone Finance",
        priority: "low",
        due: "snoozed",
        offset: 1,
      },
      {
        partner: null,
        title: "Prepare Q1 account plan",
        priority: "low",
        due: "snoozed",
        offset: 14,
      },
      {
        partner: p("harbourline"),
        title: "Send renewal options to Harbourline Money",
        priority: "high",
        due: "done",
        offset: -50,
      },
      {
        partner: p("alderglenbank"),
        title: "Intro Alderglen Bank to Product on metal cards",
        priority: "low",
        due: "done",
        offset: -5,
      },
    ],
    daniel: [
      {
        partner: p("kestrel"),
        title: "Get the restart plan from Kestrel Pay",
        description:
          "They hope to restart issuance in Q1; we need the plan before the February renewal.",
        priority: "high",
        due: "overdue",
        offset: -3,
      },
      {
        partner: p("meridian"),
        title: "Send UK volume tier draft to Meridian legal",
        priority: "med",
        due: "upcoming",
        offset: 4,
        remind: true,
      },
    ],
    priya: [
      {
        partner: p("brightpath"),
        title: "Confirm velocity-rule rollback date with Brightpath Bank",
        description: "Decline rate ~8% since 10 Nov. Compliance sign-off needed before rollback.",
        priority: "high",
        due: "today",
        remind: true,
      },
      {
        partner: p("arbor"),
        title: "Review cross-border card limits for Arbor Neobank",
        priority: "med",
        due: "upcoming",
        offset: 8,
      },
    ],
    sofia: [
      {
        partner: null,
        title: "Prepare weekly team forecast",
        priority: "high",
        due: "today",
        remind: true,
      },
      {
        partner: p("saltmarsh"),
        title: "Approve Saltmarsh pricing exception",
        priority: "high",
        due: "overdue",
        offset: -1,
      },
      {
        partner: null,
        title: "Review at-risk renewals with the AMs",
        priority: "med",
        due: "upcoming",
        offset: 2,
      },
      {
        partner: null,
        title: "Q1 territory planning",
        priority: "low",
        due: "upcoming",
        offset: 12,
      },
      {
        partner: null,
        title: "Run monthly pipeline review",
        priority: "med",
        due: "done",
        offset: -4,
      },
    ],
  };
}

/** Profile-driven tasks for the other AMs' generated accounts. */
function profileTasks(contexts: PartnerContext[]): TaskSeed[] {
  const out: TaskSeed[] = [];
  for (const { spec, partner } of contexts) {
    if (spec.profile === undefined || partner.status === "churned") continue;
    const days = daysBetween(AS_OF, partner.renewalDate);
    switch (spec.profile) {
      case "risk":
        out.push({
          partner,
          title: `Escalation review call with ${partner.name}`,
          priority: "high",
          due: "overdue",
        });
        break;
      case "drop":
        out.push({
          partner,
          title: `Call ${partner.name} CEO about the volume drop`,
          priority: "high",
          due: "today",
          remind: true,
        });
        break;
      case "soft":
        out.push({
          partner,
          title: `Check in on the spend trend at ${partner.name}`,
          priority: "med",
          due: "upcoming",
        });
        break;
      case "growing":
        out.push({
          partner,
          title: `Explore expansion with ${partner.name}`,
          priority: "med",
          due: "upcoming",
        });
        break;
      case "cold":
        out.push({
          partner,
          title: `Re-engage ${partner.name}: no contact in weeks`,
          priority: "med",
          due: "snoozed",
        });
        break;
      default:
        if (spec.tier === "strategic") {
          out.push({
            partner,
            title: `Prep QBR deck for ${partner.name}`,
            priority: "med",
            due: "upcoming",
          });
        } else if (days > 150) {
          out.push({
            partner,
            title: `Send monthly usage report to ${partner.name}`,
            priority: "low",
            due: "done",
          });
        }
    }
  }
  return out;
}

export function buildTasks(
  contexts: PartnerContext[],
  team: Team,
  ownerKeyOf: (partnerId: string) => MemberKey,
  rng: Rng,
): Task[] {
  const tasks: Task[] = [];
  const story = storyTasks(contexts);
  for (const [key, seeds] of Object.entries(story) as [MemberKey, TaskSeed[]][]) {
    for (const seed of seeds) tasks.push(taskFrom(seed, team.idOf(key), rng));
  }

  const byOwner = new Map<MemberKey, TaskSeed[]>();
  for (const seed of profileTasks(contexts)) {
    if (seed.partner === null) continue;
    const key = ownerKeyOf(seed.partner.id);
    if (key === "maya") continue; // Maya's book is hand-written above.
    byOwner.set(key, [...(byOwner.get(key) ?? []), seed]);
  }
  for (const [key, seeds] of byOwner) {
    for (const seed of seeds.slice(0, 7)) tasks.push(taskFrom(seed, team.idOf(key), rng));
    tasks.push(
      taskFrom(
        { partner: null, title: "Update renewal forecast in CRM", priority: "med", due: "today" },
        team.idOf(key),
        rng,
      ),
    );
  }

  for (const ctx of contexts) {
    tasks.push(...playbookTasks(ctx, team.idOf(ownerKeyOf(ctx.partner.id)), rng));
  }
  return tasks;
}

// ---------------------------------------------------------------------------------------------
// Data hub: import history and connectors
// ---------------------------------------------------------------------------------------------

export function buildImportJobs(team: Team, rng: Rng): ImportJob[] {
  return [
    {
      id: rng.uuid(),
      kind: "daily_metrics",
      filename: "warehouse-export-2026-09.csv",
      totalRows: 1_740,
      acceptedRows: 1_740,
      rejectedRows: 0,
      status: "completed",
      errors: [],
      createdBy: team.idOf("priya"),
      createdAt: "2026-10-02T09:14:00.000Z",
    },
    {
      id: rng.uuid(),
      kind: "contacts",
      filename: "crm-contacts-q4.csv",
      totalRows: 148,
      acceptedRows: 143,
      rejectedRows: 5,
      status: "partial",
      errors: [
        { row: 12, field: "email", message: "Enter a valid email" },
        { row: 37, field: "partner", message: "Unknown partner 'Harbourline Ltd'" },
        {
          row: 58,
          field: "role",
          message:
            "Role must be one of champion, decision_maker, exec_sponsor, technical, finance, operations",
        },
        { row: 91, field: "name", message: "Name must be at least 2 characters" },
        { row: 140, field: "email", message: "Enter a valid email" },
      ],
      createdBy: team.idOf("maya"),
      createdAt: "2026-11-03T14:41:00.000Z",
    },
    {
      id: rng.uuid(),
      kind: "tasks",
      filename: "renewal-actions-latam.csv",
      totalRows: 18,
      acceptedRows: 18,
      rejectedRows: 0,
      status: "completed",
      errors: [],
      createdBy: team.idOf("tomas"),
      createdAt: "2026-11-18T16:05:00.000Z",
    },
    {
      id: rng.uuid(),
      kind: "daily_metrics",
      filename: "api",
      totalRows: 58,
      acceptedRows: 58,
      rejectedRows: 0,
      status: "completed",
      errors: [],
      createdBy: null,
      createdAt: "2026-11-30T05:02:00.000Z",
    },
  ];
}

export function buildConnectors(rng: Rng): Connector[] {
  return [
    {
      id: rng.uuid(),
      kind: "crm",
      name: "CRM",
      description: "Accounts, owners and opportunities. Two-way sync of renewals and tasks.",
      status: "connected",
      lastSyncAt: "2026-11-30T06:00:00.000Z",
      recordsSynced: 4_812,
      simulated: true,
    },
    {
      id: rng.uuid(),
      kind: "warehouse",
      name: "Data warehouse",
      description: "Daily card spend, active cards, declines and funding per partner.",
      status: "connected",
      lastSyncAt: "2026-11-30T05:30:00.000Z",
      recordsSynced: 21_900,
      simulated: true,
    },
    {
      id: rng.uuid(),
      kind: "support",
      name: "Support desk",
      description: "Partner tickets and escalations with severity and owning team.",
      status: "error",
      lastSyncAt: "2026-11-28T22:14:00.000Z",
      recordsSynced: 1_276,
      simulated: true,
    },
    {
      id: rng.uuid(),
      kind: "billing",
      name: "Billing",
      description: "Invoices, platform fees and monthly revenue per partner.",
      status: "connected",
      lastSyncAt: "2026-11-30T04:00:00.000Z",
      recordsSynced: 780,
      simulated: true,
    },
    {
      id: rng.uuid(),
      kind: "calendar",
      name: "Calendar & email",
      description: "Log meetings and emails with partner contacts to the activity timeline.",
      status: "disconnected",
      lastSyncAt: null,
      recordsSynced: 0,
      simulated: true,
    },
    {
      id: rng.uuid(),
      kind: "api",
      name: "Ingestion API",
      description:
        "Authenticated REST endpoint for pushing daily partner metrics (bearer API key).",
      status: "connected",
      lastSyncAt: "2026-11-30T05:02:00.000Z",
      recordsSynced: 58,
      simulated: false,
    },
  ];
}
