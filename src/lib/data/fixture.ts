import { nowIso } from "@/lib/as-of";
import {
  ConnectorSchema,
  ContactPatchSchema,
  DailyMetricSchema,
  NewContactSchema,
  NewImportJobSchema,
  NewNoteSchema,
  NewTaskSchema,
  RenewalPatchSchema,
  TaskPatchSchema,
} from "@/lib/schemas";
import type {
  Connector,
  Contact,
  DailyMetric,
  ImportJob,
  Note,
  Partner,
  Renewal,
  Task,
  TaskPriority,
} from "@/lib/types";
import type { Dataset } from "@/seed/dataset";
import { DEFAULT_SEED, generateDataset } from "@/seed/generate";
import type { PartnerRepository } from "./repository";

const PRIORITY_RANK: Record<TaskPriority, number> = { high: 0, med: 1, low: 2 };

const byName = (a: { name: string }, b: { name: string }): number => a.name.localeCompare(b.name);
const byMetricKey = (a: DailyMetric, b: DailyMetric): number =>
  a.date.localeCompare(b.date) || a.partnerId.localeCompare(b.partnerId);
const byTaskOrder = (a: Task, b: Task): number =>
  a.dueDate.localeCompare(b.dueDate) ||
  PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
  a.createdAt.localeCompare(b.createdAt);
const byContactOrder = (a: Contact, b: Contact): number =>
  a.partnerId.localeCompare(b.partnerId) ||
  Number(b.isPrimary) - Number(a.isPrimary) ||
  a.name.localeCompare(b.name);

const forPartner =
  (partnerId: string | undefined) =>
  (row: { partnerId: string | null }): boolean =>
    partnerId === undefined || row.partnerId === partnerId;

const copyPartner = (p: Partner): Partner => ({ ...p, markets: [...p.markets] });
const copyJob = (j: ImportJob): ImportJob => ({ ...j, errors: j.errors.map((e) => ({ ...e })) });

/**
 * In-memory repository over a seeded dataset. Writes live until the process restarts.
 * Every list honours the sort order documented on PartnerRepository and returns copies.
 */
