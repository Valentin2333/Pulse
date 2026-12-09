import { daysBetween } from "@/lib/as-of";
import {
  formatCurrencyCompact,
  formatDate,
  formatNumber,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import type { PartnerSummary } from "@/lib/portfolio";
import type { Contact, Escalation, Renewal, RenewalStage, TeamMember } from "@/lib/types";
import type {
  EmailTemplate,
  EmailTemplateKey,
  MergeContext,
  MergeField,
  RenderedEmail,
} from "./types";

const SIGNATURE = "Best regards,\n{{sender_name}}\n{{sender_title}}\n{{sender_email}}";

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    key: "renewal_kickoff",
    name: "Renewal kickoff",
    category: "renewal",
    description: "About four months before renewal: open the conversation and agree a timeline.",
    subject: "{{partner_name}} renewal: planning the next term",
    body: `Hi {{contact_first_name}},

Your agreement with us renews on {{renewal_date}}, so I'd like to start planning the next term early rather than rush it at the end.

Over the last 30 days {{partner_name}} processed {{spend_30d}} in card spend ({{spend_change}} vs the prior 30 days) across {{active_cards}} active cards. I'd like to use the renewal to build on that: what worked this year, what should change, and where you want to grow next.

Could we find 30 minutes in the next two weeks? It would help to know:
- who else should be involved on your side (finance, procurement, legal)
- any changes to volumes, markets or card types you expect next year
- anything about the service you would want handled differently

${SIGNATURE}`,
  },
  {
    key: "qbr_invite",
    name: "QBR invitation",
    category: "qbr",
    description: "Invite the partner to a quarterly business review with a clear agenda.",
    subject: "Quarterly business review for {{partner_name}}",
    body: `Hi {{contact_first_name}},

It's time for our quarterly review, and I'd like to make it useful for your team rather than a status read-out.

Proposed agenda (45 minutes):
1. Programme performance: {{spend_30d}} card spend in the last 30 days ({{spend_change}}), {{active_cards}} active cards, {{decline_rate}} decline rate
2. Issues raised this quarter and what we changed
3. Your priorities for next quarter and how we can support them
4. Roadmap items relevant to your programme

Could you share two or three times that work for you and anyone you'd like to bring? I'll send the deck a day in advance.

${SIGNATURE}`,
  },
  {
    key: "risk_check_in",
    name: "Performance check-in",
    category: "risk",
    description:
      "Spend or approval rates moved the wrong way: check in before it becomes a problem.",
    subject: "Checking in on {{partner_name}}'s card programme",
    body: `Hi {{contact_first_name}},

I review our partners' programme data every week and noticed a change on your side I wanted to raise directly: card spend over the last 30 days was {{spend_30d}}, {{spend_change}} vs the previous 30 days, and the decline rate is {{decline_rate}}.

There may be a simple explanation (seasonality, a planned change, a campaign ending), but if anything on our side is contributing, such as declines, funding or card controls, I want to fix it quickly.

Would you have 20 minutes this week? I'll bring a breakdown of declines by reason code so we can go through it together.

${SIGNATURE}`,
  },
  {
    key: "escalation_update",
    name: "Escalation update",
    category: "escalation",
    description: "Keep the partner informed on an open escalation: status, owner, next update.",
    subject: "Update on your open issue: {{open_escalation}}",
    body: `Hi {{contact_first_name}},

A quick update on the open issue: {{open_escalation}}.

Where we are: our team is actively working on it and I'm personally tracking it through to resolution.
Next step: I'll send you a written update with the root cause and fix timeline within two business days, sooner if we resolve it.

If the impact on your cardholders has changed, or you need a workaround in the meantime, reply here and I'll get the right engineer on a call with you today.

Thank you for your patience while we close this out.

${SIGNATURE}`,
  },
  {
    key: "expansion_intro",
    name: "Expansion opportunity",
    category: "expansion",
    description: "Usage is growing: propose the next step (new market, physical cards, plan).",
    subject: "Next step for {{partner_name}}'s programme: {{expansion_idea}}",
    body: `Hi {{contact_first_name}},

Congratulations on the momentum: card spend reached {{spend_30d}} in the last 30 days, {{spend_change}} vs the previous period.

Based on your volumes, the natural next step we see for your programme is: {{expansion_idea}}. It builds on what you already run with us, so the work is mostly configuration and a short pilot rather than a new integration.

Would you be open to a 30-minute call to walk through timelines, pricing and what a pilot could look like? If this isn't a priority right now, I'd still value hearing what is.

${SIGNATURE}`,
  },
  {
    key: "no_contact_follow_up",
    name: "Reconnect",
    category: "relationship",
    description: "No logged contact for a while: reconnect with a short, useful note.",
    subject: "Catching up on {{partner_name}}'s programme",
    body: `Hi {{contact_first_name}},

It's been a while since we last spoke, and I wanted to check in.

For reference, your programme processed {{spend_30d}} in card spend over the last 30 days across {{active_cards}} active cards.

Is there anything coming up on your side, such as launches, new markets or changes in your team, that I should know about? I'm happy to set up a short call or simply answer questions by email, whichever is easier.

${SIGNATURE}`,
  },
  {
    key: "renewal_proposal",
    name: "Renewal proposal",
    category: "renewal",
    description: "About 60 days out: send the proposal and book a walkthrough.",
    subject: "{{partner_name}} renewal proposal",
    body: `Hi {{contact_first_name}},

Ahead of your renewal on {{renewal_date}} ({{days_to_renewal}} days from now), please find our proposal for the next term attached.

In summary:
- Current annual contract value: {{current_acv}}
- Proposed annual contract value: {{proposed_acv}}
- Term, pricing and service levels are set out in the attachment

The proposal reflects your current volumes ({{spend_30d}} card spend in the last 30 days) and the priorities we discussed. Could we schedule 30 minutes next week to walk through it and agree next steps, including who will sign on your side?

${SIGNATURE}`,
  },
];

