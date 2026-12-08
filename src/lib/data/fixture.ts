import { NewNoteSchema } from "@/lib/schemas";
import type { NewNote, Note } from "@/lib/types";
import type { Dataset } from "@/seed/dataset";
import { DEFAULT_SEED, generateDataset } from "@/seed/generate";
import type { PartnerRepository } from "./repository";

const byId =
  (partnerId: string | undefined) =>
  (row: { partnerId: string }): boolean =>
    partnerId === undefined || row.partnerId === partnerId;

/** In-memory repository over the seeded dataset. Added notes live until the process restarts. */
export function createFixtureRepository(data: Dataset): PartnerRepository {
  const store: Dataset = {
    partners: [...data.partners].sort((a, b) => a.name.localeCompare(b.name)),
    dailyMetrics: [...data.dailyMetrics].sort(
      (a, b) => a.date.localeCompare(b.date) || a.partnerId.localeCompare(b.partnerId),
    ),
    escalations: [...data.escalations].sort((a, b) => b.openedAt.localeCompare(a.openedAt)),
    notes: [...data.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    revenueMonthly: [...data.revenueMonthly].sort(
      (a, b) => a.month.localeCompare(b.month) || a.partnerId.localeCompare(b.partnerId),
    ),
  };

  return {
    async listPartners() {
      return store.partners.map((p) => ({ ...p, markets: [...p.markets] }));
    },
    async getPartner(id) {
      const p = store.partners.find((x) => x.id === id);
      return p === undefined ? null : { ...p, markets: [...p.markets] };
    },
    async listDailyMetrics(partnerId) {
      return store.dailyMetrics.filter(byId(partnerId)).map((m) => ({ ...m }));
    },
    async listEscalations(partnerId) {
      return store.escalations.filter(byId(partnerId)).map((e) => ({ ...e }));
    },
    async listNotes(partnerId) {
      return store.notes.filter(byId(partnerId)).map((n) => ({ ...n }));
    },
    async listRevenueMonthly(partnerId) {
      return store.revenueMonthly.filter(byId(partnerId)).map((r) => ({ ...r }));
    },
    async addNote(input: NewNote, authorId) {
      const parsed = NewNoteSchema.parse(input);
      if (!store.partners.some((p) => p.id === parsed.partnerId)) {
        throw new Error(`Unknown partner ${parsed.partnerId}`);
      }
      const note: Note = {
        id: crypto.randomUUID(),
        partnerId: parsed.partnerId,
        createdAt: new Date().toISOString(),
        type: parsed.type,
        body: parsed.body,
        authorId,
      };
      store.notes.unshift(note);
      return { ...note };
    },
  };
}

let instance: PartnerRepository | undefined;

/** Module-level singleton backed by `generateDataset(DEFAULT_SEED)`, generated lazily once. */
export function getFixtureRepository(): PartnerRepository {
  instance ??= createFixtureRepository(generateDataset(DEFAULT_SEED));
  return instance;
}
