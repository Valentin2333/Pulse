import { CalendarCheck, Columns3, List, Rows3 } from "lucide-react";
import type { Metadata } from "next";
import { NavSelect } from "@/components/portfolio/nav-select";
import type { RawSearchParams } from "@/components/portfolio/params";
import { ScopeToggle } from "@/components/portfolio/scope-toggle";
import { effectiveScope } from "@/components/portfolio/url";
import { ForecastSummaryCard } from "@/components/renewals/forecast-summary";
import { type RenewalItem, sortRenewals, toRenewalItem } from "@/components/renewals/items";
import {
  parseRenewalParams,
  renewalSortDir,
  renewalsHref,
  renewalViewLabel,
  renewalViews,
} from "@/components/renewals/params";
import { RenewalBoard } from "@/components/renewals/renewal-board";
import { RenewalTable } from "@/components/renewals/renewal-table";
import { RenewalTimeline } from "@/components/renewals/renewal-timeline";
import { FilterBar, FilterBarCount, FilterBarSpacer } from "@/components/ui/filter-bar";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { LinkTabs } from "@/components/ui/tabs";
import { AS_OF, addDays } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { computeForecast } from "@/lib/domain/forecast";
import { formatCurrencyCompact, formatPercent } from "@/lib/format";
import { getPortfolio } from "@/lib/portfolio";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Renewals" };

/** Forecast and board window, in days from today. */
const WINDOW_DAYS = 120;

const viewIcon = {
  board: <Columns3 aria-hidden="true" />,
  timeline: <Rows3 aria-hidden="true" />,
  table: <List aria-hidden="true" />,
};

export default async function RenewalsPage({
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
  const tasks = await repo.listTasks();
  const params = parseRenewalParams(raw);
  const scope = effectiveScope(params.scope, session.isLead);
  const isMine = scope === "mine";
  const owner = isMine ? "all" : params.owner;

  const summaryBy = new Map(portfolio.partners.map((s) => [s.partner.id, s]));
  const inScope = (ownerId: string) =>
    isMine ? ownerId === session.user.id : owner === "all" || ownerId === owner;

  // Churned partners never show in the pipeline.
  const scopedRenewals = portfolio.renewals.filter((r) => {
    const s = summaryBy.get(r.partnerId);
    return s !== undefined && s.partner.status !== "churned" && inScope(s.partner.ownerId);
  });
  const all: RenewalItem[] = scopedRenewals.flatMap((r) => {
    const s = summaryBy.get(r.partnerId);
    return s ? [toRenewalItem(r, s, tasks, AS_OF)] : [];
  });
  const end = addDays(AS_OF, WINDOW_DAYS);
  const inWindow = all.filter((i) => i.renewalDate >= AS_OF && i.renewalDate <= end);
  // Open renewals that slipped past their date stay visible until they are closed.
  const overdue = all.filter(
    (i) => i.renewalDate < AS_OF && i.stage !== "closed_won" && i.stage !== "closed_lost",
  );
  const pipeline = [...overdue, ...inWindow];
  const forecast = computeForecast(
    scopedRenewals,
    portfolio.partners.map((s) => s.partner),
    AS_OF,
    WINDOW_DAYS,
  );

  const owners = session.team.filter((m) => m.role === "am");
  const mineCount = portfolio.renewals.filter((r) => {
    const s = summaryBy.get(r.partnerId);
    return (
      s !== undefined &&
      s.partner.status !== "churned" &&
      s.partner.ownerId === session.user.id &&
      r.renewalDate >= AS_OF &&
      r.renewalDate <= end
    );
  }).length;

  const ownerName = owners.find((m) => m.id === owner)?.name;
  const who = isMine ? "You have" : ownerName ? `${ownerName} has` : "The team has";
  const description =
    forecast.total.count === 0
      ? `${who} no renewals in the next ${WINDOW_DAYS} days.`
      : `${who} ${forecast.total.count} ${forecast.total.count === 1 ? "renewal" : "renewals"} worth ${formatCurrencyCompact(forecast.total.acv)} in the next ${WINDOW_DAYS} days; ${formatPercent(forecast.expectedRenewalRate, 0)} is expected to renew.`;

  return (
    <>
      <PageHeader
        title="Renewals"
        description={description}
        actions={
          <ScopeToggle
            value={scope}
            mineLabel="Mine"
            allLabel="All"
            hrefs={{
              mine: renewalsHref(params, { scope: "mine", owner: "all" }),
              all: renewalsHref(params, { scope: "all" }),
            }}
            counts={isMine ? { mine: mineCount } : undefined}
          />
        }
      />

      <ForecastSummaryCard forecast={forecast} />

      <LinkTabs
        aria-label="Pipeline views"
        active={params.view}
        className="mb-4"
        items={renewalViews.map((v) => ({
          value: v,
          label: renewalViewLabel[v],
          icon: viewIcon[v],
          href: renewalsHref(params, { view: v }),
        }))}
      />

      <FilterBar aria-label="Filter renewals" className="mb-4">
        {isMine ? null : (
          <NavSelect
            aria-label="Owner"
            value={owner}
            options={[
              { value: "all", label: "All owners", href: renewalsHref(params, { owner: "all" }) },
              ...owners.map((m) => ({
                value: m.id,
                label: m.name,
                href: renewalsHref(params, { owner: m.id }),
              })),
            ]}
          />
        )}
        <FilterBarSpacer />
        <FilterBarCount>
          {params.view === "timeline"
            ? `${all.length} open ${all.length === 1 ? "renewal" : "renewals"}`
            : `${pipeline.length} ${pipeline.length === 1 ? "renewal" : "renewals"} · next ${WINDOW_DAYS} days`}
        </FilterBarCount>
      </FilterBar>

      {params.view !== "timeline" && pipeline.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck />}
          title={`No renewals in the next ${WINDOW_DAYS} days`}
          description="Nothing to prepare yet. The playbook creates kickoff tasks 120 days before each renewal."
        />
      ) : params.view === "board" ? (
        <RenewalBoard items={sortRenewals(pipeline, "date", "asc")} showOwner={!isMine} />
      ) : params.view === "timeline" ? (
        <RenewalTimeline
          items={all.filter((i) => i.stage !== "closed_won" && i.stage !== "closed_lost")}
          showOwner={!isMine}
        />
      ) : (
        <RenewalTable
          items={sortRenewals(pipeline, params.sort, renewalSortDir(params))}
          params={params}
          showOwner={!isMine}
        />
      )}
    </>
  );
}
