import { z } from "zod";
import { authEnv, authError, authorizeApiKey } from "@/app/api/_lib/auth";
import { getWriteRepository, serverError } from "@/app/api/_lib/repository";
import { nowIso } from "@/lib/as-of";
import { readEnv } from "@/lib/env";
import { DailyMetricSchema } from "@/lib/schemas";
import type { ImportError } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Max rows per request. Larger payloads get 413; split them into several calls. */
const MAX_ROWS = 5_000;
/** Issues returned (and stored on the import job) per failed request. */
const MAX_ISSUES = 50;

const Envelope = z.object({ rows: z.array(z.unknown()) });
const Rows = z.array(DailyMetricSchema);

/**
 * POST /api/v1/ingest/daily-metrics
 *
 * Auth: `Authorization: Bearer <INGEST_API_KEY>`. In fixture mode without INGEST_API_KEY the
 * documented demo key `pulse_demo_key` is accepted instead (never in Supabase mode).
 * Body: `{ "rows": DailyMetric[] }` (≤ 5,000). Rows are upserted by (partnerId, date).
 * Responses: 200 `{ accepted, importJobId }` · 400 `{ error, issues[] }` · 401 · 413 · 503.
 * Every validated request (accepted or rejected) is recorded as an import job named "api".
 */
export async function POST(request: Request): Promise<Response> {
  const env = readEnv();
  const auth = authorizeApiKey(request.headers.get("authorization"), authEnv(env.dataSource));
  if (!auth.ok) return authError(auth);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Body must be JSON: { "rows": [...] }' }, { status: 400 });
  }
  const envelope = Envelope.safeParse(body);
  if (!envelope.success) {
    return Response.json(
      { error: 'Body must be an object with a "rows" array', issues: toIssues(envelope.error) },
      { status: 400 },
    );
  }
  const total = envelope.data.rows.length;
  if (total > MAX_ROWS) {
    return Response.json(
      { error: `Too many rows: ${total}. Send at most ${MAX_ROWS} per request.` },
      { status: 413 },
    );
  }
  if (total === 0) {
    return Response.json({ error: '"rows" is empty', issues: [] }, { status: 400 });
  }

  try {
    const repo = await getWriteRepository();
    const parsed = Rows.safeParse(envelope.data.rows);
    let issues: Issue[] = parsed.success ? [] : toIssues(parsed.error, ["rows"]);
    if (parsed.success) {
      const known = new Set((await repo.listPartners()).map((p) => p.id));
      issues = parsed.data.flatMap((row, i): Issue[] =>
        known.has(row.partnerId)
          ? []
          : [{ path: `rows.${i}.partnerId`, message: `Unknown partner ${row.partnerId}` }],
      );
    }
    if (!parsed.success || issues.length > 0) {
      const capped = issues.slice(0, MAX_ISSUES);
      await repo.addImportJob({
        kind: "daily_metrics",
        filename: "api",
        totalRows: total,
        acceptedRows: 0,
        rejectedRows: total,
        status: "failed",
        errors: capped.map(toImportError),
        createdBy: null,
      });
      return Response.json(
        {
          error: "Validation failed. Nothing was written.",
          issueCount: issues.length,
          issues: capped,
        },
        { status: 400 },
      );
    }

    const accepted = await repo.upsertDailyMetrics(parsed.data);
    const job = await repo.addImportJob({
      kind: "daily_metrics",
      filename: "api",
      totalRows: total,
      acceptedRows: accepted,
      // Duplicate (partnerId, date) keys in one request collapse to one row (last wins).
      rejectedRows: 0,
      status: "completed",
      errors: [],
      createdBy: null,
    });
    await touchApiConnector(repo, accepted);
    return Response.json({ accepted, importJobId: job.id, demoKey: auth.mode === "demo_key" });
  } catch (err) {
    return serverError(err);
  }
}

interface Issue {
  path: string;
  message: string;
}

function toIssues(error: z.ZodError, prefix: (string | number)[] = []): Issue[] {
  return error.issues.map((i) => ({
    path: [...prefix, ...i.path.map(String)].join(".") || "(body)",
    message: i.message,
  }));
}

/** "rows.12.cardSpendUsd" → row 13 (1-based), field "cardSpendUsd". */
function toImportError(issue: Issue): ImportError {
  const match = /^rows\.(\d+)(?:\.(.+))?$/.exec(issue.path);
  return {
    row: match?.[1] === undefined ? 0 : Number(match[1]) + 1,
    field: match?.[2] ?? null,
    message: issue.message,
  };
}

/** Keeps the "Ingestion API" connector card in the data hub honest. Best effort. */
async function touchApiConnector(
  repo: Awaited<ReturnType<typeof getWriteRepository>>,
  accepted: number,
): Promise<void> {
  try {
    const api = (await repo.listConnectors()).find((c) => c.kind === "api");
    if (api === undefined) return;
    await repo.updateConnector(api.id, {
      status: "connected",
      lastSyncAt: nowIso(),
      recordsSynced: api.recordsSynced + accepted,
    });
  } catch (err) {
    console.error("Could not update the API connector", err);
  }
}
