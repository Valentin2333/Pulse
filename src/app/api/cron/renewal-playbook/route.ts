import { authEnv, authError, authorizeCron } from "@/app/api/_lib/auth";
import { getWriteRepository, serverError } from "@/app/api/_lib/repository";
import { AS_OF } from "@/lib/as-of";
import { duePlaybookTasks } from "@/lib/domain";
import { readEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/renewal-playbook — daily (see vercel.json).
 *
 * Auth: `Authorization: Bearer <CRON_SECRET>` (Vercel Cron sends it). With CRON_SECRET unset the
 * route is open in fixture mode (it only touches in-memory demo data) and refused in Supabase mode.
 * Creates the renewal-playbook tasks that are due (T-120 … T-14) for every non-churned partner.
 * Idempotent: a milestone is created at most once per partner and renewal date.
 */
export async function GET(request: Request): Promise<Response> {
  const env = readEnv();
  const auth = authorizeCron(request.headers.get("authorization"), authEnv(env.dataSource));
  if (!auth.ok) return authError(auth);
  try {
    const repo = await getWriteRepository();
    const [partners, renewals, tasks] = await Promise.all([
      repo.listPartners(),
      repo.listRenewals(),
      repo.listTasks(),
    ]);
    const renewalBy = new Map(renewals.map((r) => [r.partnerId, r]));
    const existing = new Set(tasks.map((t) => t.id));
    const created: { id: string; partnerId: string | null; title: string; dueDate: string }[] = [];

    for (const partner of partners) {
      const renewal = renewalBy.get(partner.id);
      if (partner.status === "churned" || renewal === undefined) continue;
      const own = tasks.filter((t) => t.partnerId === partner.id);
      for (const input of duePlaybookTasks(partner, renewal, own, AS_OF)) {
        const task = await repo.addTask(input);
        if (existing.has(task.id)) continue;
        existing.add(task.id);
        created.push({
          id: task.id,
          partnerId: task.partnerId,
          title: task.title,
          dueDate: task.dueDate,
        });
      }
    }
    return Response.json({
      asOf: AS_OF,
      created: created.length,
      tasks: created,
      ...(auth.mode === "open"
        ? { note: "CRON_SECRET is not set: open in fixture mode only (in-memory demo data)." }
        : {}),
    });
  } catch (err) {
    return serverError(err);
  }
}
