import { BellRing, SearchX } from "lucide-react";
import Link from "next/link";
import { StageBadge } from "@/components/renewals/badges";
import { route } from "@/components/shell/nav-config";
import { Avatar } from "@/components/ui/avatar";
import { PartnerHealthBadge, RiskBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Delta } from "@/components/ui/delta";
import { tierLabel, typeLabel } from "@/components/ui/labels";
import { EmptyState } from "@/components/ui/page-header";
import {
  DataCardList,
  RowLink,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrencyCompact, formatDateShort, formatRelativeDays } from "@/lib/format";
import { type PortfolioParams, type SortKey, sortDirOf, sortHref, sortLabel } from "./params";
import type { PartnerRow } from "./rows";

function partnerHref(id: string): string {
  return `/partners/${id}`;
}

function PartnerMark({ name }: { name: string }) {
  return <Avatar name={name} size="md" className="rounded-lg" />;
}

function RenewalText({ row }: { row: PartnerRow }) {
  const closed = row.stage === "closed_won" || row.stage === "closed_lost";
  const soon =
    !closed && row.status !== "churned" && row.daysToRenewal >= 0 && row.daysToRenewal <= 30;
  return (
    <span className="flex flex-col">
      <span className="tabular text-fg">{formatDateShort(row.renewalDate)}</span>
      <span
        className={cn(
          "tabular text-caption",
          soon ? "font-medium text-warning-fg" : "text-fg-subtle",
        )}
      >
        {formatRelativeDays(row.daysToRenewal)}
      </span>
    </span>
  );
}

function AlertCount({ count, top }: { count: number; top: string | null }) {
  if (count === 0) return <span className="text-fg-disabled">–</span>;
  return (
    <span
      className="tabular inline-flex items-center gap-1 font-medium text-critical-fg"
      title={top ?? undefined}
    >
      <BellRing className="size-3.5" aria-hidden="true" />
      {count}
      <span className="sr-only"> {count === 1 ? "alert" : "alerts"}</span>
    </span>
  );
}

