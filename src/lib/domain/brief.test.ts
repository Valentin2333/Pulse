import { describe, expect, it } from "vitest";
import type { ExpansionSuggestion } from "@/lib/analytics";
import { addDays } from "@/lib/as-of";
import type { PartnerDetail } from "@/lib/portfolio";
import { type BriefInput, buildAccountBrief } from "./brief";
import {
  makeAlert,
  makeContact,
  makeFullHealth,
  makeOpenEscalation,
  makePartner,
  makeRenewal,
  makeSummary,
  makeTask,
  PID,
  TODAY,
  uid,
} from "./test-helpers";

const suggestion: ExpansionSuggestion = {
  id: `${PID}:NEW_REGION`,
  partnerId: PID,
  kind: "NEW_REGION",
  title: "Launch in UK",
  rationale: "Spend grew 18% and the partner only issues in EU.",
  evidence: { suggestedMarket: "UK" },
};

function input(
  overrides: {
    summary?: Parameters<typeof makeSummary>[0];
    detail?: Partial<PartnerDetail>;
    brief?: Partial<BriefInput>;
  } = {},
): BriefInput {
  const summary = makeSummary({
    partner: makePartner({ name: "Acme Pay", renewalDate: "2027-01-09", tier: "strategic" }),
    ...overrides.summary,
  });
  const contacts = overrides.brief?.contacts ?? [
    makeContact({
      id: uid(1, "cccc"),
      role: "champion",
      lastContactedAt: `${TODAY}T08:00:00.000Z`,
    }),
    makeContact({
      id: uid(2, "cccc"),
      role: "exec_sponsor",
      name: "Ana Silva",
      title: "CEO",
      sentiment: "neutral",
      lastContactedAt: `${TODAY}T08:00:00.000Z`,
    }),
  ];
  return {
    detail: {
      summary,
      metrics: [],
      escalations: [],
      notes: [],
      contacts,
      tasks: [],
      ...overrides.detail,
    },
    contacts,
    renewal: null,
    tasks: [],
    today: TODAY,
    ...overrides.brief,
  };
}

