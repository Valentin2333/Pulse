import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/as-of";
import { stakeholderGaps } from "./stakeholders";
import { makeContact, TODAY, uid } from "./test-helpers";

const ago = (days: number) => `${addDays(TODAY, -days)}T10:00:00.000Z`;
const contact = (n: number, overrides = {}) => makeContact({ id: uid(n, "cccc"), ...overrides });

const wellCovered = [
  contact(1, { role: "champion", lastContactedAt: ago(10) }),
  contact(2, { role: "exec_sponsor", lastContactedAt: ago(40) }),
  contact(3, { role: "finance", lastContactedAt: ago(80), sentiment: "neutral" }),
];

describe("stakeholderGaps", () => {
  it("finds no gaps for a well-covered account", () => {
    expect(stakeholderGaps(wellCovered, TODAY, "strategic")).toEqual([]);
  });

  it("reports everything for an account with no contacts", () => {
    const kinds = stakeholderGaps([], TODAY, "core").map((g) => g.kind);
    expect(kinds.sort()).toEqual(["no_champion", "no_exec_sponsor", "single_threaded"]);
  });

  it("scales exec sponsor severity by tier", () => {
    const noExec = wellCovered
      .filter((c) => c.role !== "exec_sponsor")
      .concat(contact(4, { role: "technical", lastContactedAt: ago(5) }));
    const sev = (tier: "strategic" | "core" | "scale") =>
      stakeholderGaps(noExec, TODAY, tier).find((g) => g.kind === "no_exec_sponsor")?.severity;
    expect(sev("strategic")).toBe("high");
    expect(sev("core")).toBe("med");
    expect(sev("scale")).toBe("low");
  });

  it("flags single-threaded at ≤ 1 contact reached in 90 days (boundary inclusive)", () => {
    const two = [
      contact(1, { lastContactedAt: ago(90) }),
      contact(2, { role: "exec_sponsor", lastContactedAt: ago(1) }),
    ];
    expect(stakeholderGaps(two, TODAY, "core").map((g) => g.kind)).not.toContain("single_threaded");
    const one = [
      contact(1, { lastContactedAt: ago(91) }),
      contact(2, { role: "exec_sponsor", lastContactedAt: ago(1) }),
    ];
    const gap = stakeholderGaps(one, TODAY, "core").find((g) => g.kind === "single_threaded");
    expect(gap?.contactId).toBe(uid(2, "cccc"));
    expect(gap?.message).toContain("Jordan Reyes");
  });

  it("flags a cold champion after 60 days, only when no champion is warm", () => {
    const at = (days: number) => [
      contact(1, { role: "champion", lastContactedAt: ago(days) }),
      ...wellCovered.slice(1),
      contact(5, { role: "technical", lastContactedAt: ago(3) }),
    ];
    expect(stakeholderGaps(at(60), TODAY, "core")).toEqual([]);
    const cold = stakeholderGaps(at(61), TODAY, "core");
    expect(cold).toEqual([
      expect.objectContaining({
        kind: "champion_cold",
        severity: "med",
        contactId: uid(1, "cccc"),
      }),
    ]);
    expect(cold[0]?.message).toContain("61 days");

    const twoChampions = [...at(61), contact(6, { role: "champion", lastContactedAt: ago(5) })];
    expect(stakeholderGaps(twoChampions, TODAY, "core")).toEqual([]);
  });

  it("treats a never-contacted champion as cold", () => {
    const list = [
      contact(1, { role: "champion", lastContactedAt: null }),
      ...wellCovered.slice(1),
      contact(5, { role: "technical", lastContactedAt: ago(3) }),
    ];
    const gap = stakeholderGaps(list, TODAY, "core").find((g) => g.kind === "champion_cold");
    expect(gap?.message).toContain("never been contacted");
  });

  it("flags negative contacts, high for key roles, and sorts high first", () => {
    const list = [
      ...wellCovered,
      contact(7, {
        role: "technical",
        sentiment: "negative",
        name: "Tech Person",
        lastContactedAt: ago(2),
      }),
      contact(8, {
        role: "decision_maker",
        sentiment: "negative",
        name: "Decider",
        lastContactedAt: ago(2),
      }),
    ];
    const gaps = stakeholderGaps(list, TODAY, "scale");
    expect(gaps.map((g) => [g.kind, g.severity, g.contactId])).toEqual([
      ["negative_sentiment", "high", uid(8, "cccc")],
      ["negative_sentiment", "med", uid(7, "cccc")],
    ]);
    expect(gaps[0]?.message).toContain("Decider (Decision maker)");
  });
});
