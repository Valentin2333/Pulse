import { describe, expect, it } from "vitest";
import { getFixtureRepository } from "@/lib/data/fixture";

describe("fixture repository", () => {
  it("returns sorted copies and stores added notes", async () => {
    const repo = getFixtureRepository();
    expect(repo).toBe(getFixtureRepository());

    const partners = await repo.listPartners();
    expect(partners).toHaveLength(12);
    const first = partners[0];
    if (first === undefined) throw new Error("no partners");
    first.name = "mutated";
    expect((await repo.getPartner(first.id))?.name).not.toBe("mutated");
    expect(await repo.getPartner("00000000-0000-4000-8000-000000000000")).toBeNull();

    const metrics = await repo.listDailyMetrics(first.id);
    expect(metrics).toHaveLength(365);
    expect(metrics.map((m) => m.date)).toEqual(metrics.map((m) => m.date).sort());

    const esc = await repo.listEscalations();
    expect(esc.map((e) => e.openedAt)).toEqual(
      esc
        .map((e) => e.openedAt)
        .sort()
        .reverse(),
    );

    const before = await repo.listNotes(first.id);
    const note = await repo.addNote(
      { partnerId: first.id, type: "call", body: "  Follow-up call booked.  " },
      null,
    );
    expect(note.body).toBe("Follow-up call booked.");
    const after = await repo.listNotes(first.id);
    expect(after).toHaveLength(before.length + 1);
    expect(after[0]?.id).toBe(note.id);

    await expect(
      repo.addNote({ partnerId: first.id, type: "call", body: "x" }, null),
    ).rejects.toThrow();

    const revenue = await repo.listRevenueMonthly(first.id);
    expect(revenue.map((r) => r.month)).toEqual(revenue.map((r) => r.month).sort());
  });
});
