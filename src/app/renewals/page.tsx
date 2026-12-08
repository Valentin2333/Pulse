import { CalendarCheck, CircleAlert } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { HealthBadge, RiskBadge } from "@/components/ui/badge";
import { severityRank } from "@/components/ui/labels";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { formatCurrencyCompact, formatDate, formatDayCount } from "@/lib/format";
import { getPortfolio, type PartnerSummary } from "@/lib/portfolio";

export const metadata: Metadata = { title: "Renewals" };

const BUCKETS = [
  { id: "0-30", label: "0–30 days", min: 0, max: 30 },
  { id: "31-60", label: "31–60 days", min: 31, max: 60 },
  { id: "61-90", label: "61–90 days", min: 61, max: 90 },
  { id: "91-120", label: "91–120 days", min: 91, max: 120 },
] as const;

function RenewalCard({ row }: { row: PartnerSummary }) {
  const top = [...row.alerts].sort(
    (a, b) => severityRank[a.severity] - severityRank[b.severity],
  )[0];
  const urgent = row.daysToRenewal <= 30;
  return (
    <li
      data-testid="renewal-card"
      data-partner-id={row.partner.id}
      className="group relative rounded-lg border border-line bg-surface p-3.5 shadow-card transition-colors hover:border-line-strong"
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/partners/${row.partner.id}` as Route}
          className="min-w-0 font-medium text-fg text-sm leading-5 after:absolute after:inset-0 after:rounded-lg group-hover:underline"
        >
          {row.partner.name}
        </Link>
        <span className="mt-0.5 shrink-0">
          <RiskBadge risk={row.risk} />
        </span>
      </div>
      <p className="tabular mt-0.5 text-fg-subtle text-xs">
        {formatDate(row.partner.renewalDate)} ·{" "}
        <span className={urgent ? "font-medium text-warn-fg" : ""}>
          {formatDayCount(row.daysToRenewal)} left
        </span>
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="tabular font-semibold text-fg text-lg leading-6 tracking-tight">
          {formatCurrencyCompact(row.partner.annualContractValue)}
          <span className="ml-1 font-normal text-fg-subtle text-xs">ACV</span>
        </p>
        <HealthBadge score={row.health.score} band={row.health.band} />
      </div>
      <div className="mt-3 border-line border-t pt-2.5 text-xs">
        {top ? (
          <p className="flex items-start gap-1.5 text-fg-muted">
            <CircleAlert
              className={`mt-px size-3.5 shrink-0 ${top.severity === "high" ? "text-crit" : top.severity === "med" ? "text-warn" : "text-fg-subtle"}`}
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="sr-only">Top alert ({top.severity} severity): </span>
              {top.title}
              {row.alerts.length > 1 ? (
                <span className="text-fg-subtle"> · +{row.alerts.length - 1} more</span>
              ) : null}
            </span>
          </p>
        ) : (
          <p className="text-fg-subtle">No active alerts</p>
        )}
      </div>
    </li>
  );
}

export default async function RenewalsPage() {
  const portfolio = await getPortfolio();
  const upcoming = portfolio.partners
    .filter((s) => s.partner.status !== "churned" && s.daysToRenewal >= 0 && s.daysToRenewal <= 120)
    .sort((a, b) => a.daysToRenewal - b.daysToRenewal);
  const totalAcv = upcoming.reduce((s, r) => s + r.partner.annualContractValue, 0);
  const atRiskAcv = upcoming
    .filter((r) => r.risk === "high" || r.health.band === "red")
    .reduce((s, r) => s + r.partner.annualContractValue, 0);

  return (
    <>
      <PageHeader
        title="Renewals"
        description={`${upcoming.length} contracts worth ${formatCurrencyCompact(totalAcv)} renew in the next 120 days — ${formatCurrencyCompact(atRiskAcv)} of it is at high risk.`}
      />
      {upcoming.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="size-5" />}
          title="No renewals in the next 120 days"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {BUCKETS.map((bucket) => {
            const rows = upcoming.filter(
              (r) => r.daysToRenewal >= bucket.min && r.daysToRenewal <= bucket.max,
            );
            const acv = rows.reduce((s, r) => s + r.partner.annualContractValue, 0);
            const headingId = `bucket-${bucket.id}`;
            return (
              <section
                key={bucket.id}
                aria-labelledby={headingId}
                data-testid="renewal-bucket"
                data-bucket={bucket.id}
                className="flex flex-col rounded-xl border border-line bg-surface-2/60 p-2.5"
              >
                <header className="flex items-baseline justify-between gap-2 px-1.5 pt-1 pb-3">
                  <h2 id={headingId} className="font-semibold text-fg text-sm">
                    {bucket.label}
                    <span className="tabular ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-surface-3 px-1.5 font-medium text-fg-muted text-xs leading-5">
                      {rows.length}
                      <span className="sr-only"> partners</span>
                    </span>
                  </h2>
                  <p className="tabular text-fg-muted text-xs">
                    <span className="sr-only">Total ACV </span>
                    {formatCurrencyCompact(acv)}
                  </p>
                </header>
                {rows.length === 0 ? (
                  <p className="rounded-lg border border-line border-dashed px-3 py-6 text-center text-fg-subtle text-xs">
                    No renewals in this window
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {rows.map((row) => (
                      <RenewalCard key={row.partner.id} row={row} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
