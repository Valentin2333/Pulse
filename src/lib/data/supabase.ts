import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import {
  DailyMetricSchema,
  EscalationSchema,
  fundingAssets,
  NoteSchema,
  noteTypes,
  PartnerSchema,
  partnerStatuses,
  partnerTypes,
  plans,
  RevenueMonthlySchema,
  regions,
  severities,
  teams,
} from "@/lib/schemas";
import type { DailyMetric, Escalation, NewNote, Note, Partner, RevenueMonthly } from "@/lib/types";
import type { PartnerRepository } from "./repository";

// Row schemas mirror supabase/migrations/0001_init.sql. Postgres numeric and bigint
// may arrive as strings, so numbers are coerced before mapping to domain types.
const num = z.coerce.number();

const PartnerRow = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(partnerTypes),
  region: z.enum(regions),
  markets: z.array(z.enum(regions)),
  plan: z.enum(plans),
  contract_start: z.string(),
  renewal_date: z.string(),
  annual_contract_value_cents: num,
  account_manager: z.string(),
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
  body: z.string(),
  author_id: z.string().nullable(),
});

const RevenueRow = z.object({
  partner_id: z.string(),
  month: z.string(),
  revenue_usd_cents: num,
});

const toIso = (ts: string): string => new Date(ts).toISOString();

function toPartner(r: z.infer<typeof PartnerRow>): Partner {
  return PartnerSchema.parse({
    id: r.id,
    name: r.name,
    type: r.type,
    region: r.region,
    markets: r.markets,
    plan: r.plan,
    contractStart: r.contract_start,
    renewalDate: r.renewal_date,
    annualContractValue: r.annual_contract_value_cents / 100,
    accountManager: r.account_manager,
    status: r.status,
    physicalCardsEnabled: r.physical_cards_enabled,
  });
}

function toMetric(r: z.infer<typeof DailyMetricRow>): DailyMetric {
  return DailyMetricSchema.parse({
    partnerId: r.partner_id,
    date: r.date,
    cardSpendUsd: r.card_spend_usd_cents / 100,
    activeCards: r.active_cards,
    transactions: r.transactions,
    declineRate: r.decline_rate,
    stablecoinFundingUsd: r.stablecoin_funding_usd_cents / 100,
    fundingAsset: r.funding_asset,
    physicalCardSpendShare: r.physical_card_spend_share,
  });
}

function toEscalation(r: z.infer<typeof EscalationRow>): Escalation {
  return EscalationSchema.parse({
    id: r.id,
    partnerId: r.partner_id,
    openedAt: toIso(r.opened_at),
    resolvedAt: r.resolved_at === null ? null : toIso(r.resolved_at),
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
    body: r.body,
    authorId: r.author_id,
  });
}

function toRevenue(r: z.infer<typeof RevenueRow>): RevenueMonthly {
  return RevenueMonthlySchema.parse({
    partnerId: r.partner_id,
    month: r.month,
    revenueUsd: r.revenue_usd_cents / 100,
  });
}

const PAGE = 1000;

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

export function createSupabaseRepository(db: SupabaseClient): PartnerRepository {
  return {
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

    async listDailyMetrics(partnerId) {
      const rows = await selectAll((from, to) => {
        let q = db.from("daily_metrics").select("*");
        if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
        return q.order("partner_id").order("date").range(from, to);
      });
      return z.array(DailyMetricRow).parse(rows).map(toMetric);
    },

    async listEscalations(partnerId) {
      let q = db.from("escalations").select("*");
      if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
      const { data, error } = await q.order("opened_at", { ascending: false });
      if (error) throw error;
      return z.array(EscalationRow).parse(data).map(toEscalation);
    },

    async listNotes(partnerId) {
      let q = db.from("notes").select("*");
      if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
      const { data, error } = await q.order("created_at", { ascending: false });
      if (error) throw error;
      return z.array(NoteRow).parse(data).map(toNote);
    },

    async listRevenueMonthly(partnerId) {
      let q = db.from("revenue_monthly").select("*");
      if (partnerId !== undefined) q = q.eq("partner_id", partnerId);
      const { data, error } = await q.order("month");
      if (error) throw error;
      return z.array(RevenueRow).parse(data).map(toRevenue);
    },

    async addNote(input: NewNote, authorId) {
      const { data, error } = await db
        .from("notes")
        .insert({
          partner_id: input.partnerId,
          type: input.type,
          body: input.body,
          author_id: authorId,
        })
        .select("*")
        .single();
      if (error) throw error;
      return toNote(NoteRow.parse(data));
    },
  };
}
