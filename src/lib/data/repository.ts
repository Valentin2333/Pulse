import type {
  Connector,
  Contact,
  ContactPatch,
  DailyMetric,
  Escalation,
  ImportJob,
  NewContact,
  NewImportJob,
  NewNote,
  NewTask,
  Note,
  Partner,
  Renewal,
  RenewalPatch,
  RevenueMonthly,
  Task,
  TaskPatch,
  TeamMember,
} from "@/lib/types";

export interface MetricsQuery {
  partnerId?: string;
  /** Inclusive ISO date lower bound. */
  from?: string;
}

export interface TaskQuery {
  partnerId?: string;
  ownerId?: string;
  status?: Task["status"];
}

/** Everything the app reads or writes. Implemented by the fixture and Supabase sources. */
export interface PartnerRepository {
  /** Sorted by name. */
  listTeam(): Promise<TeamMember[]>;

  /** Sorted by name. */
  listPartners(): Promise<Partner[]>;
  getPartner(id: string): Promise<Partner | null>;

  /** Sorted by date, then partnerId. */
  listDailyMetrics(query?: MetricsQuery): Promise<DailyMetric[]>;
  /** Insert or replace by (partnerId, date). Returns the number of rows written. */
  upsertDailyMetrics(rows: DailyMetric[]): Promise<number>;

  /** Sorted by openedAt descending. */
  listEscalations(partnerId?: string): Promise<Escalation[]>;

  /** Activity log, sorted by createdAt descending. */
  listNotes(partnerId?: string): Promise<Note[]>;
  /** `authorId` is the acting team member (null for system entries). */
  addNote(input: NewNote, authorId: string | null): Promise<Note>;

  /** Sorted by month ascending. */
  listRevenueMonthly(partnerId?: string): Promise<RevenueMonthly[]>;

  /** Sorted by partner, then primary first, then name. */
  listContacts(partnerId?: string): Promise<Contact[]>;
  addContact(input: NewContact): Promise<Contact>;
  updateContact(id: string, patch: ContactPatch): Promise<Contact>;

  /** One per partner. Sorted by renewalDate ascending. */
  listRenewals(): Promise<Renewal[]>;
  getRenewal(partnerId: string): Promise<Renewal | null>;
  updateRenewal(id: string, patch: RenewalPatch): Promise<Renewal>;

  /** Sorted by dueDate ascending, then priority (high first), then createdAt. */
  listTasks(query?: TaskQuery): Promise<Task[]>;
  addTask(input: NewTask): Promise<Task>;
  /** Setting status "done" stamps completedAt; reopening clears it. */
  updateTask(id: string, patch: TaskPatch): Promise<Task>;

  /** Sorted by createdAt descending. */
  listImportJobs(): Promise<ImportJob[]>;
  addImportJob(input: NewImportJob): Promise<ImportJob>;

  /** Sorted by name. */
  listConnectors(): Promise<Connector[]>;
  updateConnector(
    id: string,
    patch: Partial<Pick<Connector, "status" | "lastSyncAt" | "recordsSynced">>,
  ): Promise<Connector>;
}
