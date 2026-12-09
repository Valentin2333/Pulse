import { describe, expect, it } from "vitest";
import { computeHealthScore } from "@/lib/analytics/health";
import { AS_OF, addDays, daysBetween } from "@/lib/as-of";
import { duePlaybookTasks } from "@/lib/domain/playbook";
import type { Partner, Tier } from "@/lib/types";
import { DEFAULT_SEED, generateDataset } from "./generate";

const data = generateDataset(DEFAULT_SEED);

function partner(name: string): Partner {
  const p = data.partners.find((x) => x.name === name);
  if (p === undefined) throw new Error(`no partner ${name}`);
  return p;
}
const member = (name: string) => {
  const m = data.team.find((x) => x.name === name);
  if (m === undefined) throw new Error(`no member ${name}`);
  return m;
};
const contactsOf = (id: string) => data.contacts.filter((c) => c.partnerId === id);
const renewalOf = (id: string) => {
  const r = data.renewals.find((x) => x.partnerId === id);
  if (r === undefined) throw new Error(`no renewal for ${id}`);
  return r;
};
const bandOf = (p: Partner) =>
  computeHealthScore({
    partner: p,
    metrics: data.dailyMetrics.filter((m) => m.partnerId === p.id),
    escalations: data.escalations.filter((e) => e.partnerId === p.id),
    asOf: AS_OF,
  }).band;

describe("team", () => {
  it("has 5 AMs and 1 lead across all regions, with Maya as an AM", () => {
    expect(data.team).toHaveLength(6);
    expect(data.team.filter((m) => m.role === "am")).toHaveLength(5);
    expect(data.team.filter((m) => m.role === "lead")).toHaveLength(1);
    expect(new Set(data.team.map((m) => m.region))).toEqual(
      new Set(["EU", "UK", "US", "LATAM", "APAC"]),
    );
    for (const m of data.team) expect(m.email).toMatch(/^[a-z.]+@pulse\.example$/);
    expect(member("Maya Lindqvist").role).toBe("am");
  });

  it("gives every partner an AM owner and each AM 9–13 accounts", () => {
    const ams = new Set(data.team.filter((m) => m.role === "am").map((m) => m.id));
    for (const p of data.partners) expect(ams.has(p.ownerId)).toBe(true);
    for (const id of ams) {
      const n = data.partners.filter((p) => p.ownerId === id).length;
      expect(n).toBeGreaterThanOrEqual(9);
      expect(n).toBeLessThanOrEqual(13);
    }
  });
});

describe("portfolio mix", () => {
  it("has ~10 strategic, ~20 core and ~30 scale accounts with ACV in tier ranges", () => {
    const count = (t: Tier) => data.partners.filter((p) => p.tier === t).length;
    expect(count("strategic")).toBeGreaterThanOrEqual(8);
    expect(count("strategic")).toBeLessThanOrEqual(12);
    expect(count("core")).toBeGreaterThanOrEqual(17);
    expect(count("core")).toBeLessThanOrEqual(23);
    expect(count("scale")).toBeGreaterThanOrEqual(27);
    expect(count("scale")).toBeLessThanOrEqual(33);
    const range: Record<Tier, [number, number]> = {
      strategic: [250_000, 1_200_000],
      core: [60_000, 250_000],
      scale: [12_000, 60_000],
    };
    for (const p of data.partners) {
      const [lo, hi] = range[p.tier];
      expect(p.annualContractValue).toBeGreaterThanOrEqual(lo);
      expect(p.annualContractValue).toBeLessThanOrEqual(hi);
    }
  });

  it("is mostly healthy with a believable amber/red minority", () => {
    const bands = data.partners.filter((p) => p.status !== "churned").map(bandOf);
    const green = bands.filter((b) => b === "green").length;
    const red = bands.filter((b) => b === "red").length;
    expect(green / bands.length).toBeGreaterThan(0.65);
    expect(red).toBeGreaterThanOrEqual(2);
    expect(red).toBeLessThanOrEqual(8);
  });

  it("uses no duplicate or placeholder names", () => {
    const names = data.partners.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(n).not.toMatch(/partner \d|lorem|test/i);
  });
});

describe("Maya's book", () => {
  const maya = member("Maya Lindqvist");
  const book = data.partners.filter((p) => p.ownerId === maya.id);

  it("includes her story accounts", () => {
    const names = book.map((p) => p.name);
    for (const n of [
      "Harbourline Money",
      "Saltmarsh Finance",
      "Verdeo Wallet",
      "Tidewater Neo",
      "Coralis Market",
      "Ostara Market",
    ]) {
      expect(names).toContain(n);
    }
    expect(book.length).toBeGreaterThanOrEqual(9);
  });

  it("has overdue and due-today open tasks", () => {
    const open = data.tasks.filter((t) => t.ownerId === maya.id && t.status === "open");
    expect(open.some((t) => t.dueDate < AS_OF)).toBe(true);
    expect(open.some((t) => t.dueDate === AS_OF)).toBe(true);
  });
});

