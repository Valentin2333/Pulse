import { ShieldCheck } from "lucide-react";
import { ForecastBadge, StageBadge } from "@/components/renewals/badges";
import type { RenewalItem } from "@/components/renewals/items";
import { Avatar } from "@/components/ui/avatar";
import { PartnerHealthBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/page-header";
import { RowLink } from "@/components/ui/table";
import { formatCurrencyCompact, formatDateShort } from "@/lib/format";

export interface AttentionItem {
  item: RenewalItem;
  reasons: string[];
}

/** The lead's list: biggest at-risk renewals coming up across the team. */
export function AttentionList({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState icon={<ShieldCheck />} title="No at-risk renewals" variant="plain" size="sm">
        No renewal in the next 120 days is red, high risk or forecast at risk.
      </EmptyState>
    );
  }
  return (
    <ol className="flex flex-col" data-testid="attention-list">
      {items.map(({ item, reasons }, index) => (
        <li
          key={item.id}
          data-testid="attention-item"
          className="relative flex items-start gap-3 border-line-subtle border-t px-4 py-3 first:border-t-0 hover:bg-hover sm:px-5"
        >
          <span className="tabular mt-0.5 w-5 shrink-0 text-caption text-fg-subtle">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <RowLink href={`/partners/${item.partnerId}?tab=renewal`} className="truncate">
                {item.partnerName}
              </RowLink>
              <span className="tabular font-semibold text-fg text-small">
                {formatCurrencyCompact(item.currentAcv)}
              </span>
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-caption text-fg-subtle">
              <Avatar name={item.ownerName} size="xs" />
              {item.ownerName} · {formatDateShort(item.renewalDate)} ·{" "}
              <span className={item.daysLeft <= 30 ? "font-medium text-warning-fg" : undefined}>
                {item.daysLeft}d left
              </span>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <PartnerHealthBadge
                status="live"
                score={item.healthScore}
                band={item.band}
                size="sm"
              />
              <StageBadge stage={item.stage} size="sm" />
              <ForecastBadge forecast={item.forecast} size="sm" />
              <span className="text-caption text-fg-muted">{reasons.join(" · ")}</span>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
