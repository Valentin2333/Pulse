import { beforeEach, describe, expect, it } from "vitest";
import { AS_OF } from "@/lib/as-of";
import { createFixtureRepository, getFixtureRepository } from "@/lib/data/fixture";
import type { PartnerRepository } from "@/lib/data/repository";
import type { DailyMetric, NewTask, Task } from "@/lib/types";
import { DEFAULT_SEED, generateDataset } from "./generate";

const dataset = generateDataset(DEFAULT_SEED);
const MISSING = "00000000-0000-4000-8000-000000000000";
const PRIORITY: Record<Task["priority"], number> = { high: 0, med: 1, low: 2 };

let repo: PartnerRepository;
beforeEach(() => {
  repo = createFixtureRepository(dataset);
});

const isSorted = <T>(rows: T[], cmp: (a: T, b: T) => number) =>
  rows.every((row, i) => i === 0 || cmp(rows[i - 1] as T, row) <= 0);

async function firstPartner() {
  const p = (await repo.listPartners())[0];
  if (p === undefined) throw new Error("no partners");
  return p;
}
async function maya() {
  const m = (await repo.listTeam()).find((x) => x.name === "Maya Lindqvist");
  if (m === undefined) throw new Error("no Maya");
  return m;
}
const today = (iso: string) => iso.slice(0, 10) === AS_OF;

describe("fixture repository: reads", () => {
  it("is a lazily created singleton", () => {
    expect(getFixtureRepository()).toBe(getFixtureRepository());
  });

  it("does not mutate the source dataset", async () => {
    const p = await firstPartner();
    await repo.addNote(
      { partnerId: p.id, type: "call", subject: null, body: "Hello there", contactId: null },
      null,
    );
    expect(dataset.notes.length).toBe(generateDataset(DEFAULT_SEED).notes.length);
  });

  it("respects the documented sort orders", async () => {
    const names = (rows: { name: string }[]) =>
      isSorted(rows, (a, b) => a.name.localeCompare(b.name));
    expect(names(await repo.listTeam())).toBe(true);
    expect(names(await repo.listPartners())).toBe(true);
    expect(names(await repo.listConnectors())).toBe(true);
    expect(
      isSorted(
        await repo.listDailyMetrics(),
        (a, b) => a.date.localeCompare(b.date) || a.partnerId.localeCompare(b.partnerId),
      ),
    ).toBe(true);
    expect(
      isSorted(await repo.listEscalations(), (a, b) => b.openedAt.localeCompare(a.openedAt)),
    ).toBe(true);
    expect(isSorted(await repo.listNotes(), (a, b) => b.createdAt.localeCompare(a.createdAt))).toBe(
      true,
    );
    expect(
      isSorted(await repo.listRevenueMonthly(), (a, b) => a.month.localeCompare(b.month)),
    ).toBe(true);
    expect(
      isSorted(
        await repo.listContacts(),
        (a, b) =>
          a.partnerId.localeCompare(b.partnerId) ||
          Number(b.isPrimary) - Number(a.isPrimary) ||
          a.name.localeCompare(b.name),
      ),
    ).toBe(true);
    expect(
      isSorted(await repo.listRenewals(), (a, b) => a.renewalDate.localeCompare(b.renewalDate)),
    ).toBe(true);
    expect(
      isSorted(
        await repo.listTasks(),
        (a, b) =>
          a.dueDate.localeCompare(b.dueDate) ||
          PRIORITY[a.priority] - PRIORITY[b.priority] ||
          a.createdAt.localeCompare(b.createdAt),
      ),
    ).toBe(true);
    expect(
      isSorted(await repo.listImportJobs(), (a, b) => b.createdAt.localeCompare(a.createdAt)),
    ).toBe(true);
  });

  it("filters metrics, tasks and per-partner lists", async () => {
    const p = await firstPartner();
    expect(await repo.listDailyMetrics({ partnerId: p.id })).toHaveLength(365);
    const recent = await repo.listDailyMetrics({ partnerId: p.id, from: "2026-11-01" });
    expect(recent).toHaveLength(30);
    expect((await repo.listDailyMetrics({ from: AS_OF })).length).toBe(60);
    const m = await maya();
    const open = await repo.listTasks({ ownerId: m.id, status: "open" });
    expect(open.length).toBeGreaterThan(0);
    for (const t of open) expect([t.ownerId, t.status]).toEqual([m.id, "open"]);
    for (const c of await repo.listContacts(p.id)) expect(c.partnerId).toBe(p.id);
    expect((await repo.getRenewal(p.id))?.partnerId).toBe(p.id);
    expect(await repo.getRenewal(MISSING)).toBeNull();
    expect(await repo.getPartner(MISSING)).toBeNull();
  });

  it("returns copies, never store references", async () => {
    const p = await firstPartner();
    p.name = "mutated";
    p.markets.push("APAC");
    const again = await repo.getPartner(p.id);
    expect(again?.name).not.toBe("mutated");
    const [job] = await repo.listImportJobs();
    job?.errors.push({ row: 1, field: null, message: "x" });
    const [jobAgain] = await repo.listImportJobs();
    expect(jobAgain?.errors.length).toBe((job?.errors.length ?? 1) - 1);
    const [task] = await repo.listTasks();
    if (task === undefined) throw new Error("no tasks");
    task.title = "mutated";
    expect((await repo.listTasks()).find((t) => t.id === task.id)?.title).not.toBe("mutated");
  });
});

