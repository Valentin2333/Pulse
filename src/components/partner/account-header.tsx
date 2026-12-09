import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, HealthBadge, RiskBadge, StatusBadge } from "@/components/ui/badge";
import {
  forecastLabel,
  forecastTone,
  planLabel,
  stageLabel,
  stageTone,
  tierLabel,
  typeLabel,
} from "@/components/ui/labels";
import { Breadcrumbs } from "@/components/ui/page-header";
import { formatCurrencyCompact, formatDate, formatRelativeDays } from "@/lib/format";
import type { PartnerSummary } from "@/lib/portfolio";

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption text-fg-subtle">{label}</dt>
      <dd className="mt-1 min-w-0 font-medium text-body text-fg">{children}</dd>
    </div>
  );
}

export function AccountHeader({
  summary,
  actions,
}: {
  summary: PartnerSummary;
  actions: ReactNode;
}) {
  const { partner: p, owner, renewal, health } = summary;
  const churned = p.status === "churned";
  const days = summary.daysToRenewal;
  const acv = renewal?.currentAcv ?? p.annualContractValue;
  const renewalDate = renewal?.renewalDate ?? p.renewalDate;

  return (
    <header className="mb-5 md:mb-6" data-testid="account-header">
      <Breadcrumbs
        items={[{ label: "Partners", href: "/partners" }, { label: p.name }]}
        className="max-sm:hidden"
      />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
          <Avatar name={p.name} size="xl" className="max-sm:size-12 max-sm:text-body" />
          <div className="min-w-0">
            <h1 className="text-balance text-fg text-h1 md:text-[1.75rem] md:leading-9">
              {p.name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={p.status} />
              {churned ? null : <HealthBadge score={health.score} band={health.band} />}
              {churned ? null : (
                <span className="inline-flex h-5 items-center rounded-md border border-line px-1.5">
                  <RiskBadge risk={summary.risk} />
                </span>
              )}
              <Badge>{tierLabel[p.tier]}</Badge>
              <span className="text-small text-fg-muted">
                {typeLabel[p.type]} · HQ {p.region} · {planLabel[p.plan]} plan
              </span>
            </div>
          </div>
        </div>
        {actions}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-line bg-surface p-4 shadow-xs sm:grid-cols-3 sm:p-5 xl:grid-cols-[repeat(2,minmax(0,1fr))_minmax(0,1.6fr)_repeat(2,minmax(0,1fr))]">
        <Meta label="Account manager">
          {owner ? (
            <span className="flex min-w-0 items-center gap-2">
              <Avatar name={owner.name} size="sm" />
              <span className="truncate">{owner.name}</span>
            </span>
          ) : (
            <span className="text-fg-subtle">Unassigned</span>
          )}
        </Meta>
        <Meta label="Annual contract value">
          <span className="tabular">{formatCurrencyCompact(acv)}</span>
          {renewal?.proposedAcv != null && !churned ? (
            <span className="ml-1.5 font-normal text-caption text-fg-subtle">
              → {formatCurrencyCompact(renewal.proposedAcv)} proposed
            </span>
          ) : null}
        </Meta>
        <Meta label={churned ? "Contract ended" : "Renewal"}>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="tabular">{formatDate(renewalDate)}</span>
            {churned ? null : (
              <span
                className={
                  days < 0
                    ? "font-normal text-critical-fg text-small"
                    : days <= 60
                      ? "font-normal text-small text-warning-fg"
                      : "font-normal text-fg-subtle text-small"
                }
              >
                {days < 0 ? `${Math.abs(days)} days overdue` : formatRelativeDays(days)}
              </span>
            )}
            {renewal ? (
              <span className="flex flex-wrap gap-1">
                <Badge tone={stageTone[renewal.stage]}>{stageLabel[renewal.stage]}</Badge>
                {churned ? null : (
                  <Badge tone={forecastTone[renewal.forecast]} variant="outline">
                    {forecastLabel[renewal.forecast]}
                  </Badge>
                )}
              </span>
            ) : null}
          </span>
        </Meta>
        <Meta label="Markets">
          <span className="flex flex-wrap gap-1">
            {p.markets.map((m) => (
              <Badge key={m}>{m}</Badge>
            ))}
          </span>
        </Meta>
        <Meta label="Customer since">
          <span className="tabular">{formatDate(p.contractStart)}</span>
          <span className="block font-normal text-caption text-fg-subtle">
            Physical cards {p.physicalCardsEnabled ? "on" : "off"}
          </span>
        </Meta>
      </dl>
    </header>
  );
}