export function createFixtureRepository(data: Dataset): PartnerRepository {
  const store: Dataset = {
    team: data.team.map((m) => ({ ...m })).sort(byName),
    partners: data.partners.map(copyPartner).sort(byName),
    dailyMetrics: data.dailyMetrics.map((m) => ({ ...m })).sort(byMetricKey),
    escalations: data.escalations
      .map((e) => ({ ...e }))
      .sort((a, b) => b.openedAt.localeCompare(a.openedAt)),
    notes: data.notes.map((n) => ({ ...n })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    revenueMonthly: data.revenueMonthly
      .map((r) => ({ ...r }))
      .sort((a, b) => a.month.localeCompare(b.month) || a.partnerId.localeCompare(b.partnerId)),
    contacts: data.contacts.map((c) => ({ ...c })).sort(byContactOrder),
    renewals: data.renewals
      .map((r) => ({ ...r }))
      .sort((a, b) => a.renewalDate.localeCompare(b.renewalDate)),
    tasks: data.tasks.map((t) => ({ ...t })).sort(byTaskOrder),
    importJobs: data.importJobs.map(copyJob).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    connectors: data.connectors.map((c) => ({ ...c })).sort(byName),
  };

  const partnerIds = (): Set<string> => new Set(store.partners.map((p) => p.id));
  const requirePartner = (id: string): void => {
    if (!store.partners.some((p) => p.id === id)) throw new Error(`Unknown partner ${id}`);
  };
  const requireMember = (id: string): void => {
    if (!store.team.some((m) => m.id === id)) throw new Error(`Unknown team member ${id}`);
  };
  /** Only one primary contact per partner. */
  const demoteOtherPrimaries = (partnerId: string, keepId: string): void => {
    for (const c of store.contacts) {
      if (c.partnerId === partnerId && c.id !== keepId) c.isPrimary = false;
    }
  };

  return {
    async listTeam() {
      return store.team.map((m) => ({ ...m }));
    },

    async listPartners() {
      return store.partners.map(copyPartner);
    },
    async getPartner(id) {
      const p = store.partners.find((x) => x.id === id);
      return p === undefined ? null : copyPartner(p);
    },

    async listDailyMetrics(query = {}) {
      const { partnerId, from } = query;
      return store.dailyMetrics
        .filter((m) => forPartner(partnerId)(m) && (from === undefined || m.date >= from))
        .map((m) => ({ ...m }));
    },
    async upsertDailyMetrics(rows) {
      const parsed = rows.map((r) => DailyMetricSchema.parse(r));
      const known = partnerIds();
      for (const r of parsed) {
        if (!known.has(r.partnerId)) throw new Error(`Unknown partner ${r.partnerId}`);
      }
      // Last row wins for duplicate keys within one batch.
      const incoming = new Map(parsed.map((r) => [`${r.partnerId}|${r.date}`, r]));
      store.dailyMetrics = store.dailyMetrics.filter(
        (m) => !incoming.has(`${m.partnerId}|${m.date}`),
      );
      store.dailyMetrics.push(...[...incoming.values()].map((r) => ({ ...r })));
      store.dailyMetrics.sort(byMetricKey);
      return incoming.size;
    },

    async listEscalations(partnerId) {
      return store.escalations.filter(forPartner(partnerId)).map((e) => ({ ...e }));
    },

    async listNotes(partnerId) {
      return store.notes.filter(forPartner(partnerId)).map((n) => ({ ...n }));
    },
    async addNote(input, authorId) {
      const parsed = NewNoteSchema.parse(input);
      requirePartner(parsed.partnerId);
      if (authorId !== null) requireMember(authorId);
      if (parsed.contactId !== null) {
        const contact = store.contacts.find((c) => c.id === parsed.contactId);
        if (contact === undefined || contact.partnerId !== parsed.partnerId) {
          throw new Error(`Unknown contact ${parsed.contactId} for partner ${parsed.partnerId}`);
        }
      }
      const note: Note = {
        id: crypto.randomUUID(),
        partnerId: parsed.partnerId,
        createdAt: nowIso(),
        type: parsed.type,
        subject: parsed.subject,
        body: parsed.body,
        authorId,
        contactId: parsed.contactId,
      };
      store.notes.unshift(note);
      store.notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return { ...note };
    },

    async listRevenueMonthly(partnerId) {
      return store.revenueMonthly.filter(forPartner(partnerId)).map((r) => ({ ...r }));
    },

    async listContacts(partnerId) {
      return store.contacts.filter(forPartner(partnerId)).map((c) => ({ ...c }));
    },
    async addContact(input) {
      const parsed = NewContactSchema.parse(input);
      requirePartner(parsed.partnerId);
      const contact: Contact = { id: crypto.randomUUID(), ...parsed, lastContactedAt: null };
      if (contact.isPrimary) demoteOtherPrimaries(contact.partnerId, contact.id);
      store.contacts.push(contact);
      store.contacts.sort(byContactOrder);
      return { ...contact };
    },
    async updateContact(id, patch) {
      const parsed = ContactPatchSchema.parse(patch);
      const contact = store.contacts.find((c) => c.id === id);
      if (contact === undefined) throw new Error(`Unknown contact ${id}`);
      Object.assign(contact, parsed);
      if (parsed.isPrimary === true) demoteOtherPrimaries(contact.partnerId, contact.id);
      store.contacts.sort(byContactOrder);
      return { ...contact };
    },

    async listRenewals() {
      return store.renewals.map((r) => ({ ...r }));
    },
    async getRenewal(partnerId) {
      const r = store.renewals.find((x) => x.partnerId === partnerId);
      return r === undefined ? null : { ...r };
    },
    async updateRenewal(id, patch) {
      const parsed = RenewalPatchSchema.parse(patch);
      const renewal = store.renewals.find((r) => r.id === id);
      if (renewal === undefined) throw new Error(`Unknown renewal ${id}`);
      Object.assign(renewal, parsed, { updatedAt: nowIso() } satisfies Partial<Renewal>);
      return { ...renewal };
    },

    async listTasks(query = {}) {
      const { partnerId, ownerId, status } = query;
      return store.tasks
        .filter(
          (t) =>
            (partnerId === undefined || t.partnerId === partnerId) &&
            (ownerId === undefined || t.ownerId === ownerId) &&
            (status === undefined || t.status === status),
        )
        .map((t) => ({ ...t }));
    },
    async addTask(input) {
      const parsed = NewTaskSchema.parse(input);
      if (parsed.partnerId !== null) requirePartner(parsed.partnerId);
      requireMember(parsed.ownerId);
      // Mirrors the unique index tasks_playbook_uniq (partner_id, playbook_key).
      if (parsed.playbookKey !== null) {
        const existing = store.tasks.find(
          (t) => t.partnerId === parsed.partnerId && t.playbookKey === parsed.playbookKey,
        );
        if (existing !== undefined) return { ...existing };
      }
      const task: Task = {
        id: crypto.randomUUID(),
        ...parsed,
        status: "open",
        snoozedUntil: null,
        createdAt: nowIso(),
        completedAt: null,
      };
      store.tasks.push(task);
      store.tasks.sort(byTaskOrder);
      return { ...task };
    },
    async updateTask(id, patch) {
      const parsed = TaskPatchSchema.parse(patch);
      const task = store.tasks.find((t) => t.id === id);
      if (task === undefined) throw new Error(`Unknown task ${id}`);
      if (parsed.ownerId !== undefined) requireMember(parsed.ownerId);
      const wasDone = task.status === "done";
      Object.assign(task, parsed);
      if (parsed.status === "done" && !wasDone) task.completedAt = nowIso();
      if (parsed.status === "open") task.completedAt = null;
      store.tasks.sort(byTaskOrder);
      return { ...task };
    },

    async listImportJobs() {
      return store.importJobs.map(copyJob);
    },
    async addImportJob(input) {
      const parsed = NewImportJobSchema.parse(input);
      if (parsed.createdBy !== null) requireMember(parsed.createdBy);
      const job: ImportJob = { id: crypto.randomUUID(), ...parsed, createdAt: nowIso() };
      store.importJobs.unshift(copyJob(job));
      store.importJobs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return job;
    },

    async listConnectors() {
      return store.connectors.map((c) => ({ ...c }));
    },
    async updateConnector(id, patch) {
      const parsed = ConnectorSchema.pick({
        status: true,
        lastSyncAt: true,
        recordsSynced: true,
      })
        .partial()
        .parse(patch);
      const connector = store.connectors.find((c) => c.id === id);
      if (connector === undefined) throw new Error(`Unknown connector ${id}`);
      Object.assign(connector, parsed);
      return { ...connector } satisfies Connector;
    },
  };
}

let instance: PartnerRepository | undefined;

/** Module-level singleton backed by `generateDataset(DEFAULT_SEED)`, generated lazily once. */
export function getFixtureRepository(): PartnerRepository {
  instance ??= createFixtureRepository(generateDataset(DEFAULT_SEED));
  return instance;
}
