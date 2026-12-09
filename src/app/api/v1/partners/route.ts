import { authEnv, authError, authorizeApiKey } from "@/app/api/_lib/auth";
import { serverError } from "@/app/api/_lib/repository";
import { readEnv } from "@/lib/env";
import { getPortfolio } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/partners
 *
 * Auth: same bearer key as the ingestion API (`INGEST_API_KEY`, or `pulse_demo_key` in fixture
 * mode when unset). Returns every partner with its health score and band, risk level, owner,
 * renewal and alert count, computed as of the demo date.
 */
export async function GET(request: Request): Promise<Response> {
  const auth = authorizeApiKey(request.headers.get("authorization"), authEnv(readEnv().dataSource));
  if (!auth.ok) return authError(auth);
  try {
    const portfolio = await getPortfolio();
    return Response.json({
      asOf: portfolio.asOf,
      count: portfolio.partners.length,
      partners: portfolio.partners.map((s) => ({
        id: s.partner.id,
        name: s.partner.name,
        type: s.partner.type,
        region: s.partner.region,
        tier: s.partner.tier,
        plan: s.partner.plan,
        status: s.partner.status,
        annualContractValue: s.partner.annualContractValue,
        owner: s.owner === undefined ? null : { id: s.owner.id, name: s.owner.name },
        renewalDate: s.partner.renewalDate,
        daysToRenewal: s.daysToRenewal,
        renewal:
          s.renewal === null ? null : { stage: s.renewal.stage, forecast: s.renewal.forecast },
        health: { score: s.health.score, band: s.health.band },
        risk: s.risk,
        spend30d: s.spend.last30,
        spendChange: s.spend.change,
        activeAlerts: s.alerts.map((a) => a.rule),
        openEscalations: s.openEscalations,
      })),
    });
  } catch (err) {
    return serverError(err);
  }
}