describe("buildAccountBrief", () => {
  it("writes a one-sentence headline with state and renewal", () => {
    const b = buildAccountBrief(
      input({
        summary: {
          health: makeFullHealth(58),
          spend: { last30: 1e6, previous30: 2e6, change: -0.5 },
        },
        brief: {
          renewal: makeRenewal({
            renewalDate: "2027-01-09",
            currentAcv: 360_000,
            stage: "proposal",
            forecast: "best_case",
          }),
        },
      }),
    );
    expect(b.headline).toBe(
      "Acme Pay is in amber health (58/100) with card spend down 50.0% over 30 days; the $360K renewal is due in 40 days (9 Jan 2027), proposal stage, forecast best case.",
    );
  });

  it("covers flat spend, closed renewals and churned partners in the headline", () => {
    const flat = buildAccountBrief(
      input({
        summary: { spend: { last30: 100, previous30: 100, change: 0.01 } },
        brief: { renewal: makeRenewal({ stage: "closed_won" }) },
      }),
    );
    expect(flat.headline).toContain("card spend flat over 30 days");
    expect(flat.headline).toContain("renewal is closed won");
    const churned = buildAccountBrief(
      input({ summary: { partner: makePartner({ name: "Gone Co", status: "churned" }) } }),
    );
    expect(churned.headline).toMatch(/^Gone Co has churned/);
  });

  it("lists the six KPIs with formatted values and changes", () => {
    const b = buildAccountBrief(
      input({
        brief: {
          renewal: makeRenewal({
            renewalDate: "2027-01-09",
            currentAcv: 360_000,
            proposedAcv: 400_000,
          }),
        },
      }),
    );
    expect(b.kpis.map((k) => k.label)).toEqual([
      "Card spend (30d)",
      "Active cards",
      "Decline rate (30d)",
      "Health score",
      "ACV",
      "Renewal",
    ]);
    expect(b.kpis[0]).toEqual({ label: "Card spend (30d)", value: "$1.6M", change: "+9.3%" });
    expect(b.kpis[2]?.value).toBe("3.0%");
    expect(b.kpis[4]).toEqual({ label: "ACV", value: "$360K", change: "Proposed $400K" });
    expect(b.kpis[5]).toEqual({ label: "Renewal", value: "in 40 days", change: "9 Jan 2027" });
  });

  it("omits trend changes without a baseline", () => {
    const b = buildAccountBrief(
      input({ summary: { spend: { last30: 10, previous30: 0, change: 0 } } }),
    );
    expect(b.kpis[0]?.change).toBeUndefined();
    expect(b.headline).toContain("no spend baseline yet");
  });

  it("collects highlights: growth, expansion, resolved escalations, positive contacts, uplift", () => {
    const b = buildAccountBrief(
      input({
        summary: {
          spend: { last30: 2e6, previous30: 1e6, change: 1 },
          activeCards: { last30: 1200, previous30: 1000, change: 0.2 },
          suggestions: [suggestion],
        },
        detail: {
          escalations: [
            makeOpenEscalation({
              resolvedAt: `${addDays(TODAY, -10)}T00:00:00.000Z`,
              summary: "Settlement delay",
            }),
          ],
        },
        brief: { renewal: makeRenewal({ currentAcv: 100_000, proposedAcv: 120_000 }) },
      }),
    );
    expect(b.highlights).toEqual([
      "Card spend grew 100.0% to $2M over the last 30 days.",
      "Active cards up 20.0% to 1,200.",
      "Expansion signal: Launch in UK. Spend grew 18% and the partner only issues in EU.",
      'Resolved 1 escalation in the last 90 days, most recently "Settlement delay".',
      "Positive relationship with Jordan Reyes (Head of Payments).",
      "Renewal proposal at $120K, +20.0% on current ACV.",
    ]);
  });

  it("collects risks: alerts, open escalations, stakeholder gaps, forecast, overdue work", () => {
    const b = buildAccountBrief(
      input({
        summary: { alerts: [makeAlert({ message: "Card spend fell 41.0%." })] },
        detail: { escalations: [makeOpenEscalation({ openedAt: "2026-11-10T10:00:00.000Z" })] },
        brief: {
          contacts: [makeContact({ role: "champion", lastContactedAt: `${TODAY}T08:00:00.000Z` })],
          renewal: makeRenewal({
            renewalDate: addDays(TODAY, 45),
            forecast: "at_risk",
            stage: "discovery",
          }),
          tasks: [makeTask({ dueDate: addDays(TODAY, -2) })],
        },
      }),
    );
    expect(b.risks).toEqual([
      "Card spend fell 41.0%.",
      "Open high-severity Engineering escalation since 10 Nov 2026: 3DS challenge failures on EU issuing BIN.",
      "No executive sponsor mapped. Ask your champion for an exec-level introduction.",
      "Single-threaded: only Jordan Reyes was reached in the last 90 days.",
      "Renewal forecast is at risk (discovery stage) with $250K ACV exposed.",
      "Renewal is 45 days away and no proposal has been sent.",
      "1 task is overdue on this account.",
    ]);
  });

  it("builds a 3–5 item agenda from the situation", () => {
    const busy = buildAccountBrief(
      input({
        summary: {
          alerts: [makeAlert({ rule: "SPEND_DROP" }), makeAlert({ rule: "DECLINE_RATE" })],
          spend: { last30: 1, previous30: 2, change: -0.5 },
          suggestions: [suggestion],
        },
        detail: { escalations: [makeOpenEscalation({ summary: "Auth outage" })] },
        brief: { renewal: makeRenewal({ renewalDate: addDays(TODAY, 90) }) },
      }),
    );
    expect(busy.agenda).toEqual([
      "Review programme performance: card spend, active cards and decline rate vs last quarter.",
      "Agree a resolution date and owner for: Auth outage.",
      "Understand what is behind the 50.0% spend decline and agree a recovery plan.",
      "Walk through the top decline reasons (3.0% decline rate) and agree fixes.",
      expect.stringContaining("Confirm the renewal timeline"),
    ]);

    const calm = buildAccountBrief(input());
    expect(calm.agenda).toHaveLength(3);
    expect(calm.agenda[1]).toBe("Agree priorities and success metrics for next quarter.");
  });

  it("tailors the renewal agenda item to the stage", () => {
    const at = (stage: "verbal" | "negotiation", proposedAcv: number | null) =>
      buildAccountBrief(
        input({
          brief: { renewal: makeRenewal({ renewalDate: addDays(TODAY, 30), stage, proposedAcv }) },
        }),
      ).agenda;
    expect(at("verbal", null)).toContain(
      "Confirm the signature date and any paperwork still needed for the renewal.",
    );
    expect(at("negotiation", 300_000)).toContain(
      "Walk through the $300K renewal proposal and close open terms.",
    );
  });
});