export const MERGE_FIELDS: { field: MergeField; label: string; example: string }[] = [
  { field: "contact_first_name", label: "Contact first name", example: "Jordan" },
  { field: "contact_name", label: "Contact full name", example: "Jordan Reyes" },
  { field: "partner_name", label: "Partner name", example: "Acme Pay" },
  { field: "sender_name", label: "Your name", example: "Maya Lindqvist" },
  { field: "sender_title", label: "Your title", example: "Senior Account Manager" },
  { field: "sender_email", label: "Your email", example: "maya@pulse.example" },
  { field: "renewal_date", label: "Renewal date", example: "9 Jan 2027" },
  { field: "days_to_renewal", label: "Days to renewal", example: "40" },
  { field: "current_acv", label: "Current ACV", example: "$360K" },
  { field: "proposed_acv", label: "Proposed ACV", example: "$420K" },
  { field: "spend_30d", label: "Card spend, last 30 days", example: "$1.6M" },
  { field: "spend_change", label: "Spend change vs previous 30 days", example: "−12.4%" },
  { field: "active_cards", label: "Active cards", example: "12,400" },
  { field: "decline_rate", label: "Decline rate (30 days)", example: "4.6%" },
  { field: "health_score", label: "Health score", example: "72" },
  { field: "open_escalation", label: "Latest open escalation", example: "3DS failures on EU BIN" },
  { field: "expansion_idea", label: "Top expansion idea", example: "Launch in UK" },
  { field: "suggested_region", label: "Suggested expansion region", example: "UK" },
];

const MERGE_FIELD_SET = new Set<string>(MERGE_FIELDS.map((f) => f.field));

function isMergeField(name: string): name is MergeField {
  return MERGE_FIELD_SET.has(name);
}

export interface MergeSource {
  summary: PartnerSummary;
  contact: Contact | null;
  sender: TeamMember;
  renewal: Renewal | null;
  today: string;
  /** The account's escalations, when loaded; fills `open_escalation`. */
  escalations?: Escalation[];
}

