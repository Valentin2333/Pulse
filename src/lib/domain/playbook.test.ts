import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/as-of";
import { duePlaybookTasks, playbookKey, playbookProgress, RENEWAL_PLAYBOOK } from "./playbook";
import { makePartner, makeRenewal, makeTask, OWNER_ID, PID, TODAY, uid } from "./test-helpers";

const step = (key: string) => {
  const s = RENEWAL_PLAYBOOK.find((x) => x.key === key);
  if (s === undefined) throw new Error(key);
  return s;
};

/** Renewal `days` days after TODAY. */
const renewalIn = (days: number, overrides = {}) =>
  makeRenewal({ renewalDate: addDays(TODAY, days), ...overrides });

const taskFor = (renewalDate: string, key: string, overrides = {}) =>
  makeTask({
    id: uid(Number(key.slice(2)), "5151"),
    playbookKey: playbookKey(renewalDate, step(key)),
    source: "playbook",
    ...overrides,
  });

describe("RENEWAL_PLAYBOOK", () => {
  it("has five steps from T-120 to T-14 in order", () => {
    expect(RENEWAL_PLAYBOOK.map((s) => s.key)).toEqual(["T-120", "T-90", "T-60", "T-30", "T-14"]);
    expect(RENEWAL_PLAYBOOK.map((s) => s.daysBefore)).toEqual([120, 90, 60, 30, 14]);
  });

  it("marks the commercial steps high priority and describes what done looks like", () => {
    expect(step("T-60").priority).toBe("high");
    expect(step("T-30").priority).toBe("high");
    expect(step("T-14").priority).toBe("high");
    expect(step("T-120").priority).not.toBe("high");
    for (const s of RENEWAL_PLAYBOOK) expect(s.description.length).toBeGreaterThan(60);
  });
});

describe("playbookKey", () => {
  it("is unique per renewal date and step, and fits the 60-char column", () => {
    const key = playbookKey("2027-03-30", step("T-90"));
    expect(key).toBe("2027-03-30:T-90");
    expect(key.length).toBeLessThanOrEqual(60);
    expect(playbookKey("2028-03-30", step("T-90"))).not.toBe(key);
  });
});

describe("playbookProgress", () => {
  it("computes due dates from the renewal date", () => {
    const r = renewalIn(200);
    const p = playbookProgress(r, [], TODAY);
    expect(p.map((x) => x.dueDate)).toEqual([
      addDays(r.renewalDate, -120),
      addDays(r.renewalDate, -90),
      addDays(r.renewalDate, -60),
      addDays(r.renewalDate, -30),
      addDays(r.renewalDate, -14),
    ]);
    expect(p.every((x) => x.state === "upcoming" && x.taskId === null)).toBe(true);
  });

  it("marks past steps without a task overdue and today's step upcoming", () => {
    const r = renewalIn(90); // T-90 due today, T-120 30 days ago
    const states = playbookProgress(r, [], TODAY).map((x) => x.state);
    expect(states).toEqual(["overdue", "upcoming", "upcoming", "upcoming", "upcoming"]);
  });

  it("uses task status: done, open, and overdue by the task's own due date", () => {
    const r = renewalIn(70);
    const tasks = [
      taskFor(r.renewalDate, "T-120", { status: "done" }),
      taskFor(r.renewalDate, "T-90", { dueDate: addDays(TODAY, -1) }),
      taskFor(r.renewalDate, "T-60", { dueDate: addDays(TODAY, 10) }),
    ];
    const p = playbookProgress(r, tasks, TODAY);
    expect(p.map((x) => x.state)).toEqual(["done", "overdue", "open", "upcoming", "upcoming"]);
    expect(p[0]?.taskId).toBe(tasks[0]?.id);
    expect(p[2]?.taskId).toBe(tasks[2]?.id);
  });

  it("prefers a done task over an open duplicate", () => {
    const r = renewalIn(100);
    const tasks = [
      taskFor(r.renewalDate, "T-120", { id: uid(1, "9999") }),
      taskFor(r.renewalDate, "T-120", { id: uid(2, "9999"), status: "done" }),
    ];
    expect(playbookProgress(r, tasks, TODAY)[0]).toMatchObject({
      state: "done",
      taskId: uid(2, "9999"),
    });
  });

  it("ignores tasks from another partner or another renewal cycle", () => {
    const r = renewalIn(100);
    const tasks = [
      taskFor(r.renewalDate, "T-120", { partnerId: uid(9), status: "done" }),
      taskFor(addDays(r.renewalDate, -365), "T-120", { status: "done" }),
    ];
    expect(playbookProgress(r, tasks, TODAY)[0]?.state).toBe("overdue");
  });

  it("marks remaining steps not_needed once the renewal is closed, keeping done steps", () => {
    for (const stage of ["closed_won", "closed_lost"] as const) {
      const r = renewalIn(40, { stage });
      const tasks = [taskFor(r.renewalDate, "T-120", { status: "done" })];
      const states = playbookProgress(r, tasks, TODAY).map((x) => x.state);
      expect(states).toEqual(["done", "not_needed", "not_needed", "not_needed", "not_needed"]);
    }
  });

  it("marks steps due before the contract start not_needed", () => {
    const r = renewalIn(100);
    const p = playbookProgress(r, [], TODAY, addDays(r.renewalDate, -100));
    expect(p.map((x) => x.state)).toEqual([
      "not_needed",
      "upcoming",
      "upcoming",
      "upcoming",
      "upcoming",
    ]);
  });
});

