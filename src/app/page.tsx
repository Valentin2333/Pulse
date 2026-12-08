import { FilterBar } from "@/components/portfolio/filter-bar";
import { KpiTiles } from "@/components/portfolio/kpi-tiles";
import { parsePortfolioParams, type RawSearchParams } from "@/components/portfolio/params";
import { PartnerTable } from "@/components/portfolio/partner-table";
import { filterAndSort } from "@/components/portfolio/sort";
import { PageHeader } from "@/components/ui/page-header";
import { getPortfolio } from "@/lib/portfolio";

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const [portfolio, raw] = await Promise.all([getPortfolio(), searchParams]);
  const params = parsePortfolioParams(raw);
  const rows = filterAndSort(portfolio.partners, params);
  const live = portfolio.partners.filter((p) => p.partner.status !== "churned").length;

  return (
    <>
      <PageHeader
        title="Portfolio"
        description={`Health, spend and renewals across ${live} active partners. Scores and alerts are recomputed from daily card metrics.`}
      />
      <KpiTiles kpis={portfolio.kpis} livePartners={live} />
      <section aria-labelledby="partners-heading" className="mt-8 flex flex-col gap-3 md:mt-10">
        <h2 id="partners-heading" className="font-semibold text-base text-fg tracking-tight">
          Partners
        </h2>
        <FilterBar params={params} total={rows.length} />
        <PartnerTable rows={rows} params={params} />
      </section>
    </>
  );
}