describe("fixture repository: writes", () => {
  it("adds notes with demo-time stamps and validates input", async () => {
    const p = await firstPartner();
    const m = await maya();
    const contact = (await repo.listContacts(p.id))[0];
    const note = await repo.addNote(
      {
        partnerId: p.id,
        type: "meeting",
        subject: "QBR prep",
        body: "  Follow-up call booked.  ",
        contactId: contact?.id ?? null,
      },
      m.id,
    );
    expect(note.body).toBe("Follow-up call booked.");
    expect(today(note.createdAt)).toBe(true);
    expect(note.authorId).toBe(m.id);
    expect((await repo.listNotes(p.id))[0]?.id).toBe(note.id);
    await expect(
      repo.addNote(
        { partnerId: p.id, type: "call", subject: null, body: "x", contactId: null },
        null,
      ),
    ).rejects.toThrow();
    await expect(
      repo.addNote(
        { partnerId: MISSING, type: "call", subject: null, body: "Hello there", contactId: null },
        null,
      ),
    ).rejects.toThrow(/Unknown partner/);
  });

  it("upserts daily metrics by (partnerId, date)", async () => {
    const p = await firstPartner();
    const before = await repo.listDailyMetrics({ partnerId: p.id });
    const last = before.at(-1) as DailyMetric;
    const replaced = { ...last, cardSpendUsd: 123.45 };
    const added = { ...last, date: "2026-12-01", cardSpendUsd: 99 };
    expect(await repo.upsertDailyMetrics([replaced, added])).toBe(2);
    const after = await repo.listDailyMetrics({ partnerId: p.id });
    expect(after).toHaveLength(before.length + 1);
    expect(after.find((m) => m.date === last.date)?.cardSpendUsd).toBe(123.45);
    expect(after.at(-1)?.date).toBe("2026-12-01");
    await expect(repo.upsertDailyMetrics([{ ...last, partnerId: MISSING }])).rejects.toThrow(
      /Unknown partner/,
    );
    await expect(repo.upsertDailyMetrics([{ ...last, declineRate: 2 }])).rejects.toThrow();
  });

  it("adds and updates contacts, keeping one primary", async () => {
    const p = await firstPartner();
    const added = await repo.addContact({
      partnerId: p.id,
      name: "Jo Example",
      title: "Head of Payments",
      email: "jo@example.com",
      role: "champion",
      sentiment: "positive",
      isPrimary: true,
    });
    expect(added.lastContactedAt).toBeNull();
    let contacts = await repo.listContacts(p.id);
    expect(contacts.filter((c) => c.isPrimary).map((c) => c.id)).toEqual([added.id]);
    expect(contacts[0]?.id).toBe(added.id);

    const other = contacts.find((c) => c.id !== added.id);
    if (other === undefined) throw new Error("no other contact");
    const updated = await repo.updateContact(other.id, { isPrimary: true, sentiment: "negative" });
    expect(updated.sentiment).toBe("negative");
    contacts = await repo.listContacts(p.id);
    expect(contacts.filter((c) => c.isPrimary).map((c) => c.id)).toEqual([other.id]);
    await expect(repo.updateContact(MISSING, { sentiment: "neutral" })).rejects.toThrow(
      /Unknown contact/,
    );
  });

  it("updates renewals and stamps updatedAt", async () => {
    const [r] = await repo.listRenewals();
    if (r === undefined) throw new Error("no renewals");
    const updated = await repo.updateRenewal(r.id, {
      stage: "verbal",
      forecast: "commit",
      proposedAcv: 1000,
      nextStep: "Chase signature",
    });
    expect(updated).toMatchObject({ stage: "verbal", forecast: "commit", proposedAcv: 1000 });
    expect(today(updated.updatedAt)).toBe(true);
    expect((await repo.getRenewal(r.partnerId))?.stage).toBe("verbal");
    await expect(repo.updateRenewal(MISSING, { stage: "verbal" })).rejects.toThrow(
      /Unknown renewal/,
    );
  });

  it("adds tasks, keeps sort order and validates owner and partner", async () => {
    const p = await firstPartner();
    const m = await maya();
    const task = await repo.addTask({
      partnerId: p.id,
      ownerId: m.id,
      title: "Send recap",
      dueDate: "2026-12-02",
      priority: "high",
    } as NewTask);
    expect(task).toMatchObject({ status: "open", source: "manual", completedAt: null });
    expect(today(task.createdAt)).toBe(true);
    const all = await repo.listTasks();
    expect(all.some((t) => t.id === task.id)).toBe(true);
    await expect(repo.addTask({ ...task, ownerId: MISSING } as unknown as NewTask)).rejects.toThrow(
      /Unknown team member/,
    );
    await expect(
      repo.addTask({ ...task, partnerId: MISSING } as unknown as NewTask),
    ).rejects.toThrow(/Unknown partner/);
  });

  it("makes playbook tasks idempotent per (partnerId, playbookKey)", async () => {
    const p = await firstPartner();
    const input = {
      partnerId: p.id,
      ownerId: p.ownerId,
      title: "Send renewal proposal",
      dueDate: AS_OF,
      priority: "high",
      source: "playbook",
      playbookKey: `${p.renewalDate}:T-60-test`,
    } as NewTask;
    const first = await repo.addTask(input);
    const second = await repo.addTask({ ...input, title: "Different title" });
    expect(second.id).toBe(first.id);
    expect(second.title).toBe("Send renewal proposal");
    const keyed = (await repo.listTasks({ partnerId: p.id })).filter(
      (t) => t.playbookKey === input.playbookKey,
    );
    expect(keyed).toHaveLength(1);
  });

  it("stamps completedAt when done and clears it when reopened", async () => {
    const open = (await repo.listTasks({ status: "open" }))[0];
    if (open === undefined) throw new Error("no open task");
    const done = await repo.updateTask(open.id, { status: "done" });
    expect(done.status).toBe("done");
    expect(done.completedAt).not.toBeNull();
    expect(today(done.completedAt ?? "")).toBe(true);
    const again = await repo.updateTask(open.id, { title: "Renamed task" });
    expect(again.completedAt).toBe(done.completedAt);
    const reopened = await repo.updateTask(open.id, { status: "open" });
    expect(reopened.completedAt).toBeNull();
    const snoozed = await repo.updateTask(open.id, { snoozedUntil: "2026-12-04" });
    expect(snoozed.snoozedUntil).toBe("2026-12-04");
    expect(snoozed.title).toBe("Renamed task");
    await expect(repo.updateTask(MISSING, { status: "done" })).rejects.toThrow(/Unknown task/);
  });

  it("records import jobs newest first", async () => {
    const job = await repo.addImportJob({
      kind: "daily_metrics",
      filename: "api",
      totalRows: 2,
      acceptedRows: 2,
      rejectedRows: 0,
      status: "completed",
      errors: [],
      createdBy: null,
    });
    expect(today(job.createdAt)).toBe(true);
    expect((await repo.listImportJobs())[0]?.id).toBe(job.id);
  });

  it("updates connectors", async () => {
    const [c] = await repo.listConnectors();
    if (c === undefined) throw new Error("no connectors");
    const updated = await repo.updateConnector(c.id, {
      status: "syncing",
      recordsSynced: c.recordsSynced + 1,
    });
    expect(updated).toMatchObject({ status: "syncing", recordsSynced: c.recordsSynced + 1 });
    expect(updated.name).toBe(c.name);
    await expect(repo.updateConnector(MISSING, { status: "connected" })).rejects.toThrow(
      /Unknown connector/,
    );
  });
});
