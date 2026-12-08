import type { DailyMetric, Escalation, NewNote, Note, Partner, RevenueMonthly } from "@/lib/types";

/** Everything the app reads or writes. Implemented by the fixture and Supabase sources. */
export interface PartnerRepository {
  listPartners(): Promise<Partner[]>;
  getPartner(id: string): Promise<Partner | null>;
  /** Daily metrics sorted by date ascending. Omit `partnerId` for all partners. */
  listDailyMetrics(partnerId?: string): Promise<DailyMetric[]>;
  /** Sorted by openedAt descending. */
  listEscalations(partnerId?: string): Promise<Escalation[]>;
  /** Sorted by createdAt descending. */
  listNotes(partnerId?: string): Promise<Note[]>;
  /** Sorted by month ascending. */
  listRevenueMonthly(partnerId?: string): Promise<RevenueMonthly[]>;
  /** `authorId` is the signed-in user (Supabase) or null (fixture mode). */
  addNote(input: NewNote, authorId: string | null): Promise<Note>;
}
