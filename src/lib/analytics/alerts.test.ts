import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/as-of";
import type { DailyMetric, Escalation, Note } from "@/lib/types";
import { type AlertInput, computeAlerts } from "./alerts";
import { formatDay } from "./format";
import { ASOF, makeEscalation, makeNote, makePartner, PID, twoWindows } from "./test-helpers";
import type { Alert, AlertRule } from "./types";

interface Scenario {
  spend?: [number, number];
  declineRate?: number;
  renewalDays?: number;
  escalations?: Escalation[];
  notes?: Note[];
  metrics?: DailyMetric[];
}

/** Quiet defaults: flat spend, 2% declines, renewal in 200 days, a note 10 days ago. */
function input(s: Scenario = {}): AlertInput {
  const [prev, last] = s.spend ?? [100, 100];
  const declineRate = s.declineRate ?? 0.02;
  return {
    partner: makePartner({ renewalDate: addDays(ASOF, s.renewalDays ?? 200) }),
    metrics:
      s.metrics ??
      twoWindows(
        { cardSpendUsd: prev, transactions: 100, declineRate },
        { cardSpendUsd: last, transactions: 100, declineRate },
      ),
    escalations: s.escalations ?? [],
    notes: s.notes ?? [makeNote({ createdAt: `${addDays(ASOF, -10)}T09:00:00.000Z` })],
    asOf: ASOF,
  };
}

function only(s: Scenario, rule: AlertRule): Alert | undefined {
  return computeAlerts(input(s)).find((a) => a.rule === rule);
}

const noteDaysAgo = (days: number, id = "n") =>
  makeNote({ id, createdAt: `${addDays(ASOF, -days)}T12:00:00.000Z` });

