import { describe, expect, it } from "vitest";
import type { HealthScore } from "@/lib/analytics";
import { addDays } from "@/lib/as-of";
import type { Partner, Renewal, Task } from "@/lib/types";
import { alertTaskTitle } from "./alert-tasks";
import { playbookProgress } from "./playbook";
import { acvPoints, buildDailyQueue, type QueueInput } from "./queue";
import {
  makeAlert,
  makeFullHealth,
  makePartner,
  makeRenewal,
  makeTask,
  PID,
  PID2,
  TODAY,
  uid,
} from "./test-helpers";

const strategic = makePartner({
  id: PID,
  name: "Acme Pay",
  tier: "strategic",
  annualContractValue: 360_000,
});
const scale = makePartner({
  id: PID2,
  name: "Beta Wallet",
  tier: "scale",
  annualContractValue: 40_000,
});

function input(overrides: Partial<QueueInput> = {}): QueueInput {
  return {
    today: TODAY,
    tasks: [],
    alerts: [],
    partners: [strategic, scale],
    renewals: [],
    playbook: new Map(),
    health: new Map(),
    ...overrides,
  };
}

const task = (n: number, overrides: Partial<Task> = {}) =>
  makeTask({ id: uid(n, "5555"), ...overrides });

describe("buildDailyQueue", () => {
  it("returns an empty queue for no work", () => {
    expect(buildDailyQueue(input())).toEqual([]);
  });

  it("classifies overdue, due-today and reminder tasks and skips future or done ones", () => {
    const tasks = [
      task(1, { dueDate: addDays(TODAY, -3) }),
      task(2, { dueDate: TODAY }),
      task(3, { dueDate: addDays(TODAY, 4), remindAt: `${TODAY}T08:00:00.000Z` }),
      task(4, { dueDate: addDays(TODAY, 4), remindAt: `${addDays(TODAY, 1)}T08:00:00.000Z` }),
      task(5, { dueDate: addDays(TODAY, 4) }),
      task(6, { dueDate: addDays(TODAY, -3), status: "done" }),
    ];
    const q = buildDailyQueue(input({ tasks }));
    const byId = new Map(q.map((i) => [i.id, i]));
    expect(q).toHaveLength(3);
    expect(byId.get(`task:${uid(1, "5555")}`)?.kind).toBe("task_overdue");
    expect(byId.get(`task:${uid(2, "5555")}`)?.kind).toBe("task_due");
    expect(byId.get(`task:${uid(3, "5555")}`)?.kind).toBe("reminder");
  });

  it("explains itself, e.g. overdue days, tier and ACV", () => {
    const q = buildDailyQueue(input({ tasks: [task(1, { dueDate: addDays(TODAY, -3) })] }));
    expect(q[0]?.reason).toBe("Overdue by 3 days · Strategic · $360K ACV");
    expect(q[0]).toMatchObject({
      taskId: uid(1, "5555"),
      alertId: null,
      partnerId: PID,
      severity: "med",
    });
  });

  it("prefers the renewal's current ACV over the partner's contract value", () => {
    const renewals: Renewal[] = [makeRenewal({ partnerId: PID, currentAcv: 1_600_000 })];
    const q = buildDailyQueue(input({ renewals, tasks: [task(1)] }));
    expect(q[0]?.reason).toContain("$1.6M ACV");
  });

  it("hides snoozed tasks until the snooze date", () => {
    const overdue = { dueDate: addDays(TODAY, -2) };
    const q = buildDailyQueue(
      input({
        tasks: [
          task(1, { ...overdue, snoozedUntil: addDays(TODAY, 1) }),
          task(2, { ...overdue, snoozedUntil: TODAY }),
          task(3, { ...overdue, snoozedUntil: addDays(TODAY, -1) }),
        ],
      }),
    );
    expect(q.map((i) => i.taskId).sort()).toEqual([uid(2, "5555"), uid(3, "5555")]);
  });

  it("caps overdue urgency so a very old task doesn't dominate forever", () => {
    const q = buildDailyQueue(
      input({
        tasks: [
          task(1, { dueDate: addDays(TODAY, -14) }),
          task(2, { dueDate: addDays(TODAY, -200) }),
        ],
      }),
    );
    expect(q[0]?.score).toBe(q[1]?.score);
  });

  it("ranks strategic over scale, overdue over due today, and high priority due today first", () => {
    const tasks = [
      task(1, { partnerId: PID2, dueDate: TODAY }),
      task(2, { partnerId: PID, dueDate: TODAY }),
      task(3, { partnerId: PID, dueDate: TODAY, priority: "high" }),
      task(4, { partnerId: PID, dueDate: addDays(TODAY, -1) }),
    ];
    const ids = buildDailyQueue(input({ tasks })).map((i) => i.taskId);
    expect(ids).toEqual([uid(3, "5555"), uid(4, "5555"), uid(2, "5555"), uid(1, "5555")]);
  });

  it("breaks score ties by due date, then id", () => {
    const tasks = [
      task(2, { partnerId: null, dueDate: addDays(TODAY, 3), remindAt: `${TODAY}T08:00:00.000Z` }),
      task(1, { partnerId: null, dueDate: addDays(TODAY, 2), remindAt: `${TODAY}T08:00:00.000Z` }),
    ];
    const q = buildDailyQueue(input({ tasks }));
    expect(q[0]?.score).toBe(q[1]?.score);
    expect(q.map((i) => i.taskId)).toEqual([uid(1, "5555"), uid(2, "5555")]);
  });

  it("handles tasks without an account", () => {
    const q = buildDailyQueue(input({ tasks: [task(1, { partnerId: null })] }));
    expect(q[0]).toMatchObject({ partnerId: null, reason: "Due today" });
  });

  it("adds health to the reason and score for red accounts", () => {
    const health = new Map<string, HealthScore>([[PID, makeFullHealth(31)]]);
    const plain = buildDailyQueue(input({ tasks: [task(1)] }))[0];
    const red = buildDailyQueue(input({ tasks: [task(1)], health }))[0];
    expect(red?.reason).toContain("Health 31");
    expect((red?.score ?? 0) - (plain?.score ?? 0)).toBe(5);
  });

  it("includes alerts unless an open follow-up task exists for that alert", () => {
    const alerts = [makeAlert({ partnerId: PID }), makeAlert({ partnerId: PID2, severity: "med" })];
    const q = buildDailyQueue(input({ alerts }));
    expect(q.map((i) => i.id)).toEqual([`alert:${PID}:SPEND_DROP`, `alert:${PID2}:SPEND_DROP`]);
    expect(q[0]?.title).toBe("Spend down 41% · Acme Pay");
    expect(q[0]?.reason).toContain("High-severity alert");

    const followUp = task(1, {
      source: "alert",
      title: alertTaskTitle(makeAlert(), "Acme Pay"),
      dueDate: addDays(TODAY, 5),
    });
    const covered = buildDailyQueue(input({ alerts, tasks: [followUp] }));
    expect(covered.map((i) => i.alertId)).toEqual([`${PID2}:SPEND_DROP`]);

    // A teammate's follow-up covers the alert too.
    const teammates = buildDailyQueue(input({ alerts, tasks: [], alertTasks: [followUp] }));
    expect(teammates.map((i) => i.alertId)).toEqual([`${PID2}:SPEND_DROP`]);

    // Only a follow-up for the same rule counts.
    const otherRule = { ...followUp, title: alertTaskTitle({ rule: "DECLINE_RATE" }, "Acme Pay") };
    expect(buildDailyQueue(input({ alerts, alertTasks: [otherRule] }))).toHaveLength(2);
    const doneTask = { ...followUp, status: "done" as const };
    expect(buildDailyQueue(input({ alerts, tasks: [doneTask] }))).toHaveLength(2);
    const manualTask = { ...followUp, source: "manual" as const };
    expect(
      buildDailyQueue(input({ alerts, tasks: [manualTask] })).filter((i) => i.kind === "alert"),
    ).toHaveLength(2);
  });

  it("de-duplicates repeated tasks and alerts", () => {
    const q = buildDailyQueue(
      input({ tasks: [task(1), task(1)], alerts: [makeAlert(), makeAlert()] }),
    );
    expect(q).toHaveLength(2);
  });

  it("adds playbook milestones due within 7 days or overdue that have no task", () => {
    const renewal = makeRenewal({ partnerId: PID, renewalDate: addDays(TODAY, 65) }); // T-60 in 5 days, T-90 overdue
    const playbook = new Map([[PID, playbookProgress(renewal, [], TODAY)]]);
    const q = buildDailyQueue(input({ playbook, renewals: [renewal] }));
    // T-120 and T-90 tie on capped overdue urgency; the earlier due date wins.
    expect(q.map((i) => i.id)).toEqual([
      `playbook:${PID}:T-120`,
      `playbook:${PID}:T-90`,
      `playbook:${PID}:T-60`,
    ]);
    const t60 = q.find((i) => i.id.endsWith("T-60"));
    expect(t60).toMatchObject({
      kind: "renewal_milestone",
      severity: "high",
      dueDate: addDays(TODAY, 5),
    });
    expect(t60?.title).toBe("Send renewal proposal · Acme Pay");
    expect(t60?.reason).toContain("T-60 milestone in 5 days");
  });

  it("skips milestones further out than 7 days, with a task, or for churned partners", () => {
    const far = makeRenewal({ partnerId: PID, renewalDate: addDays(TODAY, 128) });
    expect(
      buildDailyQueue(input({ playbook: new Map([[PID, playbookProgress(far, [], TODAY)]]) })),
    ).toEqual([]);
    const near = makeRenewal({ partnerId: PID, renewalDate: addDays(TODAY, 127) });
    expect(
      buildDailyQueue(input({ playbook: new Map([[PID, playbookProgress(near, [], TODAY)]]) })),
    ).toHaveLength(1);
    const churned: Partner[] = [makePartner({ status: "churned" })];
    expect(
      buildDailyQueue(
        input({ partners: churned, playbook: new Map([[PID, playbookProgress(near, [], TODAY)]]) }),
      ),
    ).toEqual([]);
  });
});

describe("acvPoints", () => {
  it("is log-scaled, zero for no ACV and capped at 15", () => {
    expect(acvPoints(0)).toBe(0);
    expect(acvPoints(360_000)).toBeGreaterThan(acvPoints(50_000));
    expect(acvPoints(1_600_000) - acvPoints(360_000)).toBeLessThan(
      acvPoints(360_000) - acvPoints(0),
    );
    expect(acvPoints(1e12)).toBe(15);
  });
});
