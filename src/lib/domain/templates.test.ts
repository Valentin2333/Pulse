import { describe, expect, it } from "vitest";
import type { ExpansionSuggestion } from "@/lib/analytics";
import {
  buildMergeContext,
  EMAIL_TEMPLATES,
  MERGE_FIELDS,
  mailtoHref,
  renderTemplate,
  suggestTemplate,
} from "./templates";
import {
  makeAlert,
  makeContact,
  makeFullHealth,
  makeMember,
  makeOpenEscalation,
  makePartner,
  makeRenewal,
  makeSummary,
  PID,
  TODAY,
  uid,
} from "./test-helpers";
import type { EmailTemplateKey, MergeField } from "./types";

const ALL_KEYS: EmailTemplateKey[] = [
  "renewal_kickoff",
  "qbr_invite",
  "risk_check_in",
  "escalation_update",
  "expansion_intro",
  "no_contact_follow_up",
  "renewal_proposal",
];

const regionSuggestion: ExpansionSuggestion = {
  id: `${PID}:NEW_REGION`,
  partnerId: PID,
  kind: "NEW_REGION",
  title: "Launch in UK",
  rationale: "Spend grew.",
  evidence: { suggestedMarket: "UK" },
};

describe("EMAIL_TEMPLATES", () => {
  it("has exactly one template per key", () => {
    expect(EMAIL_TEMPLATES.map((t) => t.key).sort()).toEqual([...ALL_KEYS].sort());
  });

  it("only uses known merge fields and always signs off with the sender", () => {
    const known = new Set<string>(MERGE_FIELDS.map((f) => f.field));
    for (const t of EMAIL_TEMPLATES) {
      for (const m of `${t.subject}\n${t.body}`.matchAll(/\{\{(\w+)\}\}/g)) {
        expect(known.has(m[1] ?? "")).toBe(true);
      }
      expect(t.body).toContain("{{sender_name}}");
      expect(t.body).toContain("{{contact_first_name}}");
      expect(t.subject.length).toBeLessThan(80);
    }
  });

  it("renders every template fully from a complete context", () => {
    const ctx = Object.fromEntries(MERGE_FIELDS.map((f) => [f.field, f.example]));
    for (const t of EMAIL_TEMPLATES) {
      const r = renderTemplate(t, ctx);
      expect(r.missing).toEqual([]);
      expect(r.body).not.toMatch(/\{\{|\[\w+\]/);
    }
  });
});

describe("MERGE_FIELDS", () => {
  it("lists each field once with a label and example", () => {
    const fields = MERGE_FIELDS.map((f) => f.field);
    expect(new Set(fields).size).toBe(fields.length);
    expect(fields).toHaveLength(18);
    for (const f of MERGE_FIELDS) expect(f.label && f.example).toBeTruthy();
  });
});

describe("buildMergeContext", () => {
  const summary = makeSummary({
    partner: makePartner({
      name: "Acme Pay",
      renewalDate: "2027-01-09",
      annualContractValue: 360_000,
    }),
    spend: { last30: 1_640_000, previous30: 3_056_000, change: -0.4634 },
    activeCards: { last30: 12_400.4, previous30: 12_000, change: 0.033 },
    health: makeFullHealth(58, { declineRate: 0.046 }),
  });

  it("formats live data", () => {
    const ctx = buildMergeContext({
      summary,
      contact: makeContact({ name: "Jordan  Reyes" }),
      sender: makeMember(),
      renewal: null,
      today: TODAY,
    });
    expect(ctx).toMatchObject({
      contact_first_name: "Jordan",
      contact_name: "Jordan  Reyes",
      partner_name: "Acme Pay",
      sender_name: "Maya Lindqvist",
      sender_title: "Senior Account Manager",
      renewal_date: "9 Jan 2027",
      days_to_renewal: "40",
      current_acv: "$360K",
      spend_30d: "$1.6M",
      spend_change: "−46.3%",
      active_cards: "12,400",
      decline_rate: "4.6%",
      health_score: "58",
    });
    expect(ctx.proposed_acv).toBeUndefined();
    expect(ctx.open_escalation).toBeUndefined();
    expect(ctx.suggested_region).toBeUndefined();
    expect(ctx.expansion_idea).toBeUndefined();
  });

  it("fills expansion_idea from the top suggestion of any kind", () => {
    const cards: ExpansionSuggestion = {
      ...regionSuggestion,
      id: `${PID}:PHYSICAL_CARDS`,
      kind: "PHYSICAL_CARDS",
      title: "Enable physical cards",
      evidence: {},
    };
    const ctx = buildMergeContext({
      summary: { ...summary, suggestions: [cards, regionSuggestion] },
      contact: makeContact(),
      sender: makeMember(),
      renewal: null,
      today: TODAY,
    });
    expect(ctx.expansion_idea).toBe("Enable physical cards");
    expect(ctx.suggested_region).toBe("UK");

    // The suggested expansion template renders completely without a NEW_REGION signal.
    const template = EMAIL_TEMPLATES.find((t) => t.key === "expansion_intro");
    if (template === undefined) throw new Error("missing template");
    const rendered = renderTemplate(template, { ...ctx, suggested_region: undefined });
    expect(rendered.missing).toEqual([]);
    expect(rendered.subject).toContain("Enable physical cards");
  });

  it("prefers the renewal record and fills proposal, region and escalation when available", () => {
    const ctx = buildMergeContext({
      summary: { ...summary, suggestions: [regionSuggestion] },
      contact: null,
      sender: makeMember(),
      renewal: makeRenewal({
        renewalDate: "2027-02-08",
        currentAcv: 400_000,
        proposedAcv: 450_000,
      }),
      today: TODAY,
      escalations: [
        makeOpenEscalation({ id: uid(1), openedAt: "2026-10-01T00:00:00.000Z", summary: "Older" }),
        makeOpenEscalation({ id: uid(2), openedAt: "2026-11-20T00:00:00.000Z", summary: "Newest" }),
        makeOpenEscalation({
          id: uid(3),
          openedAt: "2026-11-25T00:00:00.000Z",
          resolvedAt: "2026-11-26T00:00:00.000Z",
          summary: "Resolved",
        }),
      ],
    });
    expect(ctx).toMatchObject({
      renewal_date: "8 Feb 2027",
      days_to_renewal: "70",
      current_acv: "$400K",
      proposed_acv: "$450K",
      suggested_region: "UK",
      open_escalation: "Newest",
    });
    expect(ctx.contact_first_name).toBeUndefined();
  });

  it("omits days_to_renewal once the date has passed", () => {
    const past = makeSummary({ partner: makePartner({ renewalDate: "2026-11-01" }) });
    const ctx = buildMergeContext({
      summary: past,
      contact: null,
      sender: makeMember(),
      renewal: null,
      today: TODAY,
    });
    expect(ctx.days_to_renewal).toBeUndefined();
  });
});

describe("renderTemplate", () => {
  it("replaces placeholders (with optional spaces) in subject and body", () => {
    const r = renderTemplate(
      { subject: "Hi {{ partner_name }}", body: "{{partner_name}} renews {{renewal_date}}" },
      { partner_name: "Acme", renewal_date: "9 Jan 2027" },
    );
    expect(r).toEqual({ subject: "Hi Acme", body: "Acme renews 9 Jan 2027", missing: [] });
  });

  it("marks missing and empty values as [field] and reports each once, in order", () => {
    const r = renderTemplate(
      {
        subject: "{{open_escalation}}",
        body: "{{contact_first_name}} {{open_escalation}} {{proposed_acv}}",
      },
      { proposed_acv: "" },
    );
    expect(r.subject).toBe("[open_escalation]");
    expect(r.body).toBe("[contact_first_name] [open_escalation] [proposed_acv]");
    expect(r.missing).toEqual<MergeField[]>([
      "open_escalation",
      "contact_first_name",
      "proposed_acv",
    ]);
  });

  it("leaves unknown placeholders bracketed without reporting them as merge fields", () => {
    const r = renderTemplate({ subject: "", body: "{{nope}}" }, {});
    expect(r.body).toBe("[nope]");
    expect(r.missing).toEqual([]);
  });

  it("does not re-expand placeholders that appear inside values", () => {
    const r = renderTemplate(
      { subject: "", body: "{{partner_name}}" },
      { partner_name: "{{sender_name}}" },
    );
    expect(r.body).toBe("{{sender_name}}");
  });
});

describe("mailtoHref", () => {
  it("percent-encodes subject and body and uses CRLF line breaks", () => {
    const href = mailtoHref(
      ["a@x.example", "b+c@y.example"],
      "Q&A: 50% off?",
      "Hi,\nLine 2\r\nLine 3",
    );
    expect(href).toBe(
      "mailto:a@x.example,b%2Bc@y.example?subject=Q%26A%3A%2050%25%20off%3F&body=Hi%2C%0D%0ALine%202%0D%0ALine%203",
    );
  });

  it("handles no recipients and unicode", () => {
    expect(mailtoHref([], "Müller −5%", "")).toBe(
      "mailto:?subject=M%C3%BCller%20%E2%88%925%25&body=",
    );
  });
});

describe("suggestTemplate", () => {
  const base = { daysToRenewal: 200 };

  it("suggests a risk check-in for spend drops and high decline rates first", () => {
    expect(
      suggestTemplate(makeSummary({ ...base, alerts: [makeAlert({ rule: "SPEND_DROP" })] }), null),
    ).toBe("risk_check_in");
    expect(
      suggestTemplate(
        makeSummary({ ...base, daysToRenewal: 30, alerts: [makeAlert({ rule: "DECLINE_RATE" })] }),
        null,
      ),
    ).toBe("risk_check_in");
  });

  it("suggests an escalation update when a high-severity escalation is open", () => {
    const s = makeSummary({ ...base, health: makeFullHealth(60, { highSevEscalations: 1 }) });
    expect(suggestTemplate(s, null)).toBe("escalation_update");
  });

  it("suggests renewal emails by days and stage", () => {
    const at = (days: number) => makeSummary({ daysToRenewal: days });
    expect(suggestTemplate(at(60), makeRenewal({ stage: "discovery" }))).toBe("renewal_proposal");
    expect(suggestTemplate(at(0), null)).toBe("renewal_proposal");
    expect(suggestTemplate(at(61), makeRenewal())).toBe("renewal_kickoff");
    expect(suggestTemplate(at(120), makeRenewal())).toBe("renewal_kickoff");
    expect(suggestTemplate(at(121), makeRenewal())).toBe("qbr_invite");
    expect(suggestTemplate(at(40), makeRenewal({ stage: "negotiation" }))).toBe("qbr_invite");
    expect(suggestTemplate(at(-5), makeRenewal())).toBe("qbr_invite");
  });

  it("suggests reconnecting, then expansion, then a QBR", () => {
    const quiet = makeSummary({
      ...base,
      alerts: [makeAlert({ rule: "NO_RECENT_CONTACT", severity: "low" })],
    });
    expect(suggestTemplate(quiet, null)).toBe("no_contact_follow_up");
    expect(suggestTemplate(makeSummary({ ...base, suggestions: [regionSuggestion] }), null)).toBe(
      "expansion_intro",
    );
    expect(suggestTemplate(makeSummary(base), null)).toBe("qbr_invite");
  });
});
