import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { nowIso } from "@/lib/as-of";
import {
  ConnectorSchema,
  ContactPatchSchema,
  ContactSchema,
  connectorKinds,
  connectorStatuses,
  contactRoles,
  DailyMetricSchema,
  EscalationSchema,
  forecastCategories,
  fundingAssets,
  ImportErrorSchema,
  ImportJobSchema,
  importKinds,
  importStatuses,
  memberRoles,
  NewContactSchema,
  NewImportJobSchema,
  NewNoteSchema,
  NewTaskSchema,
  NoteSchema,
  noteTypes,
  PartnerSchema,
  partnerStatuses,
  partnerTypes,
  plans,
  RenewalPatchSchema,
  RenewalSchema,
  RevenueMonthlySchema,
  regions,
  renewalStages,
  sentiments,
  severities,
  TaskPatchSchema,
  TaskSchema,
  TeamMemberSchema,
  taskPriorities,
  taskSources,
  taskStatuses,
  teams,
  tiers,
} from "@/lib/schemas";
import type {
  Connector,
  Contact,
  DailyMetric,
  Escalation,
  ImportJob,
  Note,
  Partner,
  Renewal,
  RevenueMonthly,
  Task,
  TeamMember,
} from "@/lib/types";
import type { PartnerRepository } from "./repository";

// Row schemas mirror supabase/migrations/0001_init.sql + 0002_am_workflow.sql. Money is stored
// as integer cents; Postgres numeric and bigint may arrive as strings, so numbers are coerced.
const num = z.coerce.number();
const centsOrNull = z.coerce.number().nullable();

const TeamRow = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(memberRoles),
  region: z.enum(regions),
  title: z.string(),
});

const PartnerRow = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(partnerTypes),
  region: z.enum(regions),
  markets: z.array(z.enum(regions)),
  plan: z.enum(plans),
  tier: z.enum(tiers),
  contract_start: z.string(),
  renewal_date: z.string(),
  annual_contract_value_cents: num,
  owner_id: z.string(),
  status: z.enum(partnerStatuses),
  physical_cards_enabled: z.boolean(),
});

const DailyMetricRow = z.object({
  partner_id: z.string(),
  date: z.string(),
  card_spend_usd_cents: num,
  active_cards: num,
  transactions: num,
  decline_rate: num,
  stablecoin_funding_usd_cents: num,
  funding_asset: z.enum(fundingAssets),
  physical_card_spend_share: num,
});

const EscalationRow = z.object({
  id: z.string(),
  partner_id: z.string(),
  opened_at: z.string(),
  resolved_at: z.string().nullable(),
  severity: z.enum(severities),
  team: z.enum(teams),
  summary: z.string(),
});

const NoteRow = z.object({
  id: z.string(),
  partner_id: z.string(),
  created_at: z.string(),
  type: z.enum(noteTypes),
  subject: z.string().nullable(),
  body: z.string(),
  author_id: z.string().nullable(),
  contact_id: z.string().nullable(),
});

const RevenueRow = z.object({
  partner_id: z.string(),
  month: z.string(),
  revenue_usd_cents: num,
});

const ContactRow = z.object({
  id: z.string(),
  partner_id: z.string(),
  name: z.string(),
  title: z.string(),
  email: z.string(),
  role: z.enum(contactRoles),
  sentiment: z.enum(sentiments),
  is_primary: z.boolean(),
  last_contacted_at: z.string().nullable(),
});

const RenewalRow = z.object({
  id: z.string(),
  partner_id: z.string(),
  renewal_date: z.string(),
  current_acv_cents: num,
  proposed_acv_cents: centsOrNull,
  stage: z.enum(renewalStages),
  forecast: z.enum(forecastCategories),
  next_step: z.string().nullable(),
  updated_at: z.string(),
});

const TaskRow = z.object({
  id: z.string(),
  partner_id: z.string().nullable(),
  owner_id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  due_date: z.string(),
  remind_at: z.string().nullable(),
  priority: z.enum(taskPriorities),
  status: z.enum(taskStatuses),
  source: z.enum(taskSources),
  playbook_key: z.string().nullable(),
  snoozed_until: z.string().nullable(),
  created_at: z.string(),
  completed_at: z.string().nullable(),
});

const ImportJobRow = z.object({
  id: z.string(),
  kind: z.enum(importKinds),
  filename: z.string(),
  total_rows: num,
  accepted_rows: num,
  rejected_rows: num,
  status: z.enum(importStatuses),
  errors: z.array(ImportErrorSchema),
  created_by: z.string().nullable(),
  created_at: z.string(),
});

