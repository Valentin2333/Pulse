import type { Metadata } from "next";
import { CsvButton } from "@/components/portfolio/csv-button";
import { PortfolioFilterBar } from "@/components/portfolio/filter-bar";
import { KpiTiles } from "@/components/portfolio/kpi-tiles";
import {
  DEFAULT_PARAMS,
  parsePortfolioParams,
  portfolioHref,
  type RawSearchParams,
  viewLabel,
  views,
} from "@/components/portfolio/params";
import { PartnerTable } from "@/components/portfolio/partner-table";
import { filterAndSort, type PartnerRow, toRow, viewCounts } from "@/components/portfolio/rows";
import { ScopeToggle } from "@/components/portfolio/scope-toggle";
import { effectiveScope } from "@/components/portfolio/url";
import { forecastLabel, stageLabel, tierLabel, typeLabel } from "@/components/ui/labels";
import { PageHeader } from "@/components/ui/page-header";
import { LinkTabs } from "@/components/ui/tabs";
import { AS_OF } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { stakeholderGaps } from "@/lib/domain/stakeholders";
import { getPortfolio } from "@/lib/portfolio";
import { getSession } from "@/lib/session";
import type { Contact } from "@/lib/types";

export const metadata: Metadata = { title: "Partners" };

function csvRows(rows: PartnerRow[]): string[][] {
  return [
    [
      "Partner",
      "Type",
      "Tier",
      "Region",
      "Status",
      "Owner",
      "Health score",
      "Health band",
      "Risk",
      "Spend 30d (USD)",
      "Spend change 30d",
      "Active cards",
      "ACV (USD)",
      "Renewal date",
      "Days to renewal",
      "Renewal stage",
      "Forecast",
      "Active alerts",
    ],
    ...rows.map((r) => [
      r.name,
      typeLabel[r.type],
      tierLabel[r.tier],
      r.region,
      r.status,
      r.ownerName,
      String(r.healthScore),
      r.band,
      r.risk,
      String(Math.round(r.spend30)),
      r.spendChange.toFixed(4),
      String(r.activeCards),
      String(Math.round(r.acv)),
      r.renewalDate,
      String(r.daysToRenewal),
      r.stage === null ? "" : stageLabel[r.stage],
      r.forecast === null ? "" : forecastLabel[r.forecast],
      String(r.alerts),
    ]),
  ];
}

export default async function PortfolioPage({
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
  const contacts = await repo.listContacts();
  const params = parsePortfolioParams(raw);
  const scope = effectiveScope(params.scope, session.isLead);
  const isMine = scope === "mine";

  const contactsBy = new Map<string, Contact[]>();
  for (const c of contacts)
    contactsBy.set(c.partnerId, [...(contactsBy.get(c.partnerId) ?? []), c]);

  const mine = portfolio.partners.filter((s) => s.partner.ownerId === session.user.id);
  const scoped = isMine ? mine : portfolio.partners;
  const allRows = scoped.map((s) =>
    toRow(
      s,
      AS_OF,
      stakeholderGaps(contactsBy.get(s.partner.id) ?? [], AS_OF, s.partner.tier).some(
        (g) => g.kind === "single_threaded",
      ),
    ),
  );
  // "My book" ignores the owner filter (it is always you).
  const effective = isMine ? { ...params, owner: "all" as const } : params;
  const rows = filterAndSort(allRows, effective);
  const counts = viewCounts(allRows, effective);
  const liveCount = (list: typeof scoped) =>
    list.filter((s) => s.partner.status !== "churned").length;

  const owners = session.team
    .filter((m) => m.role === "am")
    .map((m) => ({ id: m.id, name: m.name }));
  const ownerName = owners.find((o) => o.id === effective.owner)?.name;

  const description = isMine
    ? `Your book: ${liveCount(mine)} live accounts. Health and alerts are recomputed daily from card metrics.`
    : ownerName
      ? `${ownerName}'s book, viewed from the whole team's ${liveCount(portfolio.partners)} live accounts.`
      : `All ${liveCount(portfolio.partners)} live accounts across the team. Health and alerts are recomputed daily from card metrics.`;

  return (
    <>
      <PageHeader
        title="Partners"
        description={description}
        actions={
          <ScopeToggle
            value={scope}
            hrefs={{
              mine: portfolioHref(params, { scope: "mine", owner: "all" }),
              all: portfolioHref(params, { scope: "all" }),
            }}
            counts={{ mine: liveCount(mine), all: liveCount(portfolio.partners) }}
          />
        }
      />
      <KpiTiles
        summaries={
          isMine || effective.owner === "all"
            ? scoped
            : scoped.filter((s) => s.partner.ownerId === effective.owner)
        }
        attentionHref={portfolioHref(params, { view: "attention" })}
      />

      <section aria-labelledby="partners-heading" className="mt-8 md:mt-10">
        <h2 id="partners-heading" className="sr-only">
          Partner list
        </h2>
        <LinkTabs
          aria-label="Quick views"
          active={params.view}
          className="mb-4"
          items={views.map((v) => ({
            value: v,
            label: viewLabel[v],
            href: portfolioHref(params, { view: v }),
            count: v === "all" ? undefined : counts[v],
          }))}
        />
        <PortfolioFilterBar
          params={effective}
          total={rows.length}
          owners={owners}
          showOwner={!isMine}
          actions={
            <CsvButton
              rows={csvRows(rows)}
              filename={`partners-${scope}-${params.view}-${AS_OF}.csv`}
            />
          }
        />
        <PartnerTable
          rows={rows}
          params={effective}
          showOwner={!isMine}
          resetHref={portfolioHref({ ...DEFAULT_PARAMS, scope: params.scope })}
        />
      </section>
    </>
  );
}