/** Builds merge values from live account data (formatted, e.g. "$1.6M", "−46.3%", "9 Jan 2027"). */
export function buildMergeContext(source: MergeSource): MergeContext {
  const { summary, contact, sender, renewal, today } = source;
  const { partner } = summary;
  const ctx: MergeContext = {
    partner_name: partner.name,
    sender_name: sender.name,
    sender_title: sender.title,
    sender_email: sender.email,
    spend_30d: formatCurrencyCompact(summary.spend.last30),
    spend_change: formatSignedPercent(summary.spend.change),
    active_cards: formatNumber(summary.activeCards.last30),
    health_score: String(summary.health.score),
    current_acv: formatCurrencyCompact(renewal?.currentAcv ?? partner.annualContractValue),
  };
  if (contact !== null) {
    ctx.contact_name = contact.name;
    ctx.contact_first_name = contact.name.trim().split(/\s+/)[0] ?? contact.name;
  }
  const renewalDate = renewal?.renewalDate ?? partner.renewalDate;
  ctx.renewal_date = formatDate(renewalDate);
  const days = daysBetween(today, renewalDate);
  if (days >= 0) ctx.days_to_renewal = String(days);
  if (renewal?.proposedAcv != null) ctx.proposed_acv = formatCurrencyCompact(renewal.proposedAcv);
  const decline = summary.health.components.find((c) => c.key === "declineRate");
  if (decline !== undefined) ctx.decline_rate = formatPercent(decline.value);
  const [topIdea] = summary.suggestions;
  if (topIdea !== undefined) ctx.expansion_idea = topIdea.title;
  const region = summary.suggestions.find((s) => s.kind === "NEW_REGION")?.evidence.suggestedMarket;
  if (typeof region === "string") ctx.suggested_region = region;
  const latestOpen = (source.escalations ?? [])
    .filter((e) => e.resolvedAt === null)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt))[0];
  if (latestOpen !== undefined) ctx.open_escalation = latestOpen.summary;
  return ctx;
}

const PLACEHOLDER = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

/**
 * Replaces {{field}} placeholders; missing or empty values become "[field]" and are reported in
 * `missing` (unknown placeholder names also become "[name]" but are not merge fields).
 */
export function renderTemplate(
  template: Pick<EmailTemplate, "subject" | "body">,
  context: MergeContext,
): RenderedEmail {
  const missing: MergeField[] = [];
  const fill = (text: string) =>
    text.replace(PLACEHOLDER, (_match, name: string) => {
      const value = isMergeField(name) ? context[name] : undefined;
      if (value !== undefined && value !== "") return value;
      if (isMergeField(name) && !missing.includes(name)) missing.push(name);
      return `[${name}]`;
    });
  return { subject: fill(template.subject), body: fill(template.body), missing };
}

function encodeAddress(address: string): string {
  return encodeURIComponent(address.trim()).replace(/%40/g, "@");
}

/** RFC 6068 mailto: link (subject/body percent-encoded, CRLF line breaks). */
export function mailtoHref(to: string[], subject: string, body: string): string {
  const recipients = to
    .filter((a) => a.trim() !== "")
    .map(encodeAddress)
    .join(",");
  const crlf = body.replace(/\r\n|\r|\n/g, "\r\n");
  return `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(crlf)}`;
}

const PRE_PROPOSAL: ReadonlySet<RenewalStage> = new Set(["not_started", "discovery"]);

/**
 * Suggests the best template for an account's situation, first match wins: spend drop or high
 * declines → risk check-in; open high-severity escalation → escalation update; renewal within
 * 60 days without a proposal → proposal; within 120 days and not started → kickoff; no recent
 * contact → reconnect; expansion signal → expansion intro; otherwise a QBR invite.
 */
export function suggestTemplate(
  summary: PartnerSummary,
  renewal: Renewal | null,
): EmailTemplateKey {
  const rules = new Set(summary.alerts.map((a) => a.rule));
  if (rules.has("SPEND_DROP") || rules.has("DECLINE_RATE")) return "risk_check_in";
  const openHigh =
    summary.health.components.find((c) => c.key === "highSevEscalations")?.value ?? 0;
  if (openHigh > 0) return "escalation_update";
  const days = summary.daysToRenewal;
  const stage = renewal?.stage ?? "not_started";
  if (days >= 0 && PRE_PROPOSAL.has(stage)) {
    if (days <= 60) return "renewal_proposal";
    if (days <= 120) return "renewal_kickoff";
  }
  if (rules.has("NO_RECENT_CONTACT")) return "no_contact_follow_up";
  if (summary.suggestions.length > 0) return "expansion_intro";
  return "qbr_invite";
}