const ConnectorRow = z.object({
  id: z.string(),
  kind: z.enum(connectorKinds),
  name: z.string(),
  description: z.string(),
  status: z.enum(connectorStatuses),
  last_sync_at: z.string().nullable(),
  records_synced: num,
  simulated: z.boolean(),
});

const toIso = (ts: string): string => new Date(ts).toISOString();
const toIsoOrNull = (ts: string | null): string | null => (ts === null ? null : toIso(ts));
const cents = (usd: number): number => Math.round(usd * 100);
const usd = (c: number): number => c / 100;

function toMember(r: z.infer<typeof TeamRow>): TeamMember {
  return TeamMemberSchema.parse(r);
}

function toPartner(r: z.infer<typeof PartnerRow>): Partner {
  return PartnerSchema.parse({
    id: r.id,
    name: r.name,
    type: r.type,
    region: r.region,
    markets: r.markets,
    plan: r.plan,
    tier: r.tier,
    contractStart: r.contract_start,
    renewalDate: r.renewal_date,
    annualContractValue: usd(r.annual_contract_value_cents),
    ownerId: r.owner_id,
    status: r.status,
    physicalCardsEnabled: r.physical_cards_enabled,
  });
}

function toMetric(r: z.infer<typeof DailyMetricRow>): DailyMetric {
  return DailyMetricSchema.parse({
    partnerId: r.partner_id,
    date: r.date,
    cardSpendUsd: usd(r.card_spend_usd_cents),
    activeCards: r.active_cards,
    transactions: r.transactions,
    declineRate: r.decline_rate,
    stablecoinFundingUsd: usd(r.stablecoin_funding_usd_cents),
    fundingAsset: r.funding_asset,
    physicalCardSpendShare: r.physical_card_spend_share,
  });
}

function metricRow(m: DailyMetric): Record<string, unknown> {
  return {
    partner_id: m.partnerId,
    date: m.date,
    card_spend_usd_cents: cents(m.cardSpendUsd),
    active_cards: m.activeCards,
    transactions: m.transactions,
    decline_rate: m.declineRate,
    stablecoin_funding_usd_cents: cents(m.stablecoinFundingUsd),
    funding_asset: m.fundingAsset,
    physical_card_spend_share: m.physicalCardSpendShare,
  };
}

function toEscalation(r: z.infer<typeof EscalationRow>): Escalation {
  return EscalationSchema.parse({
    id: r.id,
    partnerId: r.partner_id,
    openedAt: toIso(r.opened_at),
    resolvedAt: toIsoOrNull(r.resolved_at),
    severity: r.severity,
    team: r.team,
    summary: r.summary,
  });
}

function toNote(r: z.infer<typeof NoteRow>): Note {
  return NoteSchema.parse({
    id: r.id,
    partnerId: r.partner_id,
    createdAt: toIso(r.created_at),
    type: r.type,
    subject: r.subject,
    body: r.body,
    authorId: r.author_id,
    contactId: r.contact_id,
  });
}

function toRevenue(r: z.infer<typeof RevenueRow>): RevenueMonthly {
  return RevenueMonthlySchema.parse({
    partnerId: r.partner_id,
    month: r.month,
    revenueUsd: usd(r.revenue_usd_cents),
  });
}

function toContact(r: z.infer<typeof ContactRow>): Contact {
  return ContactSchema.parse({
    id: r.id,
    partnerId: r.partner_id,
    name: r.name,
    title: r.title,
    email: r.email,
    role: r.role,
    sentiment: r.sentiment,
    isPrimary: r.is_primary,
    lastContactedAt: toIsoOrNull(r.last_contacted_at),
  });
}

function toRenewal(r: z.infer<typeof RenewalRow>): Renewal {
  return RenewalSchema.parse({
    id: r.id,
    partnerId: r.partner_id,
    renewalDate: r.renewal_date,
    currentAcv: usd(r.current_acv_cents),
    proposedAcv: r.proposed_acv_cents === null ? null : usd(r.proposed_acv_cents),
    stage: r.stage,
    forecast: r.forecast,
    nextStep: r.next_step,
    updatedAt: toIso(r.updated_at),
  });
}

