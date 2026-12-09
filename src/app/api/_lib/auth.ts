import { createHash, timingSafeEqual } from "node:crypto";
import type { DataSource } from "@/lib/env";

/**
 * Documented demo key for the ingestion and partners APIs. Accepted only in fixture mode when
 * INGEST_API_KEY is not set, so the public demo can be tried with curl. Never in Supabase mode.
 */
export const DEMO_INGEST_KEY = "pulse_demo_key";

export interface AuthEnv {
  dataSource: DataSource;
  ingestApiKey?: string | undefined;
  cronSecret?: string | undefined;
}

export type AuthResult =
  | {
      ok: true;
      /** How the request was let in, for logs and responses. */
      mode: "key" | "demo_key" | "open";
    }
  | { ok: false; status: 401 | 503; error: string };

const blank = (value: string | undefined): boolean => value === undefined || value.trim() === "";

/** Reads the auth-related env vars. Pure: pass `process.env` (or a test object). */
export function authEnv(
  dataSource: DataSource,
  source: Record<string, string | undefined> = process.env,
): AuthEnv {
  return {
    dataSource,
    ingestApiKey: blank(source.INGEST_API_KEY) ? undefined : source.INGEST_API_KEY,
    cronSecret: blank(source.CRON_SECRET) ? undefined : source.CRON_SECRET,
  };
}

/** The token from an `Authorization: Bearer <token>` header, or null. */
export function bearerToken(header: string | null | undefined): string | null {
  if (header === null || header === undefined) return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header.trim());
  return match?.[1] ?? null;
}

/** Constant-time string comparison (hashes first so lengths don't leak either). */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

const MISSING = "Missing or malformed Authorization header. Use: Authorization: Bearer <key>";
const WRONG = "Invalid API key";

/** Bearer auth for /api/v1/*: INGEST_API_KEY, or the demo key in fixture mode when unset. */
export function authorizeApiKey(header: string | null | undefined, env: AuthEnv): AuthResult {
  const token = bearerToken(header);
  if (env.ingestApiKey !== undefined) {
    if (token === null) return { ok: false, status: 401, error: MISSING };
    return safeEqual(token, env.ingestApiKey)
      ? { ok: true, mode: "key" }
      : { ok: false, status: 401, error: WRONG };
  }
  if (env.dataSource === "supabase") {
    return { ok: false, status: 503, error: "The API is not configured: set INGEST_API_KEY." };
  }
  if (token === null) return { ok: false, status: 401, error: MISSING };
  return safeEqual(token, DEMO_INGEST_KEY)
    ? { ok: true, mode: "demo_key" }
    : { ok: false, status: 401, error: WRONG };
}

/**
 * Bearer auth for cron routes (Vercel Cron sends `Authorization: Bearer $CRON_SECRET`).
 * With CRON_SECRET unset the route is open in fixture mode (in-memory demo data only) and
 * refused in Supabase mode.
 */
export function authorizeCron(header: string | null | undefined, env: AuthEnv): AuthResult {
  if (env.cronSecret === undefined) {
    return env.dataSource === "fixture"
      ? { ok: true, mode: "open" }
      : { ok: false, status: 503, error: "Cron is not configured: set CRON_SECRET." };
  }
  const token = bearerToken(header);
  if (token === null) return { ok: false, status: 401, error: MISSING };
  return safeEqual(token, env.cronSecret)
    ? { ok: true, mode: "key" }
    : { ok: false, status: 401, error: WRONG };
}

/** JSON error response for a failed auth check. */
export function authError(result: Extract<AuthResult, { ok: false }>): Response {
  return Response.json(
    { error: result.error },
    {
      status: result.status,
      headers: result.status === 401 ? { "WWW-Authenticate": 'Bearer realm="pulse"' } : {},
    },
  );
}
