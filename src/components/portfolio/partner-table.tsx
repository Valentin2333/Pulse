import { ArrowDown, ArrowUp, ChevronRight, ChevronsUpDown, SearchX } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { PartnerHealthBadge, RiskBadge } from "@/components/ui/badge";
import { Delta } from "@/components/ui/delta";
import { statusLabel, typeLabel } from "@/components/ui/labels";
import { EmptyState } from "@/components/ui/page-header";
import { formatCurrencyCompact, formatDate, formatRelativeDays } from "@/lib/format";
import type { PartnerSummary } from "@/lib/portfolio";
import { defaultDir, type PortfolioParams, portfolioHref, type SortKey, sortLabel } from "./params";

function partnerHref(id: string): Route {
  return `/partners/${id}` as Route;
}

function SortHeader({
  column,
  params,
  align = "left",
  className = "",
}: {
  column: SortKey;
  params: PortfolioParams;
  align?: "left" | "right";
  className?: string;
}) {
  const active = params.sort === column;
  const nextDir = active ? (params.dir === "asc" ? "desc" : "asc") : defaultDir[column];
  const href = portfolioHref(params, { sort: column, dir: nextDir }) as Route;
  const Icon = !active ? ChevronsUpDown : params.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={active ? (params.dir === "asc" ? "ascending" : "descending") : "none"}
      className={`h-10 px-3 font-medium first:pl-5 last:pr-5 ${align === "right" ? "text-right" : "text-left"} ${className}`}
    >
      <Link
        href={href}
        scroll={false}
        replace
        className={`-mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-surface-3 hover:text-fg ${
          active ? "text-fg" : ""
        } ${align === "right" ? "flex-row-reverse" : ""}`}
      >
        {sortLabel[column]}
        <Icon
          className={`size-3.5 ${active ? "text-fg-muted" : "text-fg-subtle/70"}`}
          aria-hidden="true"
        />
        <span className="sr-only">, sort {nextDir === "asc" ? "ascending" : "descending"}</span>
      </Link>
    </th>
  );
}

function RenewalCell({ row }: { row: PartnerSummary }) {
  const days = row.daysToRenewal;
  const urgent = days >= 0 && days <= 30 && row.partner.status !== "churned";
  return (
    <div className="flex flex-col">
      <span className="tabular text-fg">{formatDate(row.partner.renewalDate)}</span>
      <span className={`tabular text-xs ${urgent ? "font-medium text-warn-fg" : "text-fg-subtle"}`}>
        {formatRelativeDays(days)}
      </span>
    </div>
  );
}

function PartnerName({ row, stretched = false }: { row: PartnerSummary; stretched?: boolean }) {
  const p = row.partner;
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <Link
          href={partnerHref(p.id)}
          className={`truncate font-medium text-fg decoration-line-strong underline-offset-4 hover:underline ${
            stretched ? "after:absolute after:inset-0 after:rounded-xl" : ""
          }`}
        >
          {p.name}
        </Link>
        {p.status === "paused" ? (
          <span className="shrink-0 rounded border border-line bg-neutral-soft px-1 text-[10px] text-fg-subtle uppercase leading-4 tracking-wide">
            {statusLabel[p.status]}
          </span>
        ) : null}
      </div>
      <p className="mt-0.5 truncate text-fg-subtle text-xs">
        {typeLabel[p.type]}
        <span className="xl:hidden"> · {p.region}</span>
      </p>
    </div>
  );
}