function toTask(r: z.infer<typeof TaskRow>): Task {
  return TaskSchema.parse({
    id: r.id,
    partnerId: r.partner_id,
    ownerId: r.owner_id,
    title: r.title,
    description: r.description,
    dueDate: r.due_date,
    remindAt: toIsoOrNull(r.remind_at),
    priority: r.priority,
    status: r.status,
    source: r.source,
    playbookKey: r.playbook_key,
    snoozedUntil: r.snoozed_until,
    createdAt: toIso(r.created_at),
    completedAt: toIsoOrNull(r.completed_at),
  });
}

function toImportJob(r: z.infer<typeof ImportJobRow>): ImportJob {
  return ImportJobSchema.parse({
    id: r.id,
    kind: r.kind,
    filename: r.filename,
    totalRows: r.total_rows,
    acceptedRows: r.accepted_rows,
    rejectedRows: r.rejected_rows,
    status: r.status,
    errors: r.errors,
    createdBy: r.created_by,
    createdAt: toIso(r.created_at),
  });
}

function toConnector(r: z.infer<typeof ConnectorRow>): Connector {
  return ConnectorSchema.parse({
    id: r.id,
    kind: r.kind,
    name: r.name,
    description: r.description,
    status: r.status,
    lastSyncAt: toIsoOrNull(r.last_sync_at),
    recordsSynced: r.records_synced,
    simulated: r.simulated,
  });
}

const PAGE = 1000;
const WRITE_BATCH = 500;
/** Postgres unique_violation. */
const UNIQUE_VIOLATION = "23505";

