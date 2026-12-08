/**
 * Writes the deterministic seed dataset to Supabase (replacing existing rows).
 * Usage: npm run seed   (needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)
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
    if (error) throw new Error(`insert ${table}: ${error.message}`);
  }
  console.log(`  ${table}: ${rows.length} rows`);
}

async function main(): Promise<void> {
  const data = generateDataset(DEFAULT_SEED);
  console.log(`Seeding Supabase with seed ${DEFAULT_SEED}…`);

  // Children first, then partners.
  await clear("notes", "id");
  await clear("escalations", "id");
  await clear("revenue_monthly", "partner_id");
  await clear("daily_metrics", "partner_id");
  await clear("partners", "id");

  await insert(
    "partners",
    data.partners.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      region: p.region,
      markets: p.markets,
      plan: p.plan,
      contract_start: p.contractStart,
      renewal_date: p.renewalDate,
      annual_contract_value_cents: cents(p.annualContractValue),
      account_manager: p.accountManager,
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
    "notes",
    data.notes.map((n) => ({
      id: n.id,
      partner_id: n.partnerId,
      created_at: n.createdAt,
      type: n.type,
      body: n.body,
      author_id: n.authorId,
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
  console.log("Done.");
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
