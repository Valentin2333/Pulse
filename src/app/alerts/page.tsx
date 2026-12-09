import { BellOff, CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { AlertInbox, type InboxAlert } from "@/components/alerts/alert-inbox";
import { evidenceChips } from "@/components/alerts/evidence";
import { NavSelect } from "@/components/portfolio/nav-select";
import { ScopeToggle } from "@/components/portfolio/scope-toggle";
import {
  buildHref,
  effectiveScope,
  firstValues,
  type RawSearchParams,
  ScopeParam,
} from "@/components/portfolio/url";
import { route } from "@/components/shell/nav-config";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { FilterBar, FilterBarCount, FilterBarSpacer } from "@/components/ui/filter-bar";
import { ruleLabel, severityLabel, severityRank } from "@/components/ui/labels";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { StatGrid, StatTile } from "@/components/ui/stat-tile";
import type { AlertRule } from "@/lib/analytics/types";
import { AS_OF, addDays } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { getPortfolio } from "@/lib/portfolio";
import { severities } from "@/lib/schemas";
import { getSession } from "@/lib/session";
import type { Severity } from "@/lib/types";

export const metadata: Metadata = { title: "Alerts" };

const rules = [
  "SPEND_DROP",
  "DECLINE_RATE",
  "RENEWAL_WITH_ESCALATIONS",
  "NO_RECENT_CONTACT",
] as const satisfies readonly AlertRule[];

const AlertParamsSchema = z.object({
  scope: ScopeParam,
  rule: z.enum(["all", ...rules]).catch("all"),
  severity: z.enum(["all", ...severities]).catch("all"),
});
type AlertParams = z.infer<typeof AlertParamsSchema>;
const DEFAULTS: AlertParams = AlertParamsSchema.parse({});

function alertsHref(params: AlertParams, overrides: Partial<AlertParams> = {}): string {
  return buildHref("/alerts", { ...params, ...overrides }, DEFAULTS);
}

/** Days to act, by severity, for tasks created from an alert. */
const DUE_IN: Record<Severity, number> = { high: 1, med: 3, low: 7 };

/** Prefix that ties an alert task to its rule (used to detect an existing task). */
function taskPrefix(rule: AlertRule): string {
  return `${ruleLabel[rule]}:`;
}

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const [portfolio, session, repo, raw] = await Promise.all([
    getPortfolio(),
    getSession(),
    getRepository(),
    searchParams,
  ]);
  const tasks = await repo.listTasks({ status: "open" });
  const params = AlertParamsSchema.parse(firstValues(raw));
  const scope = effectiveScope(params.scope, session.isLead);
  const isMine = scope === "mine";

  const scoped = portfolio.partners.filter(
    (s) => s.partner.status !== "churned" && (!isMine || s.partner.ownerId === session.user.id),
  );
  const alertTasks = tasks.filter((t) => t.source === "alert" && t.partnerId !== null);

  const all: InboxAlert[] = scoped
    .flatMap((s) =>
      s.alerts.map((alert): InboxAlert => {
        const prefix = taskPrefix(alert.rule);
        return {
          alert,
          partnerName: s.partner.name,
          tier: s.partner.tier,
          acv: s.partner.annualContractValue,
          ownerName: s.owner?.name ?? "Unassigned",
          chips: evidenceChips(alert),
          taskTitle: `${prefix} ${alert.title} · ${s.partner.name}`.slice(0, 200),
          taskDueDate: addDays(AS_OF, DUE_IN[alert.severity]),
          hasTask: alertTasks.some(
            (t) => t.partnerId === alert.partnerId && t.title.startsWith(prefix),
          ),
        };
      }),
    )
    .sort(
      (a, b) =>
        severityRank[a.alert.severity] - severityRank[b.alert.severity] ||
        b.acv - a.acv ||
        a.partnerName.localeCompare(b.partnerName),
    );

  const bySeverity = all.filter(
    (i) => params.severity === "all" || i.alert.severity === params.severity,
  );
  const visible = bySeverity.filter((i) => params.rule === "all" || i.alert.rule === params.rule);
  const partnersAffected = new Set(all.map((i) => i.alert.partnerId)).size;
  const untriaged = all.filter((i) => !i.hasTask).length;
  const filtered = params.rule !== "all" || params.severity !== "all";

  const count = (list: InboxAlert[], severity: Severity) =>
    list.filter((i) => i.alert.severity === severity).length;

  return (
    <>
      <PageHeader
        title="Alerts"
        description={
          all.length === 0
            ? "No active churn signals. Every account in scope is within thresholds."
            : `${all.length} active ${all.length === 1 ? "signal" : "signals"} across ${partnersAffected} ${partnersAffected === 1 ? "account" : "accounts"}${isMine ? " in your book" : ""}; ${untriaged} without a follow-up task.`
        }
        actions={
          <ScopeToggle
            value={scope}
            mineLabel="My book"
            allLabel="All accounts"
            hrefs={{
              mine: alertsHref(params, { scope: "mine" }),
              all: alertsHref(params, { scope: "all" }),
            }}
          />
        }
      />

      <StatGrid columns={4} className="mb-6">
        {rules.map((rule) => {
          const list = bySeverity.filter((i) => i.alert.rule === rule);
          const active = params.rule === rule;
          const high = count(list, "high");
          return (
            <StatTile
              key={rule}
              data-testid={`kpi-rule-${rule.toLowerCase()}`}
              label={ruleLabel[rule]}
              value={list.length}
              hint={
                high > 0 ? `${high} high severity` : list.length === 0 ? "None" : "No high severity"
              }
              href={alertsHref(params, { rule: active ? "all" : rule })}
              className={cn(active && "border-accent ring-1 ring-accent")}
            />
          );
        })}
      </StatGrid>

      <FilterBar aria-label="Filter alerts" className="mb-5">
        <NavSelect
          aria-label="Rule"
          value={params.rule}
          options={[
            { value: "all", label: "All rules", href: alertsHref(params, { rule: "all" }) },
            ...rules.map((r) => ({
              value: r,
              label: ruleLabel[r],
              href: alertsHref(params, { rule: r }),
            })),
          ]}
        />
        <NavSelect
          aria-label="Severity"
          value={params.severity}
          options={[
            {
              value: "all",
              label: "All severities",
              href: alertsHref(params, { severity: "all" }),
            },
            ...[...severities].reverse().map((s) => ({
              value: s,
              label: `${severityLabel[s]} (${count(
                all.filter((i) => params.rule === "all" || i.alert.rule === params.rule),
                s,
              )})`,
              href: alertsHref(params, { severity: s }),
            })),
          ]}
        />
        {filtered ? (
          <Link
            href={route(alertsHref({ ...DEFAULTS, scope: params.scope }))}
            scroll={false}
            className={buttonClass({ size: "sm", variant: "ghost" })}
          >
            Clear
          </Link>
        ) : null}
        <FilterBarSpacer />
        <FilterBarCount>
          {visible.length} of {all.length} {all.length === 1 ? "alert" : "alerts"}
        </FilterBarCount>
      </FilterBar>

      {visible.length === 0 ? (
        all.length === 0 ? (
          <EmptyState icon={<CheckCircle2 />} title="All clear">
            No account in {isMine ? "your book" : "the team"} is breaching an alert threshold.
            Alerts are recomputed daily from card metrics, escalations and the activity log.
          </EmptyState>
        ) : (
          <EmptyState
            icon={<BellOff />}
            title="No alerts match"
            description="Nothing matches this rule and severity."
            action={
              <Link
                href={route(alertsHref({ ...DEFAULTS, scope: params.scope }))}
                className={buttonClass({ size: "sm" })}
              >
                Clear filters
              </Link>
            }
          />
        )
      ) : (
        <AlertInbox items={visible} showOwner={!isMine} />
      )}
    </>
  );
}