export function PartnerTable({
  rows,
  params,
}: {
  rows: PartnerSummary[];
  params: PortfolioParams;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState icon={<SearchX className="size-5" />} title="No partners match these filters">
        Try a different search or{" "}
        <Link href="/" className="font-medium text-accent-fg hover:underline">
          reset the filters
        </Link>
        .
      </EmptyState>
    );
  }

  return (
    <>
      {/* Tablet + desktop: table */}
      <div className="hidden overflow-hidden rounded-xl border border-line bg-surface shadow-card md:block">
        <table className="w-full border-collapse text-sm" data-testid="partner-table">
          <caption className="sr-only">
            Partners, sorted by {sortLabel[params.sort]}{" "}
            {params.dir === "asc" ? "ascending" : "descending"}
          </caption>
          <thead className="border-line border-b bg-surface-2/60 text-fg-subtle text-xs">
            <tr>
              <SortHeader column="name" params={params} />
              <SortHeader column="region" params={params} className="hidden xl:table-cell" />
              <SortHeader column="health" params={params} />
              <SortHeader column="risk" params={params} />
              <SortHeader column="spend" params={params} align="right" />
              <SortHeader column="acv" params={params} align="right" />
              <SortHeader column="renewal" params={params} />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => {
              const churned = row.partner.status === "churned";
              return (
                <tr
                  key={row.partner.id}
                  data-testid="partner-row"
                  data-partner-id={row.partner.id}
                  className={`transition-colors hover:bg-surface-2/70 ${churned ? "opacity-60" : ""}`}
                >
                  <td className="max-w-[16rem] py-3 pr-3 pl-5">
                    <PartnerName row={row} />
                  </td>
                  <td className="hidden px-3 py-3 text-fg-muted xl:table-cell">
                    <span title={`Markets: ${row.partner.markets.join(", ")}`}>
                      {row.partner.region}
                      {row.partner.markets.length > 1 ? (
                        <span className="text-fg-subtle text-xs">
                          {" "}
                          +{row.partner.markets.length - 1}
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <PartnerHealthBadge
                      status={row.partner.status}
                      score={row.health.score}
                      band={row.health.band}
                    />
                  </td>
                  <td className="px-3 py-3">
                    {churned ? (
                      <span className="text-fg-subtle">–</span>
                    ) : (
                      <RiskBadge risk={row.risk} />
                    )}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex flex-col items-end">
                      <span className="tabular text-fg">
                        {formatCurrencyCompact(row.spend.last30)}
                      </span>
                      <Delta
                        value={row.spend.change}
                        className="text-xs"
                        label="vs previous 30 days"
                      />
                    </div>
                  </td>
                  <td className="tabular px-3 py-3 text-right text-fg">
                    {formatCurrencyCompact(row.partner.annualContractValue)}
                  </td>
                  <td className="py-3 pr-5 pl-3">
                    <RenewalCell row={row} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phone: stacked cards */}
      <ul className="flex flex-col gap-2.5 md:hidden" aria-label="Partners">
        {rows.map((row) => {
          const churned = row.partner.status === "churned";
          return (
            <li
              key={row.partner.id}
              data-testid="partner-card"
              data-partner-id={row.partner.id}
              className={`relative rounded-xl border border-line bg-surface p-4 shadow-card transition-colors active:bg-surface-2 ${
                churned ? "opacity-60" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <PartnerName row={row} stretched />
                <PartnerHealthBadge
                  status={row.partner.status}
                  score={row.health.score}
                  band={row.health.band}
                />
              </div>
              <dl className="mt-3.5 grid grid-cols-3 gap-3 border-line border-t pt-3 text-xs">
                <div className="min-w-0">
                  <dt className="text-fg-subtle">30d spend</dt>
                  <dd className="mt-0.5 flex flex-col">
                    <span className="tabular font-medium text-fg text-sm">
                      {formatCurrencyCompact(row.spend.last30)}
                    </span>
                    <Delta value={row.spend.change} label="vs previous 30 days" />
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-fg-subtle">ACV</dt>
                  <dd className="tabular mt-0.5 font-medium text-fg text-sm">
                    {formatCurrencyCompact(row.partner.annualContractValue)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-fg-subtle">Renewal</dt>
                  <dd className="mt-0.5 text-sm">
                    <RenewalCell row={row} />
                  </dd>
                </div>
              </dl>
              <div className="mt-3 flex items-center justify-between gap-2">
                {churned ? (
                  <span className="text-fg-subtle text-xs">No longer active</span>
                ) : (
                  <span className="flex items-center gap-2 text-fg-subtle text-xs">
                    Risk <RiskBadge risk={row.risk} />
                  </span>
                )}
                <span className="flex items-center gap-1 text-fg-subtle text-xs">
                  {row.alerts.length > 0 ? (
                    <span className="font-medium text-crit-fg">
                      {row.alerts.length} {row.alerts.length === 1 ? "alert" : "alerts"}
                    </span>
                  ) : null}
                  <ChevronRight className="size-4" aria-hidden="true" />
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