describe("duePlaybookTasks", () => {
  const partner = makePartner({ name: "Acme Pay", contractStart: "2024-01-01" });

  it("creates the task for a step due within the lead window", () => {
    const r = renewalIn(125); // T-120 due in 5 days
    const tasks = duePlaybookTasks(partner, r, [], TODAY);
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({
      partnerId: PID,
      ownerId: OWNER_ID,
      title: "Renewal kickoff: internal account review · Acme Pay",
      dueDate: addDays(TODAY, 5),
      priority: "med",
      source: "playbook",
      playbookKey: `${r.renewalDate}:T-120`,
      remindAt: null,
    });
    expect(tasks[0]?.description).toContain("Renewal date:");
  });

  it("respects leadDays at the boundary", () => {
    const r = renewalIn(127); // T-120 due in exactly 7 days
    expect(duePlaybookTasks(partner, r, [], TODAY)).toHaveLength(1);
    expect(duePlaybookTasks(partner, r, [], TODAY, 6)).toHaveLength(0);
    expect(duePlaybookTasks(partner, renewalIn(128), [], TODAY)).toHaveLength(0);
  });

  it("dates a late step today and says how late it is", () => {
    const r = renewalIn(85); // T-90 due 5 days ago, T-120 superseded
    const tasks = duePlaybookTasks(partner, r, [], TODAY);
    expect(tasks.map((t) => t.playbookKey)).toEqual([`${r.renewalDate}:T-90`]);
    expect(tasks[0]?.dueDate).toBe(TODAY);
    expect(tasks[0]?.description).toContain("5 days late");
  });

  it("skips missed steps superseded by a later due step", () => {
    const r = renewalIn(25); // T-120/T-90/T-60/T-30 all past; T-14 due in 11 days
    const keys = duePlaybookTasks(partner, r, [], TODAY).map((t) => t.playbookKey);
    expect(keys).toEqual([`${r.renewalDate}:T-30`]);
  });

  it("does not duplicate steps that already have a task (open or done)", () => {
    const r = renewalIn(125);
    const existing = [taskFor(r.renewalDate, "T-120")];
    expect(duePlaybookTasks(partner, r, existing, TODAY)).toEqual([]);
    const done = [taskFor(r.renewalDate, "T-120", { status: "done" })];
    expect(duePlaybookTasks(partner, r, done, TODAY)).toEqual([]);
  });

  it("creates nothing for churned partners or closed renewals", () => {
    const r = renewalIn(85);
    expect(duePlaybookTasks(makePartner({ status: "churned" }), r, [], TODAY)).toEqual([]);
    expect(duePlaybookTasks(partner, renewalIn(85, { stage: "closed_won" }), [], TODAY)).toEqual(
      [],
    );
    expect(duePlaybookTasks(partner, renewalIn(85, { stage: "closed_lost" }), [], TODAY)).toEqual(
      [],
    );
  });

  it("creates nothing for steps before a recent contract start", () => {
    const r = renewalIn(85);
    const fresh = makePartner({ contractStart: addDays(TODAY, -2) }); // T-90 was before start
    expect(duePlaybookTasks(fresh, r, [], TODAY)).toEqual([]);
  });

  it("uses the playbook priority for commercial steps", () => {
    const r = renewalIn(62);
    const [task] = duePlaybookTasks(partner, r, [], TODAY);
    expect(task?.playbookKey).toBe(`${r.renewalDate}:T-60`);
    expect(task?.priority).toBe("high");
  });
});
