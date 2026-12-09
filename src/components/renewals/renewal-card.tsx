import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { PartnerHealthBadge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { RowLink } from "@/components/ui/table";
import type { PlaybookStepState } from "@/lib/domain/types";
import { formatCurrencyCompact, formatDate, formatDateShort } from "@/lib/format";
import { ForecastBadge, StageBadge } from "./badges";
import type { PlaybookDot, RenewalItem } from "./items";

const dotClass: Record<PlaybookStepState, string> = {
  done: "bg-positive border-positive",
  open: "bg-accent-soft border-accent",
  overdue: "bg-critical border-critical",
  upcoming: "bg-transparent border-line-strong",
  not_needed: "bg-gray-4 border-transparent",
};

const stateText: Record<PlaybookStepState, string> = {
  done: "done",
  open: "in progress",
  overdue: "overdue",
  upcoming: "upcoming",
  not_needed: "not needed",
};

/** T-120 → T-14 playbook steps as five dots; the label carries the meaning. */
export function PlaybookDots({ steps, className }: { steps: PlaybookDot[]; className?: string }) {
  const done = steps.filter((s) => s.state === "done").length;
  const overdue = steps.filter((s) => s.state === "overdue").length;
  const needed = steps.filter((s) => s.state !== "not_needed").length;
  const summary = `Playbook ${done} of ${needed} done${overdue > 0 ? `, ${overdue} overdue` : ""}`;
  return (
    <span
      role="img"
      aria-label={summary}
      title={steps
        .map((s) => `${s.key} ${s.title}: ${stateText[s.state]} (${formatDate(s.dueDate)})`)
        .join("\n")}
      className={cn("inline-flex items-center gap-1", className)}
    >
      {steps.map((s) => (
        <span
          key={s.key}
          aria-hidden="true"
          className={cn("size-2 rounded-full border-[1.5px]", dotClass[s.state])}
        />
      ))}
      <span
        aria-hidden="true"
        className={cn(
          "ml-1 text-caption tabular",
          overdue > 0 ? "font-medium text-critical-fg" : "text-fg-subtle",
        )}
      >
        {done}/{needed}
      </span>
    </span>
  );
}

export function AcvChange({ current, proposed }: { current: number; proposed: number | null }) {
  if (proposed === null) {
    return <span className="tabular font-semibold text-fg">{formatCurrencyCompact(current)}</span>;
  }
  const up = proposed > current;
  const down = proposed < current;
  return (
    <span className="tabular inline-flex items-center gap-1 font-semibold text-fg">
      {formatCurrencyCompact(current)}
      <ArrowRight className="size-3 text-fg-subtle" aria-hidden="true" />
      <span className="sr-only">proposed</span>
      <span className={cn(up && "text-positive-fg", down && "text-critical-fg")}>
        {formatCurrencyCompact(proposed)}
      </span>
    </span>
  );
}

export function DaysLeft({ days, closed }: { days: number; closed: boolean }) {
  const urgent = !closed && days <= 30;
  return (
    <span
      className={cn(
        "tabular text-caption",
        urgent ? "font-medium text-warning-fg" : "text-fg-subtle",
      )}
    >
      {days < 0 ? `${-days}d overdue` : days === 0 ? "today" : `${days}d left`}
    </span>
  );
}

/** Pipeline card. `menu` is the per-card action slot (board only). */
export function RenewalCard({
  item,
  showOwner,
  showStage = false,
  menu,
  pending = false,
  className,
}: {
  item: RenewalItem;
  showOwner: boolean;
  showStage?: boolean;
  menu?: ReactNode;
  pending?: boolean;
  className?: string;
}) {
  const closed = item.stage === "closed_won" || item.stage === "closed_lost";
  return (
    <article
      data-testid="renewal-card"
      data-partner-id={item.partnerId}
      data-stage={item.stage}
      aria-busy={pending || undefined}
      className={cn(
        "relative flex flex-col gap-2.5 rounded-lg border border-line bg-surface p-3 shadow-xs transition-[border-color,box-shadow,opacity] duration-150 hover:border-line-strong hover:shadow-sm",
        pending && "opacity-70",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-body leading-5">
            <RowLink href={`/partners/${item.partnerId}?tab=renewal`} className="line-clamp-2">
              {item.partnerName}
            </RowLink>
          </h3>
          <p className="mt-0.5 text-caption text-fg-subtle">
            <time dateTime={item.renewalDate}>{formatDateShort(item.renewalDate)}</time>
            {" · "}
            <DaysLeft days={item.daysLeft} closed={closed} />
          </p>
        </div>
        {menu ? <div className="relative z-10 -mt-1 -mr-1.5 shrink-0">{menu}</div> : null}
      </div>
      <div className="text-small">
        <AcvChange current={item.currentAcv} proposed={item.proposedAcv} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <PartnerHealthBadge status="live" score={item.healthScore} band={item.band} />
        <ForecastBadge forecast={item.forecast} />
        {showStage ? <StageBadge stage={item.stage} /> : null}
      </div>
      <div className="flex items-center justify-between gap-2 border-line-subtle border-t pt-2.5">
        <PlaybookDots steps={item.playbook} />
        {showOwner ? <Avatar name={item.ownerName} size="xs" decorative={false} /> : null}
      </div>
    </article>
  );
}