describe("contacts", () => {
  it("has 2–6 contacts and exactly one primary per partner, emails on fictional domains", () => {
    for (const p of data.partners) {
      const cs = contactsOf(p.id);
      expect(cs.length).toBeGreaterThanOrEqual(2);
      expect(cs.length).toBeLessThanOrEqual(6);
      expect(cs.filter((c) => c.isPrimary)).toHaveLength(1);
      for (const c of cs) expect(c.email.endsWith(".example")).toBe(true);
    }
  });

  it("is mostly positive or neutral", () => {
    const negative = data.contacts.filter((c) => c.sentiment === "negative").length;
    expect(negative / data.contacts.length).toBeLessThan(0.08);
  });

  it("contains the designed stakeholder gaps", () => {
    const harbour = contactsOf(partner("Harbourline Money").id);
    expect(harbour.find((c) => c.role === "champion")?.sentiment).toBe("negative");

    const tide = contactsOf(partner("Tidewater Neo").id).find((c) => c.role === "champion");
    expect(tide?.lastContactedAt).not.toBeNull();
    expect(daysBetween(tide?.lastContactedAt ?? AS_OF, AS_OF)).toBeGreaterThan(60);

    // Single-threaded: at most one contact reached in the last 90 days.
    const coralis = contactsOf(partner("Coralis Market").id);
    const reached = coralis.filter(
      (c) => c.lastContactedAt !== null && daysBetween(c.lastContactedAt, AS_OF) <= 90,
    );
    expect(reached.length).toBeLessThanOrEqual(1);

    const strategicWithoutSponsor = data.partners.filter(
      (p) => p.tier === "strategic" && !contactsOf(p.id).some((c) => c.role === "exec_sponsor"),
    );
    expect(strategicWithoutSponsor.map((p) => p.name)).toContain("Meridian Marketplace");
    expect(strategicWithoutSponsor.length).toBeGreaterThanOrEqual(2);
  });
});

describe("activity log", () => {
  it("is authored by the account owner and links contacts of the same partner", () => {
    const byId = new Map(data.contacts.map((c) => [c.id, c]));
    for (const n of data.notes) {
      const p = data.partners.find((x) => x.id === n.partnerId);
      expect(n.authorId).toBe(p?.ownerId);
      if (n.contactId !== null) expect(byId.get(n.contactId)?.partnerId).toBe(n.partnerId);
      if (n.type === "email" || n.type === "meeting" || n.type === "QBR") {
        expect(n.subject).not.toBeNull();
      }
    }
    expect(data.notes.some((n) => n.type === "meeting")).toBe(true);
    expect(data.notes.some((n) => n.type === "internal")).toBe(true);
  });
});

describe("renewals", () => {
  it("has one per partner matching the partner's renewal date and ACV", () => {
    expect(data.renewals).toHaveLength(data.partners.length);
    expect(new Set(data.renewals.map((r) => r.partnerId)).size).toBe(data.partners.length);
    for (const p of data.partners) {
      const r = renewalOf(p.id);
      expect(r.renewalDate).toBe(p.renewalDate);
      expect(r.currentAcv).toBe(p.annualContractValue);
      if (p.status === "churned") {
        expect(r.stage).toBe("closed_lost");
        expect(r.forecast).toBe("omitted");
      }
    }
  });

  it("keeps stage consistent with days to renewal and forecast with health", () => {
    const withProposal = new Set(["proposal", "negotiation", "verbal", "closed_won"]);
    for (const p of data.partners) {
      if (p.status === "churned") continue;
      const r = renewalOf(p.id);
      const days = daysBetween(AS_OF, p.renewalDate);
      expect(r.proposedAcv !== null).toBe(withProposal.has(r.stage));
      if (p.name === "Verdeo Wallet") continue; // early upgrade renewal, by design
      if (days <= 30) expect(["negotiation", "verbal"]).toContain(r.stage);
      else if (days <= 90) expect(["proposal", "discovery"]).toContain(r.stage);
      else if (days > 120) expect(r.stage).toBe("not_started");
      if (bandOf(p) === "red") expect(r.forecast).toBe("at_risk");
    }
  });

  it("tells the Saltmarsh, Harbourline and Verdeo stories", () => {
    const salt = renewalOf(partner("Saltmarsh Finance").id);
    expect([salt.stage, salt.forecast]).toEqual(["negotiation", "at_risk"]);
    expect(daysBetween(AS_OF, salt.renewalDate)).toBe(20);
    const harbour = renewalOf(partner("Harbourline Money").id);
    expect([harbour.stage, harbour.forecast]).toEqual(["proposal", "at_risk"]);
    const verdeo = renewalOf(partner("Verdeo Wallet").id);
    expect(verdeo.proposedAcv ?? 0).toBeGreaterThan(verdeo.currentAcv * 1.5);
  });
});

