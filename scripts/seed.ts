/**
 * Writes the deterministic seed dataset to Supabase (replacing existing rows).
 * Usage: npm run seed   (needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY;
 * run migrations 0001 and 0002 first). Uses the service role, so RLS does not apply.
 */
import { existsSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { DEFAULT_SEED, generateDataset } from "../src/seed/generate";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const EnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

const env = EnvSchema.safeParse(process.env);
if (!env.success) {
  console.error(
    "Missing or invalid env: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. in .env.local).",
  );
  console.error(z.prettifyError(env.error));
  process.exit(1);
}

const BATCH = 500;
const cents = (usd: number): number => Math.round(usd * 100);

const db: SupabaseClient = createClient(
  env.data.NEXT_PUBLIC_SUPABASE_URL,
  env.data.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

/** PostgREST refuses unfiltered deletes, so match every row via a non-null key. */
async function clear(table: string, key: string): Promise<void> {
  const { error } = await db.from(table).delete().not(key, "is", null);
  if (error) throw new Error(`delete ${table}: ${error.message}`);
}

async function insert(table: string, rows: Record<string, unknown>[]): Promise<void> {
  for (let i = 0; i < rows.length; i += BATCH) {
    const { error } = await db.from(table).insert(rows.slice(i, i + BATCH));
    if (error) {
      const detail = error.details ? ` (${error.details})` : "";
      throw new Error(`insert ${table} rows ${i + 1}–${i + BATCH}: ${error.message}${detail}`);
    }
  }
  console.log(`  ${table}: ${rows.length} rows`);
}

/** Children before parents, so foreign keys never block a delete. */
const CLEAR_ORDER: [table: string, key: string][] = [
  ["tasks", "id"],
  ["renewals", "id"],
  ["notes", "id"],
  ["contacts", "id"],
  ["import_jobs", "id"],
  ["connectors", "id"],
  ["escalations", "id"],
  ["revenue_monthly", "partner_id"],
  ["daily_metrics", "partner_id"],
  ["partners", "id"],
  ["team_members", "id"],
];

async function main(): Promise<void> {
  const data = generateDataset(DEFAULT_SEED);
  console.log(`Seeding Supabase with seed ${DEFAULT_SEED}…`);

  for (const [table, key] of CLEAR_ORDER) await clear(table, key);

  // Parents first: team → partners → everything that references them.
  await insert(
    "team_members",
    data.team.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      role: m.role,
      region: m.region,
      title: m.title,
    })),
  );
  await insert(
    "partners",
    data.partners.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      region: p.region,
      markets: p.markets,
      plan: p.plan,
      tier: p.tier,
      contract_start: p.contractStart,
      renewal_date: p.renewalDate,
      annual_contract_value_cents: cents(p.annualContractValue),
      owner_id: p.ownerId,
      status: p.status,
      physical_cards_enabled: p.physicalCardsEnabled,
    })),
  );
  await insert(
    "daily_metrics",
    data.dailyMetrics.map((m) => ({
      partner_id: m.partnerId,
      date: m.date,
      card_spend_usd_cents: cents(m.cardSpendUsd),
      active_cards: m.activeCards,
      transactions: m.transactions,
      decline_rate: m.declineRate,
      stablecoin_funding_usd_cents: cents(m.stablecoinFundingUsd),
      funding_asset: m.fundingAsset,
      physical_card_spend_share: m.physicalCardSpendShare,
    })),
  );
  await insert(
    "escalations",
    data.escalations.map((e) => ({
      id: e.id,
      partner_id: e.partnerId,
      opened_at: e.openedAt,
      resolved_at: e.resolvedAt,
      severity: e.severity,
      team: e.team,
      summary: e.summary,
    })),
  );
  await insert(
    "revenue_monthly",
    data.revenueMonthly.map((r) => ({
      partner_id: r.partnerId,
      month: r.month,
      revenue_usd_cents: cents(r.revenueUsd),
    })),
  );
  // Contacts before notes (notes.contact_id references contacts).
  await insert(
    "contacts",
    data.contacts.map((c) => ({
      id: c.id,
      partner_id: c.partnerId,
      name: c.name,
      title: c.title,
      email: c.email,
      role: c.role,
      sentiment: c.sentiment,
      is_primary: c.isPrimary,
      last_contacted_at: c.lastContactedAt,
    })),
  );
  await insert(
    "notes",
    data.notes.map((n) => ({
      id: n.id,
      partner_id: n.partnerId,
      created_at: n.createdAt,
      type: n.type,
      subject: n.subject,
      body: n.body,
      author_id: n.authorId,
      contact_id: n.contactId,
    })),
  );
  await insert(
    "renewals",
    data.renewals.map((r) => ({
      id: r.id,
      partner_id: r.partnerId,
      renewal_date: r.renewalDate,
      current_acv_cents: cents(r.currentAcv),
      proposed_acv_cents: r.proposedAcv === null ? null : cents(r.proposedAcv),
      stage: r.stage,
      forecast: r.forecast,
      next_step: r.nextStep,
      updated_at: r.updatedAt,
    })),
  );
  await insert(
    "tasks",
    data.tasks.map((t) => ({
      id: t.id,
      partner_id: t.partnerId,
      owner_id: t.ownerId,
      title: t.title,
      description: t.description,
      due_date: t.dueDate,
      remind_at: t.remindAt,
      priority: t.priority,
      status: t.status,
      source: t.source,
      playbook_key: t.playbookKey,
      snoozed_until: t.snoozedUntil,
      created_at: t.createdAt,
      completed_at: t.completedAt,
    })),
  );
  await insert(
    "import_jobs",
    data.importJobs.map((j) => ({
      id: j.id,
      kind: j.kind,
      filename: j.filename,
      total_rows: j.totalRows,
      accepted_rows: j.acceptedRows,
      rejected_rows: j.rejectedRows,
      status: j.status,
      errors: j.errors,
      created_by: j.createdBy,
      created_at: j.createdAt,
    })),
  );
  await insert(
    "connectors",
    data.connectors.map((c) => ({
      id: c.id,
      kind: c.kind,
      name: c.name,
      description: c.description,
      status: c.status,
      last_sync_at: c.lastSyncAt,
      records_synced: c.recordsSynced,
      simulated: c.simulated,
    })),
  );
  console.log("Done.");
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
