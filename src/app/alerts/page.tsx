import { BellOff } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { z } from "zod";
import { AlertItem } from "@/components/alerts/alert-item";
import { ruleLabel, severityLabel, severityRank } from "@/components/ui/labels";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import type { AlertRule } from "@/lib/analytics/types";
import { getPortfolio } from "@/lib/portfolio";
import { severities } from "@/lib/schemas";

export const metadata: Metadata = { title: "Alerts" };

const rules = [
  "SPEND_DROP",
  "DECLINE_RATE",
  "RENEWAL_WITH_ESCALATIONS",
  "NO_RECENT_CONTACT",
] as const satisfies readonly AlertRule[];

const AlertParamsSchema = z.object({
  rule: z.enum(["all", ...rules]).catch("all"),
  severity: z.enum(["all", ...severities]).catch("all"),
});
type AlertParams = z.infer<typeof AlertParamsSchema>;

function href(params: AlertParams, overrides: Partial<AlertParams>): Route {
  const merged = { ...params, ...overrides };
  const search = new URLSearchParams();
  if (merged.rule !== "all") search.set("rule", merged.rule);
  if (merged.severity !== "all") search.set("severity", merged.severity);
  const qs = search.toString();
  return (qs === "" ? "/alerts" : `/alerts?${qs}`) as Route;
}

function Chip({
  to,
  active,
  label,
  count,
}: {
  to: Route;
  active: boolean;
  label: string;
  count: number;
}) {
  return (
    <Link
      href={to}
      scroll={false}
      replace
      aria-current={active ? "true" : undefined}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 font-medium text-xs transition-colors ${
        active
          ? "border-fg bg-fg text-bg"
          : "border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg"
      }`}
    >
      {label}
      <span className={`tabular ${active ? "opacity-70" : "text-fg-subtle"}`}>{count}</span>
    </Link>
  );
}

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [portfolio, raw] = await Promise.all([getPortfolio(), searchParams]);
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const params = AlertParamsSchema.parse({ rule: first(raw.rule), severity: first(raw.severity) });

  const names = new Map(portfolio.partners.map((s) => [s.partner.id, s.partner.name]));
  const all = portfolio.partners
    .filter((s) => s.partner.status !== "churned")
    .flatMap((s) => s.alerts);
  const bySeverity = all.filter((a) => params.severity === "all" || a.severity === params.severity);
  const byRule = all.filter((a) => params.rule === "all" || a.rule === params.rule);
  const visible = bySeverity
    .filter((a) => params.rule === "all" || a.rule === params.rule)
    .sort(
      (a, b) =>
        severityRank[a.severity] - severityRank[b.severity] ||
        (names.get(a.partnerId) ?? "").localeCompare(names.get(b.partnerId) ?? ""),
    );
  const partnersAffected = new Set(all.map((a) => a.partnerId)).size;

  return (
    <>
      <PageHeader
        title="Alerts"
        description={`${all.length} active churn ${all.length === 1 ? "signal" : "signals"} across ${partnersAffected} ${partnersAffected === 1 ? "partner" : "partners"}, most severe first.`}
      />

      <nav
        aria-label="Filter alerts"
        className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:gap-6"
      >
        <div className="flex min-w-0 flex-col gap-1.5 md:flex-row md:items-center md:gap-2">
          <span className="font-medium text-fg-subtle text-xs">Severity</span>
          <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
            <Chip
              to={href(params, { severity: "all" })}
              active={params.severity === "all"}
              label="All"
              count={byRule.length}
            />
            {[...severities].reverse().map((s) => (
              <Chip
                key={s}
                to={href(params, { severity: s })}
                active={params.severity === s}
                label={severityLabel[s]}
                count={byRule.filter((a) => a.severity === s).length}
              />
            ))}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 md:flex-row md:items-center md:gap-2">
          <span className="font-medium text-fg-subtle text-xs">Rule</span>
          <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            <Chip
              to={href(params, { rule: "all" })}
              active={params.rule === "all"}
              label="All"
              count={bySeverity.length}
            />
            {rules.map((r) => (
              <Chip
                key={r}
                to={href(params, { rule: r })}
                active={params.rule === r}
                label={ruleLabel[r]}
                count={bySeverity.filter((a) => a.rule === r).length}
              />
            ))}
          </div>
        </div>
      </nav>

      {visible.length === 0 ? (
        <EmptyState icon={<BellOff className="size-5" />} title="No alerts match">
          {all.length === 0 ? (
            "Every partner is within thresholds."
          ) : (
            <Link href="/alerts" className="font-medium text-accent-fg hover:underline">
              Clear filters
            </Link>
          )}
        </EmptyState>
      ) : (
        <ul
          className="grid grid-cols-1 gap-2.5 xl:grid-cols-2"
          aria-label="Active alerts"
          data-testid="alerts-list"
        >
          {visible.map((a) => (
            <AlertItem
              key={a.id}
              alert={a}
              partnerName={names.get(a.partnerId) ?? "Unknown partner"}
            />
          ))}
        </ul>
      )}
    </>
  );
}