export function PartnerTable({
  rows,
  params,
  showOwner,
  resetHref,
}: {
  rows: PartnerRow[];
  params: PortfolioParams;
  showOwner: boolean;
  resetHref: string;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<SearchX />}
        title="No partners match"
        description="Try a different quick view or clear the filters."
        action={
          <Link href={route(resetHref)} className={buttonClass({ size: "sm" })}>
            Clear filters
          </Link>
        }
      />
    );
  }

  const dir = sortDirOf(params);
  const head = (key: SortKey) =>
    ({
      sort: params.sort === key ? (dir === "asc" ? "ascending" : "descending") : "none",
      sortHref: sortHref(params, key),
    }) as const;

  return (
    <>
      <Table className="hidden md:block" aria-label="Partners" data-testid="partner-table">
        <TableCaption>
          Partners, sorted by {sortLabel[params.sort]} {dir === "asc" ? "ascending" : "descending"}
        </TableCaption>
        <TableHeader>
          <tr>
            <TableHead {...head("name")}>Partner</TableHead>
            {showOwner ? (
              <TableHead {...head("owner")} className="hidden lg:table-cell">
                Owner
              </TableHead>
            ) : null}
            <TableHead {...head("region")} className="hidden xl:table-cell">
              Region
            </TableHead>
            <TableHead {...head("health")}>Health</TableHead>
            <TableHead {...head("risk")} className="hidden lg:table-cell">
              Risk
            </TableHead>
            <TableHead {...head("spend")} numeric>
              30d spend
            </TableHead>
            <TableHead {...head("acv")} numeric>
              ACV
            </TableHead>
            <TableHead {...head("renewal")}>Renewal</TableHead>
            <TableHead {...head("alerts")} numeric>
              Alerts
            </TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.id}
              interactive
              data-testid="partner-row"
              data-partner-id={row.id}
              // Churned rows: sunken wash + the "Churned" health badge (no opacity, keeps AA).
              className={row.status === "churned" ? "[&>td]:bg-sunken" : undefined}
            >
              <TableCell className="max-w-72">
                <div className="flex items-center gap-3">
                  <PartnerMark name={row.name} />
                  <div className="min-w-0">
                    <RowLink href={partnerHref(row.id)} className="block truncate">
                      {row.name}
                    </RowLink>
                    <p className="truncate text-caption text-fg-subtle">
                      {typeLabel[row.type]} · {tierLabel[row.tier]}
                      {showOwner ? <span className="lg:hidden"> · {row.ownerName}</span> : null}
                    </p>
                  </div>
                </div>
              </TableCell>
              {showOwner ? (
                <TableCell className="hidden lg:table-cell">
                  <span className="flex items-center gap-2" title={row.ownerName}>
                    <Avatar name={row.ownerName} size="sm" />
                    <span className="truncate text-fg-muted text-small">
                      {row.ownerName.split(" ")[0]}
                    </span>
                  </span>
                </TableCell>
              ) : null}
              <TableCell muted className="hidden xl:table-cell">
                {row.region}
              </TableCell>
              <TableCell>
                <PartnerHealthBadge status={row.status} score={row.healthScore} band={row.band} />
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <RiskBadge risk={row.risk} />
              </TableCell>
              <TableCell numeric>
                <span className="flex flex-col items-end">
                  <span>{formatCurrencyCompact(row.spend30)}</span>
                  {row.status === "churned" ? null : (
                    <Delta value={row.spendChange} size="xs" label="vs previous 30 days" />
                  )}
                </span>
              </TableCell>
              <TableCell numeric>{formatCurrencyCompact(row.acv)}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2.5">
                  <RenewalText row={row} />
                  {row.stage !== null && row.status !== "churned" ? (
                    <span className="hidden xl:inline-flex">
                      <StageBadge stage={row.stage} />
                    </span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell numeric>
                <AlertCount count={row.alerts} top={row.topAlert} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <DataCardList className="md:hidden" aria-label="Partners">
        {rows.map((row) => (
          <li
            key={row.id}
            data-testid="partner-card"
            data-partner-id={row.id}
            className={cn(
              "relative px-4 py-3.5 transition-colors active:bg-hover",
              row.status === "churned" && "bg-sunken",
            )}
          >
            <div className="flex items-start gap-3">
              <PartnerMark name={row.name} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <RowLink href={partnerHref(row.id)} className="block truncate">
                    {row.name}
                  </RowLink>
                  <PartnerHealthBadge status={row.status} score={row.healthScore} band={row.band} />
                </div>
                <p className="mt-0.5 truncate text-caption text-fg-subtle">
                  {typeLabel[row.type]} · {tierLabel[row.tier]} · {row.region}
                  {showOwner ? ` · ${row.ownerName}` : ""}
                </p>
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5 pl-11">
              <div className="flex min-w-0 flex-col">
                <dt className="text-caption text-fg-subtle">30d spend</dt>
                <dd className="tabular flex flex-wrap items-baseline gap-x-1 text-fg text-small">
                  {formatCurrencyCompact(row.spend30)}
                  {row.status === "churned" ? null : (
                    <Delta value={row.spendChange} size="xs" label="vs previous 30 days" />
                  )}
                </dd>
              </div>
              <div className="flex min-w-0 flex-col">
                <dt className="text-caption text-fg-subtle">ACV</dt>
                <dd className="tabular text-fg text-small">{formatCurrencyCompact(row.acv)}</dd>
              </div>
              <div className="flex min-w-0 flex-col">
                <dt className="text-caption text-fg-subtle">Renewal</dt>
                <dd className="tabular truncate text-fg text-small">
                  {formatDateShort(row.renewalDate)}
                  <span className="text-fg-subtle"> · {row.daysToRenewal}d</span>
                </dd>
              </div>
            </dl>
            {row.alerts > 0 || row.risk === "high" ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 pl-11">
                <RiskBadge risk={row.risk} />
                {row.alerts > 0 ? (
                  <span className="truncate text-caption text-fg-muted">
                    <AlertCount count={row.alerts} top={row.topAlert} />
                    {row.topAlert ? <span className="ml-1.5">{row.topAlert}</span> : null}
                  </span>
                ) : null}
              </div>
            ) : null}
          </li>
        ))}
      </DataCardList>
    </>
  );
}
