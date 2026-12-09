import { Briefcase, CreditCard, Repeat, ShieldAlert, Wallet } from "lucide-react";
import { route } from "@/components/shell/nav-config";
import { Delta } from "@/components/ui/delta";
import { StatTile } from "@/components/ui/stat-tile";
import type { PartnerRetention } from "@/lib/analytics/types";
import { formatCurrencyCompact, formatNumberCompact, formatPercent } from "@/lib/format";
import type { PartnerSummary } from "@/lib/portfolio";

function change(current: number, previous: number): number {
  return previous === 0 ? 0 : (current - previous) / previous;
}

/** NRR / GRR over the partners in scope (same formula as the portfolio-wide summary). */
export function scopedRetention(retention: (PartnerRetention | undefined)[]) {
  let start = 0;
  let expansion = 0;
  let contraction = 0;
  let churn = 0;
  for (const r of retention) {
    if (r === undefined || r.nrr === null) continue;
    start += r.startRevenue;
    expansion += r.expansion;
    contraction += r.contraction;
    churn += r.churn;
  }
  return {
    nrr: start === 0 ? null : (start + expansion - contraction - churn) / start,
    grr: start === 0 ? null : (start - contraction - churn) / start,
  };
}

/**
 * KPI row for the partners in scope. `summaries` includes churned partners (they count toward
 * retention); spend, cards and ACV use live accounts only.
 */
export function KpiTiles({
  summaries,
  attentionHref,
}: {
  summaries: PartnerSummary[];
  attentionHref: string;
}) {
  const live = summaries.filter((s) => s.partner.status !== "churned");
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const spend = sum(live.map((s) => s.spend.last30));
  const spendPrev = sum(live.map((s) => s.spend.previous30));
  const cards = sum(live.map((s) => s.activeCards.last30));
  const cardsPrev = sum(live.map((s) => s.activeCards.previous30));
  const acv = sum(live.map((s) => s.partner.annualContractValue));
  const attention = live.filter((s) => s.health.band === "red" || s.risk === "high");
  const attentionAcv = sum(attention.map((s) => s.partner.annualContractValue));
  const { nrr, grr } = scopedRetention(summaries.map((s) => s.retention));

  return (
    <section
      aria-label="Key metrics"
      className="grid grid-cols-2 gap-3 md:grid-cols-6 xl:grid-cols-5 xl:gap-4"
    >
      <StatTile
        data-testid="kpi-spend"
        className="md:col-span-2 xl:col-span-1"
        label="Card spend · 30d"
        icon={<CreditCard />}
        value={formatCurrencyCompact(spend)}
        delta={<Delta value={change(spend, spendPrev)} size="xs" label="vs previous 30 days" />}
        hint="vs prev. 30d"
      />
      <StatTile
        data-testid="kpi-cards"
        className="md:col-span-2 xl:col-span-1"
        label="Active cards"
        icon={<Wallet />}
        value={formatNumberCompact(cards)}
        delta={<Delta value={change(cards, cardsPrev)} size="xs" label="vs previous 30 days" />}
        hint="30d avg vs prev."
      />
      <StatTile
        data-testid="kpi-retention"
        className="md:col-span-2 xl:col-span-1"
        label="Net retention"
        icon={<Repeat />}
        value={nrr === null ? "–" : formatPercent(nrr, 0)}
        hint={grr === null ? "No prior-year cohort" : `GRR ${formatPercent(grr, 0)} · 12 months`}
      />
      <StatTile
        data-testid="kpi-acv"
        className="md:col-span-3 xl:col-span-1"
        label="Book ACV"
        icon={<Briefcase />}
        value={formatCurrencyCompact(acv)}
        hint={`${live.length} live ${live.length === 1 ? "account" : "accounts"}`}
      />
      <StatTile
        data-testid="kpi-attention"
        label="Needs attention"
        icon={<ShieldAlert />}
        value={attention.length}
        unit={`/ ${live.length}`}
        hint={
          attention.length === 0
            ? "No red or high-risk accounts"
            : `${formatCurrencyCompact(attentionAcv)} ACV · red or high risk`
        }
        href={route(attentionHref)}
        className="col-span-2 md:col-span-3 xl:col-span-1"
      />
    </section>
  );
}