/** PostgREST caps responses at 1000 rows by default, so page through large tables. */
async function selectAll(
  build: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: Error | null }>,
): Promise<unknown[]> {
  const rows: unknown[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1);
    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

function notFound(what: string, id: string): Error {
  return new Error(`Unknown ${what} ${id}`);
}

export function createSupabaseRepository(db: SupabaseClient): PartnerRepository {
  async function findPlaybookTask(
    partnerId: string | null,
    playbookKey: string,
  ): Promise<Task | null> {
    let q = db.from("tasks").select("*").eq("playbook_key", playbookKey);
    q = partnerId === null ? q.is("partner_id", null) : q.eq("partner_id", partnerId);
    const { data, error } = await q.limit(1).maybeSingle();
    if (error) throw error;
    return data === null ? null : toTask(TaskRow.parse(data));
  }

  async function demoteOtherPrimaries(partnerId: string, keepId: string | null): Promise<void> {
    let q = db.from("contacts").update({ is_primary: false }).eq("partner_id", partnerId);
    if (keepId !== null) q = q.neq("id", keepId);
    const { error } = await q;
    if (error) throw error;
  }

  return {
    async listTeam() {
      const { data, error } = await db.from("team_members").select("*").order("name");
      if (error) throw error;
      return z.array(TeamRow).parse(data).map(toMember);
    },

    async listPartners() {
      const { data, error } = await db.from("partners").select("*").order("name");
      if (error) throw error;
      return z.array(PartnerRow).parse(data).map(toPartner);
    },

    async getPartner(id) {
      const { data, error } = await db.from("partners").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data === null ? null : toPartner(PartnerRow.parse(data));
    },

    async listDailyMetrics(query = {}) {
      const { partnerId, from: fromDate } = query;
      const rows = await selectAll((from, to) => {
        let q = db.from("daily_metrics").select("*");
        if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
        if (fromDate !== undefined) q = q.gte("date", fromDate);
        return q.order("date").order("partner_id").range(from, to);
      });
      return z.array(DailyMetricRow).parse(rows).map(toMetric);
    },

    async upsertDailyMetrics(rows) {
      const parsed = rows.map((r) => DailyMetricSchema.parse(r));
      // Last row wins for duplicate keys (Postgres rejects duplicates within one upsert).
      const unique = [...new Map(parsed.map((r) => [`${r.partnerId}|${r.date}`, r])).values()];
      for (let i = 0; i < unique.length; i += WRITE_BATCH) {
        const { error } = await db
          .from("daily_metrics")
          .upsert(unique.slice(i, i + WRITE_BATCH).map(metricRow), {
            onConflict: "partner_id,date",
          });
        if (error) throw error;
      }
      return unique.length;
    },

    async listEscalations(partnerId) {
      let q = db.from("escalations").select("*");
      if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
      const { data, error } = await q.order("opened_at", { ascending: false });
      if (error) throw error;
      return z.array(EscalationRow).parse(data).map(toEscalation);
    },

    async listNotes(partnerId) {
      const rows = await selectAll((from, to) => {
        let q = db.from("notes").select("*");
        if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
        return q.order("created_at", { ascending: false }).order("id").range(from, to);
      });
      return z.array(NoteRow).parse(rows).map(toNote);
    },

    async addNote(input, authorId) {
      const parsed = NewNoteSchema.parse(input);
      const { data, error } = await db
        .from("notes")
        .insert({
          partner_id: parsed.partnerId,
          created_at: nowIso(),
          type: parsed.type,
          subject: parsed.subject,
          body: parsed.body,
          author_id: authorId,
          contact_id: parsed.contactId,
        })
        .select("*")
        .single();
      if (error) throw error;
      return toNote(NoteRow.parse(data));
    },

    async listRevenueMonthly(partnerId) {
      const rows = await selectAll((from, to) => {
        let q = db.from("revenue_monthly").select("*");
        if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
        return q.order("month").order("partner_id").range(from, to);
      });
      return z.array(RevenueRow).parse(rows).map(toRevenue);
    },

    async listContacts(partnerId) {
      const rows = await selectAll((from, to) => {
        let q = db.from("contacts").select("*");
        if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
        return q
          .order("partner_id")
          .order("is_primary", { ascending: false })
          .order("name")
          .range(from, to);
      });
      return z.array(ContactRow).parse(rows).map(toContact);
    },

    async addContact(input) {
      const parsed = NewContactSchema.parse(input);
      if (parsed.isPrimary) await demoteOtherPrimaries(parsed.partnerId, null);
      const { data, error } = await db
        .from("contacts")
        .insert({
          partner_id: parsed.partnerId,
          name: parsed.name,
          title: parsed.title,
          email: parsed.email,
          role: parsed.role,
          sentiment: parsed.sentiment,
          is_primary: parsed.isPrimary,
          last_contacted_at: null,
        })
        .select("*")
        .single();
      if (error) throw error;
      return toContact(ContactRow.parse(data));
    },

    async updateContact(id, patch) {
      const parsed = ContactPatchSchema.parse(patch);
      const row: Record<string, unknown> = {};
      if (parsed.sentiment !== undefined) row.sentiment = parsed.sentiment;
      if (parsed.role !== undefined) row.role = parsed.role;
      if (parsed.isPrimary !== undefined) row.is_primary = parsed.isPrimary;
      if (parsed.lastContactedAt !== undefined) row.last_contacted_at = parsed.lastContactedAt;
      const { data, error } = await db
        .from("contacts")
        .update(row)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error) throw error;
      if (data === null) throw notFound("contact", id);
      const contact = toContact(ContactRow.parse(data));
      if (parsed.isPrimary === true) await demoteOtherPrimaries(contact.partnerId, contact.id);
      return contact;
    },

    async listRenewals() {
      const { data, error } = await db.from("renewals").select("*").order("renewal_date");
      if (error) throw error;
      return z.array(RenewalRow).parse(data).map(toRenewal);
    },

    async getRenewal(partnerId) {
      const { data, error } = await db
        .from("renewals")
        .select("*")
        .eq("partner_id", partnerId)
        .maybeSingle();
      if (error) throw error;
      return data === null ? null : toRenewal(RenewalRow.parse(data));
    },

    async updateRenewal(id, patch) {
      const parsed = RenewalPatchSchema.parse(patch);
      const row: Record<string, unknown> = { updated_at: nowIso() };
      if (parsed.stage !== undefined) row.stage = parsed.stage;
      if (parsed.forecast !== undefined) row.forecast = parsed.forecast;
      if (parsed.proposedAcv !== undefined) {
        row.proposed_acv_cents = parsed.proposedAcv === null ? null : cents(parsed.proposedAcv);
      }
      if (parsed.nextStep !== undefined) row.next_step = parsed.nextStep;
      const { data, error } = await db
        .from("renewals")
        .update(row)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error) throw error;
      if (data === null) throw notFound("renewal", id);
      return toRenewal(RenewalRow.parse(data));
    },

    async listTasks(query = {}) {
      const { partnerId, ownerId, status } = query;
      const rows = await selectAll((from, to) => {
        let q = db.from("tasks").select("*");
        if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
        if (ownerId !== undefined) q = q.eq("owner_id", ownerId);
        if (status !== undefined) q = q.eq("status", status);
        // task_priority enum order is low < med < high, so descending puts high first.
        return q
          .order("due_date")
          .order("priority", { ascending: false })
          .order("created_at")
          .order("id")
          .range(from, to);
      });
      return z.array(TaskRow).parse(rows).map(toTask);
    },

    async addTask(input) {
      const parsed = NewTaskSchema.parse(input);
      if (parsed.playbookKey !== null) {
        const existing = await findPlaybookTask(parsed.partnerId, parsed.playbookKey);
        if (existing !== null) return existing;
      }
      const { data, error } = await db
        .from("tasks")
        .insert({
          partner_id: parsed.partnerId,
          owner_id: parsed.ownerId,
          title: parsed.title,
          description: parsed.description,
          due_date: parsed.dueDate,
          remind_at: parsed.remindAt,
          priority: parsed.priority,
          status: "open",
          source: parsed.source,
          playbook_key: parsed.playbookKey,
          snoozed_until: null,
          created_at: nowIso(),
          completed_at: null,
        })
        .select("*")
        .single();
      if (error) {
        // Lost a race with another writer on tasks_playbook_uniq: return the winner's row.
        if (error.code === UNIQUE_VIOLATION && parsed.playbookKey !== null) {
          const existing = await findPlaybookTask(parsed.partnerId, parsed.playbookKey);
          if (existing !== null) return existing;
        }
        throw error;
      }
      return toTask(TaskRow.parse(data));
    },

    async updateTask(id, patch) {
      const parsed = TaskPatchSchema.parse(patch);
      const row: Record<string, unknown> = {};
      if (parsed.title !== undefined) row.title = parsed.title;
      if (parsed.description !== undefined) row.description = parsed.description;
      if (parsed.dueDate !== undefined) row.due_date = parsed.dueDate;
      if (parsed.remindAt !== undefined) row.remind_at = parsed.remindAt;
      if (parsed.priority !== undefined) row.priority = parsed.priority;
      if (parsed.snoozedUntil !== undefined) row.snoozed_until = parsed.snoozedUntil;
      if (parsed.ownerId !== undefined) row.owner_id = parsed.ownerId;
      if (parsed.status !== undefined) {
        const { data: current, error: readError } = await db
          .from("tasks")
          .select("status")
          .eq("id", id)
          .maybeSingle();
        if (readError) throw readError;
        if (current === null) throw notFound("task", id);
        const wasDone = z.object({ status: z.enum(taskStatuses) }).parse(current).status === "done";
        row.status = parsed.status;
        if (parsed.status === "done" && !wasDone) row.completed_at = nowIso();
        if (parsed.status === "open") row.completed_at = null;
      }
      const { data, error } = await db
        .from("tasks")
        .update(row)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error) throw error;
      if (data === null) throw notFound("task", id);
      return toTask(TaskRow.parse(data));
    },

    async listImportJobs() {
      const { data, error } = await db
        .from("import_jobs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return z.array(ImportJobRow).parse(data).map(toImportJob);
    },

    async addImportJob(input) {
      const parsed = NewImportJobSchema.parse(input);
      const { data, error } = await db
        .from("import_jobs")
        .insert({
          kind: parsed.kind,
          filename: parsed.filename,
          total_rows: parsed.totalRows,
          accepted_rows: parsed.acceptedRows,
          rejected_rows: parsed.rejectedRows,
          status: parsed.status,
          errors: parsed.errors,
          created_by: parsed.createdBy,
          created_at: nowIso(),
        })
        .select("*")
        .single();
      if (error) throw error;
      return toImportJob(ImportJobRow.parse(data));
    },

    async listConnectors() {
      const { data, error } = await db.from("connectors").select("*").order("name");
      if (error) throw error;
      return z.array(ConnectorRow).parse(data).map(toConnector);
    },

    async updateConnector(id, patch) {
      const parsed = ConnectorSchema.pick({ status: true, lastSyncAt: true, recordsSynced: true })
        .partial()
        .parse(patch);
      const row: Record<string, unknown> = {};
      if (parsed.status !== undefined) row.status = parsed.status;
      if (parsed.lastSyncAt !== undefined) row.last_sync_at = parsed.lastSyncAt;
      if (parsed.recordsSynced !== undefined) row.records_synced = parsed.recordsSynced;
      const { data, error } = await db
        .from("connectors")
        .update(row)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error) throw error;
      if (data === null) throw notFound("connector", id);
      return toConnector(ConnectorRow.parse(data));
    },
  };
}
