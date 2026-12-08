import { CreditCard, Gauge, Repeat, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Delta } from "@/components/ui/delta";
import { formatCurrencyCompact, formatNumberCompact, formatPercent } from "@/lib/format";
import type { PortfolioKpis } from "@/lib/portfolio";

function change(current: number, previous: number): number {
  return previous === 0 ? 0 : (current - previous) / previous;
}

function KpiTile({
  testId,
  label,
  icon,
  value,
  footer,
}: {
  testId: string;
  label: string;
  icon: ReactNode;
  value: ReactNode;
  footer: ReactNode;
}) {
  return (
    <li
      data-testid={testId}
      className="flex min-w-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="truncate font-medium text-fg-muted text-xs sm:text-[13px]">{label}</h2>
        <span className="hidden text-fg-subtle sm:block" aria-hidden="true">
          {icon}
        </span>
      </div>
      <p className="mt-2 font-semibold text-2xl text-fg tracking-tight sm:mt-3 sm:text-[28px] sm:leading-9">
        {value}
      </p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-fg-subtle text-xs">
        {footer}
      </div>
    </li>
  );
}

export function KpiTiles({ kpis, livePartners }: { kpis: PortfolioKpis; livePartners: number }) {
  const iconClass = "size-4";
  return (
    <ul aria-label="Portfolio KPIs" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <KpiTile
        testId="kpi-spend"
        label="Card spend · 30d"
        icon={<CreditCard className={iconClass} />}
        value={formatCurrencyCompact(kpis.totalSpend30d)}
        footer={
          <>
            <Delta
              value={change(kpis.totalSpend30d, kpis.totalSpendPrev30d)}
              label="vs previous 30 days"
            />
            <span aria-hidden="true">vs prev. 30d</span>
          </>
        }
      />
      <KpiTile
        testId="kpi-active-cards"
        label="Active cards"
        icon={<Gauge className={iconClass} />}
        value={formatNumberCompact(kpis.activeCards)}
        footer={
          <>
            <Delta
              value={change(kpis.activeCards, kpis.activeCardsPrev)}
              label="vs previous 30 days"
            />
            <span aria-hidden="true">30d avg</span>
          </>
        }
      />
      <KpiTile
        testId="kpi-nrr"
        label="Net revenue retention"
        icon={<Repeat className={iconClass} />}
        value={formatPercent(kpis.retention.nrr)}
        footer={
          <>
            <span className="tabular font-medium text-fg-muted">
              GRR {formatPercent(kpis.retention.grr)}
            </span>
            <span>· trailing 12m</span>
          </>
        }
      />
      <KpiTile
        testId="kpi-at-risk"
        label="Needs attention"
        icon={<ShieldAlert className={iconClass} />}
        value={
          <>
            {kpis.partnersAtRisk}
            <span className="ml-1 font-normal text-base text-fg-subtle">/ {livePartners}</span>
          </>
        }
        footer={
          <span>
            <span
              className={`tabular font-medium ${kpis.activeAlerts > 0 ? "text-crit-fg" : "text-fg-muted"}`}
            >
              {kpis.activeAlerts}
            </span>{" "}
            active {kpis.activeAlerts === 1 ? "alert" : "alerts"} · red health or high risk
          </span>
        }
      />
    </ul>
  );
}
