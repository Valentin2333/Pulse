import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getRepository, type PartnerRepository } from "@/lib/data";
import { createSupabaseRepository } from "@/lib/data/supabase";
import { readEnv } from "@/lib/env";

export class ApiConfigError extends Error {}

/**
 * Repository for machine-to-machine writes (ingestion API, cron).
 *
 * Fixture mode: the shared in-memory repository, same as `getRepository()`.
 * Supabase mode: RLS only lets authenticated users write and these callers have no browser
 * session, so the routes use a service-role client (SUPABASE_SERVICE_ROLE_KEY, server only).
 * They authenticate the caller with their own bearer secret first.
 */
export async function getWriteRepository(): Promise<PartnerRepository> {
  const env = readEnv();
  if (env.dataSource === "fixture") return getRepository();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (env.supabaseUrl === undefined || serviceKey === undefined || serviceKey.trim() === "") {
    throw new ApiConfigError("Writes need SUPABASE_SERVICE_ROLE_KEY in Supabase mode.");
  }
  return createSupabaseRepository(
    createClient(env.supabaseUrl, serviceKey, { auth: { persistSession: false } }),
  );
}

/** 503 for configuration problems, 500 (without internals) for everything else. */
export function serverError(err: unknown): Response {
  if (err instanceof ApiConfigError) {
    return Response.json({ error: err.message }, { status: 503 });
  }
  console.error(err);
  return Response.json({ error: "Internal error" }, { status: 500 });
}
