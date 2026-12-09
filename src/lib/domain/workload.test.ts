import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/as-of";
import {
  makeAlert,
  makeFullHealth,
  makeMember,
  makePartner,
  makeRenewal,
  makeSummary,
  makeTask,
  OWNER_ID,
  OWNER2_ID,
  PID,
  PID2,
  TODAY,
  uid,
} from "./test-helpers";
import { isAtRisk, teamWorkload } from "./workload";

const maya = makeMember();
const sam = makeMember({ id: OWNER2_ID, name: "Sam Okafor" });
const lead = makeMember({ id: uid(9, "aaaa"), role: "lead" });

describe("teamWorkload", () => {
  const summaries = [
    makeSummary({
      partner: makePartner({ id: PID, annualContractValue: 300_000 }),
      health: makeFullHealth(30),
      alerts: [makeAlert(), makeAlert({ rule: "DECLINE_RATE" })],
    }),
    makeSummary({ partner: makePartner({ id: PID2, annualContractValue: 100_000 }) }),
    makeSummary({
      partner: makePartner({ id: uid(3), annualContractValue: 999_000, status: "churned" }),
      health: makeFullHealth(10),
    }),
    makeSummary({
      partner: makePartner({ id: uid(4), ownerId: OWNER2_ID, annualContractValue: 50_000 }),
      risk: "high",
    }),
  ];
  const renewals = [
    makeRenewal({
      id: uid(1, "7777"),
      partnerId: PID,
      renewalDate: addDays(TODAY, 90),
      currentAcv: 310_000,
    }),
    makeRenewal({
      id: uid(2, "7777"),
      partnerId: PID2,
      renewalDate: addDays(TODAY, 91),
      forecast: "at_risk",
    }),
    makeRenewal({ id: uid(3, "7777"), partnerId: uid(3), renewalDate: addDays(TODAY, 10) }),
    makeRenewal({
      id: uid(4, "7777"),
      partnerId: uid(4),
      renewalDate: addDays(TODAY, 5),
      stage: "closed_won",
    }),
  ];
  const tasks = [
    makeTask({ id: uid(1, "5555"), dueDate: addDays(TODAY, -1) }),
    makeTask({ id: uid(2, "5555"), dueDate: TODAY }),
    makeTask({ id: uid(3, "5555"), dueDate: addDays(TODAY, -5), status: "done" }),
    makeTask({ id: uid(4, "5555"), ownerId: OWNER2_ID, dueDate: addDays(TODAY, 3) }),
  ];

  it("aggregates each member's book, risk, tasks, renewals and alerts", () => {
    const [m, s, l] = teamWorkload([maya, sam, lead], summaries, tasks, renewals, TODAY);
    expect(m).toEqual({
      memberId: OWNER_ID,
      accounts: 2,
      bookAcv: 400_000,
      atRiskAcv: 400_000, // red health + at-risk forecast
      redAccounts: 1,
      openTasks: 2,
      overdueTasks: 1,
      renewals90d: 1,
      renewals90dAcv: 310_000,
      activeAlerts: 2,
    });
    expect(s).toMatchObject({
      accounts: 1,
      bookAcv: 50_000,
      atRiskAcv: 50_000,
      openTasks: 1,
      overdueTasks: 0,
      renewals90d: 0,
    });
    expect(l).toMatchObject({ accounts: 0, bookAcv: 0, openTasks: 0, renewals90d: 0 });
  });

  it("keeps the order of members and handles empty input", () => {
    expect(teamWorkload([sam, maya], [], [], [], TODAY).map((w) => w.memberId)).toEqual([
      OWNER2_ID,
      OWNER_ID,
    ]);
    expect(teamWorkload([], summaries, tasks, renewals, TODAY)).toEqual([]);
  });

  it("falls back to the summary's renewal when the list has none", () => {
    const s = makeSummary({
      renewal: makeRenewal({ renewalDate: addDays(TODAY, 30), currentAcv: 7 }),
    });
    expect(teamWorkload([maya], [s], [], [], TODAY)[0]).toMatchObject({
      renewals90d: 1,
      renewals90dAcv: 7,
    });
  });
});

describe("isAtRisk", () => {
  it("ignores an at-risk forecast once the renewal is won", () => {
    const s = makeSummary();
    expect(isAtRisk(s, makeRenewal({ forecast: "at_risk" }))).toBe(true);
    expect(isAtRisk(s, makeRenewal({ forecast: "at_risk", stage: "closed_won" }))).toBe(false);
    expect(isAtRisk(s, null)).toBe(false);
  });
});
