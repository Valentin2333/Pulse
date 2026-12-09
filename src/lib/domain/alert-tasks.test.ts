import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/as-of";
import { alertTaskDueDate, alertTaskTitle, openAlertTask } from "./alert-tasks";
import { makeAlert, makeTask, PID, PID2, TODAY, uid } from "./test-helpers";

const spend = makeAlert({ partnerId: PID, rule: "SPEND_DROP" });

describe("alertTaskTitle", () => {
  it("uses the stable rule name, not the alert's numbers", () => {
    expect(alertTaskTitle(spend, "Acme Pay")).toBe("Follow up: Spend drop · Acme Pay");
    expect(alertTaskTitle(makeAlert({ title: "Spend down 12%" }), "Acme Pay")).toBe(
      alertTaskTitle(spend, "Acme Pay"),
    );
    expect(alertTaskTitle(makeAlert({ rule: "NO_RECENT_CONTACT" }), "Beta")).toBe(
      "Follow up: No recent contact · Beta",
    );
  });

  it("stays within the 200-character task title limit", () => {
    expect(alertTaskTitle(spend, "x".repeat(300))).toHaveLength(200);
  });
});

describe("alertTaskDueDate", () => {
  it("is today for high, +2 days for med and +7 days for low severity", () => {
    expect(alertTaskDueDate(makeAlert({ severity: "high" }), TODAY)).toBe(TODAY);
    expect(alertTaskDueDate(makeAlert({ severity: "med" }), TODAY)).toBe(addDays(TODAY, 2));
    expect(alertTaskDueDate(makeAlert({ severity: "low" }), TODAY)).toBe(addDays(TODAY, 7));
  });
});

describe("openAlertTask", () => {
  const match = makeTask({
    id: uid(1, "5555"),
    source: "alert",
    title: alertTaskTitle(spend, "Acme Pay"),
  });

  it("finds the open alert task for the same partner and rule", () => {
    expect(openAlertTask(spend, [match])).toBe(match);
  });

  it("still matches after the partner is renamed", () => {
    const renamed = { ...match, title: alertTaskTitle(spend, "Acme Payments") };
    expect(openAlertTask(spend, [renamed])).toBe(renamed);
  });

  it("ignores done tasks, other sources, other partners and other rules", () => {
    const tasks = [
      { ...match, status: "done" as const },
      { ...match, source: "manual" as const },
      { ...match, partnerId: PID2 },
      { ...match, title: alertTaskTitle(makeAlert({ rule: "DECLINE_RATE" }), "Acme Pay") },
      { ...match, partnerId: null },
    ];
    expect(openAlertTask(spend, tasks)).toBeUndefined();
    expect(openAlertTask(spend, [])).toBeUndefined();
  });
});