describe("computeAlerts", () => {
  it("returns nothing for a quiet partner", () => {
    expect(computeAlerts(input())).toEqual([]);
  });

  describe("SPEND_DROP", () => {
    it("fires at exactly −30%", () => {
      const a = only({ spend: [100, 70] }, "SPEND_DROP");
      expect(a).toMatchObject({
        id: `${PID}:SPEND_DROP`,
        severity: "high",
        title: "Spend down 30%",
      });
    });

    it("does not fire just above −30%", () => {
      expect(only({ spend: [100, 71] }, "SPEND_DROP")).toBeUndefined();
    });

    it("explains the drop with numbers and evidence", () => {
      const a = only({ spend: [100_000, 59_000] }, "SPEND_DROP");
      expect(a?.title).toBe("Spend down 41%");
      expect(a?.message).toBe(
        "Card spend fell 41.0% to $1.8M in the last 30 days, from $3.0M in the previous 30 days.",
      );
      expect(a?.evidence).toMatchObject({ last30: 1_770_000, previous30: 3_000_000 });
      expect(a?.evidence.change).toBeCloseTo(-0.41);
    });

    it("does not fire without a previous-window baseline", () => {
      expect(only({ spend: [0, 0] }, "SPEND_DROP")).toBeUndefined();
    });
  });

  describe("DECLINE_RATE", () => {
    it("does not fire at exactly 5%", () => {
      expect(only({ declineRate: 0.05 }, "DECLINE_RATE")).toBeUndefined();
    });

    it("is med above 5% and up to 8%", () => {
      expect(only({ declineRate: 0.051 }, "DECLINE_RATE")?.severity).toBe("med");
      expect(only({ declineRate: 0.08 }, "DECLINE_RATE")?.severity).toBe("med");
    });

    it("is high above 8%", () => {
      const a = only({ declineRate: 0.092 }, "DECLINE_RATE");
      expect(a?.severity).toBe("high");
      expect(a?.title).toBe("Decline rate 9.2%");
      expect(a?.message).toBe(
        "9.2% of 3,000 transactions were declined in the last 30 days, above the 5.0% threshold.",
      );
      expect(a?.evidence).toMatchObject({ transactions30d: 3000, threshold: 0.05 });
    });

    it("does not fire without transactions", () => {
      expect(only({ metrics: [] }, "DECLINE_RATE")).toBeUndefined();
    });
  });

  describe("RENEWAL_WITH_ESCALATIONS", () => {
    const openLow = makeEscalation({ severity: "low" });

    it("fires at exactly 60 days with any open escalation", () => {
      const a = only({ renewalDays: 60, escalations: [openLow] }, "RENEWAL_WITH_ESCALATIONS");
      expect(a?.severity).toBe("high");
      expect(a?.title).toBe("Renewal in 60 days with 1 open escalation");
      expect(a?.evidence).toMatchObject({
        daysToRenewal: 60,
        openEscalations: 1,
        openHighSeverity: 0,
      });
    });

    it("fires on the renewal day itself", () => {
      const a = only({ renewalDays: 0, escalations: [openLow] }, "RENEWAL_WITH_ESCALATIONS");
      expect(a?.title).toBe("Renewal today with 1 open escalation");
    });

    it("does not fire at 61 days or after the renewal date", () => {
      expect(only({ renewalDays: 61, escalations: [openLow] }, "RENEWAL_WITH_ESCALATIONS")).toBe(
        undefined,
      );
      expect(only({ renewalDays: -1, escalations: [openLow] }, "RENEWAL_WITH_ESCALATIONS")).toBe(
        undefined,
      );
    });

    it("ignores resolved escalations", () => {
      const resolved = makeEscalation({ resolvedAt: "2026-11-15T00:00:00.000Z" });
      expect(
        only({ renewalDays: 30, escalations: [resolved] }, "RENEWAL_WITH_ESCALATIONS"),
      ).toBeUndefined();
    });

    it("counts open escalations in the message", () => {
      const a = only(
        { renewalDays: 42, escalations: [makeEscalation(), openLow] },
        "RENEWAL_WITH_ESCALATIONS",
      );
      expect(a?.message).toBe(
        `The contract renews in 42 days (${formatDay(addDays(ASOF, 42))}) while 2 escalations are still open, 1 of them high severity.`,
      );
    });
  });

  describe("NO_RECENT_CONTACT", () => {
    it("fires when there are no notes", () => {
      const a = only({ notes: [] }, "NO_RECENT_CONTACT");
      expect(a).toMatchObject({ severity: "low", title: "No contact logged" });
      expect(a?.evidence.lastContact).toBe("never");
    });

    it("does not fire at exactly 45 days", () => {
      expect(only({ notes: [noteDaysAgo(45)] }, "NO_RECENT_CONTACT")).toBeUndefined();
    });

    it("fires at 46 days", () => {
      const a = only({ notes: [noteDaysAgo(46)] }, "NO_RECENT_CONTACT");
      expect(a?.title).toBe("No contact in 46 days");
      expect(a?.evidence).toMatchObject({ daysSinceContact: 46, lastContact: "2026-10-15" });
    });

    it("uses the latest note regardless of order", () => {
      const notes = [noteDaysAgo(90, "a"), noteDaysAgo(5, "b"), noteDaysAgo(60, "c")];
      expect(only({ notes }, "NO_RECENT_CONTACT")).toBeUndefined();
    });

    it("treats notes dated after asOf as recent", () => {
      expect(only({ notes: [noteDaysAgo(-3)] }, "NO_RECENT_CONTACT")).toBeUndefined();
    });
  });

  it("sorts high → med → low with stable ids", () => {
    const alerts = computeAlerts(
      input({
        spend: [100, 50],
        declineRate: 0.06,
        renewalDays: 20,
        escalations: [makeEscalation()],
        notes: [],
      }),
    );
    expect(alerts.map((a) => [a.rule, a.severity])).toEqual([
      ["SPEND_DROP", "high"],
      ["RENEWAL_WITH_ESCALATIONS", "high"],
      ["DECLINE_RATE", "med"],
      ["NO_RECENT_CONTACT", "low"],
    ]);
    expect(alerts.map((a) => a.id)).toEqual(alerts.map((a) => `${PID}:${a.rule}`));
    for (const a of alerts) {
      expect(a.partnerId).toBe(PID);
      expect(a.message.endsWith(".")).toBe(true);
    }
  });
});

describe("alert wording", () => {
  it("formats dates and only mentions high severity when there is some", () => {
    const [alert] = computeAlerts({
      partner: makePartner({ renewalDate: addDays(ASOF, 20) }),
      metrics: twoWindows({ cardSpendUsd: 100 }, { cardSpendUsd: 100 }),
      escalations: [makeEscalation({ resolvedAt: null, severity: "med" })],
      notes: [makeNote({ createdAt: `${ASOF}T09:00:00.000Z` })],
      asOf: ASOF,
    });
    expect(alert?.message).toBe(
      `The contract renews in 20 days (${formatDay(addDays(ASOF, 20))}) while 1 escalation is still open.`,
    );
    expect(formatDay("2027-01-09")).toBe("9 Jan 2027");
  });
});