describe("tasks", () => {
  it("keeps status, completion and creation times consistent", () => {
    for (const t of data.tasks) {
      expect(t.status === "done").toBe(t.completedAt !== null);
      if (t.completedAt !== null) expect(t.completedAt >= t.createdAt).toBe(true);
      expect(t.createdAt.slice(0, 10) <= AS_OF).toBe(true);
    }
  });

  it("gives every member work in every state", () => {
    for (const m of data.team) {
      const own = data.tasks.filter((t) => t.ownerId === m.id);
      expect(own.length).toBeGreaterThanOrEqual(4);
    }
    const open = data.tasks.filter((t) => t.status === "open");
    expect(open.some((t) => t.dueDate < AS_OF)).toBe(true);
    expect(open.some((t) => t.dueDate === AS_OF)).toBe(true);
    expect(open.some((t) => t.dueDate > AS_OF)).toBe(true);
    expect(data.tasks.some((t) => t.status === "done")).toBe(true);
    expect(data.tasks.some((t) => t.remindAt !== null)).toBe(true);
    expect(data.tasks.filter((t) => t.snoozedUntil !== null).length).toBeGreaterThanOrEqual(2);
    expect(data.tasks.some((t) => t.partnerId === null)).toBe(true);
  });

  it("seeds well-formed, unique playbook tasks and leaves some milestones missing", () => {
    const playbook = data.tasks.filter((t) => t.source === "playbook");
    expect(playbook.length).toBeGreaterThan(0);
    const keys = new Set<string>();
    for (const t of playbook) {
      expect(t.playbookKey).toMatch(/^\d{4}-\d{2}-\d{2}:T-(120|90|60|30|14)$/);
      const p = data.partners.find((x) => x.id === t.partnerId);
      expect(t.playbookKey?.slice(0, 10)).toBe(p?.renewalDate);
      const k = `${t.partnerId}|${t.playbookKey}`;
      expect(keys.has(k)).toBe(false);
      keys.add(k);
    }
    const harbour = partner("Harbourline Money");
    const due = duePlaybookTasks(
      harbour,
      renewalOf(harbour.id),
      data.tasks.filter((t) => t.partnerId === harbour.id),
      AS_OF,
    );
    expect(due.length).toBeGreaterThan(0);
  });
});

describe("data hub", () => {
  it("has historical imports including a partial one", () => {
    expect(data.importJobs.length).toBeGreaterThanOrEqual(3);
    expect(data.importJobs.length).toBeLessThanOrEqual(4);
    const partial = data.importJobs.find((j) => j.status === "partial");
    expect(partial?.errors.length).toBeGreaterThan(0);
    for (const j of data.importJobs) {
      expect(j.acceptedRows + j.rejectedRows).toBe(j.totalRows);
    }
  });

  it("lists generic connectors with honest statuses", () => {
    const by = new Map(data.connectors.map((c) => [c.name, c]));
    expect([...by.keys()].sort()).toEqual(
      [
        "Billing",
        "CRM",
        "Calendar & email",
        "Data warehouse",
        "Ingestion API",
        "Support desk",
      ].sort(),
    );
    expect(by.get("Support desk")?.status).toBe("error");
    expect(by.get("Calendar & email")?.status).toBe("disconnected");
    expect(by.get("Ingestion API")?.simulated).toBe(false);
    expect(by.get("CRM")?.simulated).toBe(true);
  });
});

describe("dates", () => {
  it("spreads renewals across the next 12 months", () => {
    const upcoming = data.partners
      .filter((p) => p.status !== "churned")
      .map((p) => daysBetween(AS_OF, p.renewalDate));
    for (const d of upcoming) {
      expect(d).toBeGreaterThanOrEqual(0);
      expect(addDays(AS_OF, d) <= addDays(AS_OF, 366)).toBe(true);
    }
    expect(upcoming.filter((d) => d > 180).length).toBeGreaterThanOrEqual(10);
  });
});
