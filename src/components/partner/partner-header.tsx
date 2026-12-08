import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, PartnerHealthBadge, RiskBadge, StatusBadge } from "@/components/ui/badge";
import { planLabel, typeLabel } from "@/components/ui/labels";
import { formatCurrencyCompact, formatDate, formatRelativeDays } from "@/lib/format";
import type { PartnerSummary } from "@/lib/portfolio";

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-fg-subtle text-xs">{label}</dt>
      <dd className="mt-1 truncate font-medium text-fg text-sm">{children}</dd>
    </div>
  );
}

export function PartnerHeader({ summary }: { summary: PartnerSummary }) {
  const p = summary.partner;
  const churned = p.status === "churned";
  return (
    <div className="mb-6 md:mb-8">
      <Link
        href="/"
        className="-ml-1 mb-4 inline-flex items-center gap-1 rounded-md px-1 py-0.5 font-medium text-fg-muted text-sm transition-colors hover:text-fg"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Portfolio
      </Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-balance font-semibold text-2xl text-fg tracking-tight md:text-[28px]">
            {p.name}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-fg-muted text-sm">
            <span>{typeLabel[p.type]}</span>
            <span aria-hidden="true" className="text-fg-subtle">
              ·
            </span>
            <span>HQ {p.region}</span>
            <span aria-hidden="true" className="text-fg-subtle">
              ·
            </span>
            <span>{planLabel[p.plan]} plan</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={p.status} />
          {/* Churned: the status chip already says so; no score or risk for a closed account. */}
          {churned ? null : (
            <>
              <PartnerHealthBadge
                status={p.status}
                score={summary.health.score}
                band={summary.health.band}
                size="lg"
              />
              <span className="inline-flex h-7 items-center rounded-md border border-line bg-surface px-2">
                <RiskBadge risk={summary.risk} />
              </span>
            </>
          )}
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-line bg-surface p-4 shadow-card sm:grid-cols-3 sm:p-5 xl:grid-cols-6">
        <Meta label="Annual contract value">
          <span className="tabular">{formatCurrencyCompact(p.annualContractValue)}</span>
        </Meta>
        <Meta label="Renewal">
          <span className="tabular">{formatDate(p.renewalDate)}</span>
          {churned ? null : (
            <span className="block font-normal text-fg-subtle text-xs">
              {formatRelativeDays(summary.daysToRenewal)}
            </span>
          )}
        </Meta>
        <Meta label="Account manager">{p.accountManager}</Meta>
        <Meta label="Markets">
          <span className="flex flex-wrap gap-1">
            {p.markets.map((m) => (
              <Badge key={m}>{m}</Badge>
            ))}
          </span>
        </Meta>
        <Meta label="Customer since">
          <span className="tabular">{formatDate(p.contractStart)}</span>
        </Meta>
        <Meta label="Physical cards">{p.physicalCardsEnabled ? "Enabled" : "Not enabled"}</Meta>
      </dl>
    </div>
  );
}
