import { readEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 *
 * No auth. Liveness/readiness probe for containers: reports the configured data source without
 * touching the repository, so it stays cheap and never depends on the database.
 */
export function GET(): Response {
  return Response.json(
    { status: "ok", dataSource: readEnv().dataSource },
    { headers: { "Cache-Control": "no-store" } },
  );
}
