import { describe, expect, it } from "vitest";
import { AS_OF, addDays } from "@/lib/as-of";
import { buildMergeContext, EMAIL_TEMPLATES, renderTemplate, suggestTemplate } from "@/lib/domain";
import { computePortfolio } from "@/lib/portfolio-model";
import { DEFAULT_SEED, generateDataset } from "./generate";

const data = generateDataset(DEFAULT_SEED);
const portfolio = computePortfolio(
  {
    team: data.team,
    partners: data.partners,
    metrics: data.dailyMetrics.filter((m) => m.date >= addDays(AS_OF, -89)),
    escalations: data.escalations,
    notes: data.notes,
    revenue: data.revenueMonthly,
    renewals: data.renewals,
  },
  AS_OF,
);

describe("suggested email template on seeded accounts", () => {
  it("covers every partner", () => {
    expect(portfolio.partners).toHaveLength(data.partners.length);
  });

  // The composer opens on the suggested template with the primary contact; it must be sendable.
  it.each(portfolio.partners.map((s) => [s.partner.name, s] as const))(
    "%s: renders with no missing merge fields",
    (_name, summary) => {
      const contacts = data.contacts.filter((c) => c.partnerId === summary.partner.id);
      const contact = contacts.find((c) => c.isPrimary) ?? contacts[0] ?? null;
      const sender = summary.owner ?? data.team[0];
      if (sender === undefined) throw new Error("no team");
      const key = suggestTemplate(summary, summary.renewal);
      const template = EMAIL_TEMPLATES.find((t) => t.key === key);
      if (template === undefined) throw new Error(`unknown template ${key}`);
      const context = buildMergeContext({
        summary,
        contact,
        sender,
        renewal: summary.renewal,
        today: AS_OF,
        escalations: data.escalations.filter((e) => e.partnerId === summary.partner.id),
      });
      expect({ key, missing: renderTemplate(template, context).missing }).toEqual({
        key,
        missing: [],
      });
    },
  );
});
