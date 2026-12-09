"use client";

import { ChevronDown, ChevronRight, ExternalLink, MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { route } from "@/components/shell/nav-config";
import { CountBadge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { forecastLabel, stageLabel } from "@/components/ui/labels";
import { formatCurrencyCompact } from "@/lib/format";
import { forecastCategories, renewalStages } from "@/lib/schemas";
import type { ForecastCategory, RenewalStage } from "@/lib/types";
import { type RenewalItem, sumAcv } from "./items";
import { RenewalCard } from "./renewal-card";
import { useRenewalUpdates } from "./use-renewal-update";

const OPEN_STAGES = ["not_started", "discovery", "proposal", "negotiation", "verbal"] as const;

function CardMenu({
  item,
  onStage,
  onForecast,
}: {
  item: RenewalItem;
  onStage: (stage: RenewalStage) => void;
  onForecast: (forecast: ForecastCategory) => void;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          size="sm"
          variant="ghost"
          aria-label={`Update renewal: ${item.partnerName}`}
          icon={<MoreHorizontal />}
          data-testid="renewal-card-menu"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Move to stage</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={item.stage}
          onValueChange={(v) => {
            const stage = renewalStages.find((s) => s === v);
            if (stage && stage !== item.stage) onStage(stage);
          }}
        >
          {renewalStages.map((s) => (
            <DropdownMenuRadioItem key={s} value={s}>
              {stageLabel[s]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Forecast</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={item.forecast}
          onValueChange={(v) => {
            const forecast = forecastCategories.find((f) => f === v);
            if (forecast && forecast !== item.forecast) onForecast(forecast);
          }}
        >
          {forecastCategories.map((f) => (
            <DropdownMenuRadioItem key={f} value={f}>
              {forecastLabel[f]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          icon={<ExternalLink />}
          onSelect={() => router.push(route(`/partners/${item.partnerId}?tab=renewal`))}
        >
          Open renewal
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ColumnHeader({
  id,
  title,
  items,
  slim = false,
}: {
  id: string;
  title: string;
  items: RenewalItem[];
  /** Phones only: a vertical title strip for an empty column (full header from md up). */
  slim?: boolean;
}) {
  return (
    <header
      className={cn(
        "flex items-baseline justify-between gap-2 px-1 pb-2.5",
        slim && "max-md:flex-col max-md:items-center max-md:p-0",
      )}
    >
      <h2
        id={id}
        className={cn(
          "flex items-center gap-1.5 font-semibold text-fg text-small",
          slim && "max-md:font-medium max-md:text-fg-muted max-md:[writing-mode:vertical-rl]",
        )}
      >
        {title}
        <span className="tabular font-normal text-fg-subtle">
          {items.length}
          <span className="sr-only"> {items.length === 1 ? "renewal" : "renewals"}</span>
        </span>
      </h2>
      <p className={cn("tabular text-caption text-fg-muted", slim && "max-md:hidden")}>
        <span className="sr-only">Total ACV </span>
        {formatCurrencyCompact(sumAcv(items))}
      </p>
    </header>
  );
}

const columnClass =
  "flex w-[82vw] max-w-80 shrink-0 snap-start flex-col rounded-xl border border-line-subtle bg-sunken p-2 md:w-auto md:min-w-[12.5rem] md:max-w-none md:flex-1";

/**
 * Empty stage: on phones a slim strip (like the collapsed Closed column) so the first full-width
 * column the user sees has cards; a regular column with an empty-state note from md up.
 */
const emptyColumnClass =
  "flex w-11 shrink-0 snap-start flex-col items-center rounded-xl border border-line-subtle bg-sunken py-3 md:w-auto md:min-w-[12.5rem] md:max-w-none md:flex-1 md:items-stretch md:p-2";

/** Kanban by stage. Moving a card (menu) updates the renewal optimistically. */
export function RenewalBoard({ items, showOwner }: { items: RenewalItem[]; showOwner: boolean }) {
  const { items: board, update, pendingIds } = useRenewalUpdates(items);
  const closed = board.filter((i) => i.stage === "closed_won" || i.stage === "closed_lost");
  const won = closed.filter((i) => i.stage === "closed_won");
  const lost = closed.filter((i) => i.stage === "closed_lost");
  const [closedOpen, setClosedOpen] = useState(false);
  const [lostOpen, setLostOpen] = useState(false);
  const showClosed = closedOpen || won.length > 0;

  const card = (item: RenewalItem) => (
    <li key={item.id}>
      <RenewalCard
        item={item}
        showOwner={showOwner}
        pending={pendingIds.has(item.id)}
        menu={
          <CardMenu
            item={item}
            onStage={(stage) => update(item, { stage }, `Moved to ${stageLabel[stage]}`)}
            onForecast={(forecast) =>
              update(item, { forecast }, `Forecast set to ${forecastLabel[forecast]}`)
            }
          />
        }
      />
    </li>
  );

  return (
    <div
      className="scrollbar-none relative -mx-4 flex snap-x snap-mandatory scroll-px-4 items-start gap-3 overflow-x-auto px-4 pb-2 [contain:inline-size] md:mx-0 md:scroll-px-0 md:items-stretch md:px-0"
      data-testid="renewal-board"
    >
      {OPEN_STAGES.map((stage) => {
        const list = board.filter((i) => i.stage === stage);
        const id = `col-${stage}`;
        return (
          <section
            key={stage}
            aria-labelledby={id}
            data-testid="renewal-column"
            data-stage={stage}
            data-empty={list.length === 0 || undefined}
            className={list.length === 0 ? emptyColumnClass : columnClass}
          >
            <ColumnHeader id={id} title={stageLabel[stage]} items={list} slim={list.length === 0} />
            {list.length === 0 ? (
              <p className="hidden rounded-lg border border-line border-dashed px-3 py-6 text-center text-caption text-fg-subtle md:block">
                Nothing in {stageLabel[stage].toLowerCase()}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">{list.map(card)}</ul>
            )}
          </section>
        );
      })}

      {showClosed ? (
        <section
          aria-labelledby="col-closed"
          data-testid="renewal-column"
          data-stage="closed"
          className={cn(columnClass)}
        >
          <ColumnHeader id="col-closed" title="Closed" items={closed} />
          {won.length === 0 && lost.length === 0 ? (
            <p className="rounded-lg border border-line border-dashed px-3 py-6 text-center text-caption text-fg-subtle">
              No closed renewals in this window
            </p>
          ) : null}
          {won.length > 0 ? <ul className="flex flex-col gap-2">{won.map(card)}</ul> : null}
          {lost.length > 0 ? (
            <div className={cn(won.length > 0 && "mt-3")}>
              <button
                type="button"
                aria-expanded={lostOpen}
                onClick={() => setLostOpen((o) => !o)}
                className="focus-ring flex w-full items-center gap-1.5 rounded-md px-1 py-1.5 text-left font-medium text-caption text-fg-muted hover:text-fg"
              >
                {lostOpen ? (
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                ) : (
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                )}
                Closed lost · {lost.length} · {formatCurrencyCompact(sumAcv(lost))}
              </button>
              {lostOpen ? <ul className="mt-1.5 flex flex-col gap-2">{lost.map(card)}</ul> : null}
            </div>
          ) : null}
          {won.length === 0 ? (
            <button
              type="button"
              onClick={() => setClosedOpen(false)}
              className="focus-ring mt-2 self-center rounded-md px-2 py-1 text-caption text-fg-subtle hover:text-fg"
            >
              Collapse
            </button>
          ) : null}
        </section>
      ) : (
        <section
          aria-label="Closed renewals"
          data-testid="renewal-column"
          data-stage="closed"
          className="flex shrink-0 snap-start"
        >
          <button
            type="button"
            aria-expanded={false}
            onClick={() => setClosedOpen(true)}
            className="focus-ring flex w-11 flex-col items-center gap-2 rounded-xl border border-line-subtle bg-sunken py-3 text-fg-muted transition-colors hover:text-fg"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
            <span className="font-semibold text-small [writing-mode:vertical-rl]">Closed</span>
            <CountBadge count={closed.length} label="closed renewals" />
            {closed.length === 0 ? <span className="sr-only">(none)</span> : null}
          </button>
        </section>
      )}
    </div>
  );
}
