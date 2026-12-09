import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/as-of";
import { computeForecast, expectedAcvOf } from "./forecast";
import { makePartner, makeRenewal, PID, PID2, TODAY, uid } from "./test-helpers";

const partners = [makePartner(), makePartner({ id: PID2, name: "Beta Wallet" })];

describe("computeForecast", () => {
  it("returns zeroed buckets for no renewals", () => {
    const f = computeForecast([], partners, TODAY);
    expect(f.windowDays).toBe(120);
    expect(f.total).toEqual({ count: 0, acv: 0 });
    expect(f.expectedAcv).toBe(0);
    expect(f.expectedRenewalRate).toBe(0);
    expect(f.upliftAcv).toBe(0);
    expect(Object.keys(f.byCategory)).toEqual(["commit", "best_case", "at_risk", "omitted"]);
    expect(Object.keys(f.byStage)).toHaveLength(7);
  });

  it("weights commit 100%, best case 50%, at risk and omitted 0%", () => {
    const renewals = [
      makeRenewal({
        id: uid(1),
        forecast: "commit",
        currentAcv: 100,
        renewalDate: addDays(TODAY, 10),
      }),
      makeRenewal({
        id: uid(2),
        forecast: "best_case",
        currentAcv: 200,
        renewalDate: addDays(TODAY, 20),
      }),
      makeRenewal({
        id: uid(3),
        forecast: "at_risk",
        currentAcv: 300,
        renewalDate: addDays(TODAY, 30),
      }),
      makeRenewal({
        id: uid(4),
        forecast: "omitted",
        currentAcv: 400,
        renewalDate: addDays(TODAY, 40),
      }),
    ];
    const f = computeForecast(renewals, partners, TODAY);
    expect(f.total).toEqual({ count: 4, acv: 1000 });
    expect(f.expectedAcv).toBe(200);
    expect(f.expectedRenewalRate).toBeCloseTo(0.2);
    expect(f.byCategory.best_case).toEqual({ count: 1, acv: 200 });
    expect(f.byStage.not_started).toEqual({ count: 4, acv: 1000 });
  });

  it("counts closed won at 100% and closed lost at 0% but keeps both in the total", () => {
    const renewals = [
      makeRenewal({
        id: uid(1),
        stage: "closed_won",
        forecast: "omitted",
        currentAcv: 100,
        renewalDate: addDays(TODAY, 5),
      }),
      makeRenewal({
        id: uid(2),
        stage: "closed_lost",
        forecast: "commit",
        currentAcv: 50,
        proposedAcv: 80,
        renewalDate: addDays(TODAY, 5),
      }),
    ];
    const f = computeForecast(renewals, partners, TODAY);
    expect(f.total).toEqual({ count: 2, acv: 150 });
    expect(f.expectedAcv).toBe(100);
    expect(f.byStage.closed_lost).toEqual({ count: 1, acv: 50 });
    expect(f.upliftAcv).toBe(0);
  });

  it("includes both window boundaries and excludes dates outside", () => {
    const renewals = [
      makeRenewal({ id: uid(1), renewalDate: TODAY, currentAcv: 1 }),
      makeRenewal({ id: uid(2), renewalDate: addDays(TODAY, 120), currentAcv: 2 }),
      makeRenewal({ id: uid(3), renewalDate: addDays(TODAY, -1), currentAcv: 4 }),
      makeRenewal({ id: uid(4), renewalDate: addDays(TODAY, 121), currentAcv: 8 }),
    ];
    expect(computeForecast(renewals, partners, TODAY).total).toEqual({ count: 2, acv: 3 });
    expect(computeForecast(renewals, partners, TODAY, 121).total.acv).toBe(11);
  });

  it("excludes churned partners", () => {
    const churned = [makePartner({ status: "churned" })];
    const renewals = [makeRenewal({ partnerId: PID, renewalDate: addDays(TODAY, 3) })];
    expect(computeForecast(renewals, churned, TODAY).total.count).toBe(0);
  });

  it("sums uplift across renewals with a proposal (negative uplift included)", () => {
    const renewals = [
      makeRenewal({
        id: uid(1),
        currentAcv: 100,
        proposedAcv: 150,
        renewalDate: addDays(TODAY, 3),
      }),
      makeRenewal({ id: uid(2), currentAcv: 100, proposedAcv: 90, renewalDate: addDays(TODAY, 3) }),
      makeRenewal({
        id: uid(3),
        currentAcv: 100,
        proposedAcv: null,
        renewalDate: addDays(TODAY, 3),
      }),
    ];
    expect(computeForecast(renewals, partners, TODAY).upliftAcv).toBe(40);
  });
});

describe("expectedAcvOf", () => {
  it("follows stage before category", () => {
    expect(
      expectedAcvOf(makeRenewal({ currentAcv: 10, stage: "closed_won", forecast: "at_risk" })),
    ).toBe(10);
    expect(
      expectedAcvOf(makeRenewal({ currentAcv: 10, stage: "closed_lost", forecast: "commit" })),
    ).toBe(0);
    expect(expectedAcvOf(makeRenewal({ currentAcv: 10, forecast: "best_case" }))).toBe(5);
  });
});
