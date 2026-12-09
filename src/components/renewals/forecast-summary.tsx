import { toneSolidClass } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { type CanonicalTone, forecastLabel, forecastTone } from "@/components/ui/labels";
import type { ForecastSummary } from "@/lib/domain/types";
import { formatCurrencyCompact, formatPercent, MINUS } from "@/lib/format";
import { forecastCategories } from "@/lib/schemas";
import type { ForecastCategory } from "@/lib/types";

function signedCurrency(value: number): string {
  if (Math.round(value) === 0) return "$0";
  return `${value > 0 ? "+" : MINUS}${formatCurrencyCompact(Math.abs(value))}`;
}

function Tile({
  label,
  value,
  hint,
  tone,
  testId,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: CanonicalTone;
  testId?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col px-4 py-3.5 sm:px-5" data-testid={testId}>
      <p className="flex items-center gap-1.5 truncate font-medium text-fg-muted text-small">
        {tone ? (
          <span
            aria-hidden="true"
            className={cn("size-2 shrink-0 rounded-[3px]", toneSolidClass[tone])}
          />
        ) : null}
        {label}
      </p>
      <p className="tabular mt-1 font-semibold text-[1.375rem] text-fg leading-7 tracking-tight">
        {value}
      </p>
      <p className="mt-0.5 truncate text-caption text-fg-subtle">{hint}</p>
    </div>
  );
}

/** Forecast tiles + stacked bar of ACV by forecast category for the window. */
export function ForecastSummaryCard({ forecast }: { forecast: ForecastSummary }) {
  const total = forecast.total.acv;
  const shown: ForecastCategory[] = forecastCategories.filter(
    (c) => forecast.byCategory[c].acv > 0,
  );
  const description = forecastCategories
    .map(
      (c) =>
        `${forecastLabel[c]} ${formatCurrencyCompact(forecast.byCategory[c].acv)} (${forecast.byCategory[c].count})`,
    )
    .join(", ");

  return (
    <Card data-testid="forecast-summary" aria-labelledby="forecast-heading" className="mb-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 sm:px-5">
        <h2 id="forecast-heading" className="text-fg text-h3">
          Forecast · next {forecast.windowDays} days
        </h2>
        <p className="text-caption text-fg-subtle">
          Expected = commit 100% + best case 50% + closed won
        </p>
      </div>
      <div className="grid grid-cols-2 divide-line-subtle md:grid-cols-3 xl:grid-cols-6 [&>*]:border-line-subtle [&>*]:border-b xl:[&>*]:border-b-0 xl:[&>*+*]:border-l">
        <Tile
          testId="forecast-total"
          label="Renewing"
          value={formatCurrencyCompact(total)}
          hint={`${forecast.total.count} ${forecast.total.count === 1 ? "contract" : "contracts"}`}
        />
        <Tile
          testId="forecast-expected"
          label="Expected ACV"
          value={formatCurrencyCompact(forecast.expectedAcv)}
          hint={`${formatPercent(forecast.expectedRenewalRate, 0)} renewal rate`}
        />
        {(["commit", "best_case", "at_risk"] as const).map((c) => (
          <Tile
            key={c}
            testId={`forecast-${c}`}
            label={forecastLabel[c]}
            tone={forecastTone[c]}
            value={formatCurrencyCompact(forecast.byCategory[c].acv)}
            hint={`${forecast.byCategory[c].count} · ${total === 0 ? "0%" : formatPercent(forecast.byCategory[c].acv / total, 0)} of ACV`}
          />
        ))}
        <Tile
          testId="forecast-uplift"
          label="Uplift in proposals"
          value={signedCurrency(forecast.upliftAcv)}
          hint="Proposed − current ACV"
        />
      </div>
      <div className="px-4 pt-3 pb-4 sm:px-5">
        {total === 0 ? (
          <p className="text-caption text-fg-subtle">No renewals in this window.</p>
        ) : (
          <>
            <div
              role="img"
              aria-label={`ACV by forecast: ${description}`}
              className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full"
            >
              {shown.map((c) => {
                const bucket = forecast.byCategory[c];
                return (
                  <div
                    key={c}
                    title={`${forecastLabel[c]}: ${formatCurrencyCompact(bucket.acv)} · ${bucket.count} ${bucket.count === 1 ? "renewal" : "renewals"} · ${formatPercent(bucket.acv / total, 0)}`}
                    className={cn(
                      "h-full min-w-1 transition-[flex-grow] duration-300 first:rounded-l-full last:rounded-r-full hover:opacity-80",
                      c === "omitted" ? "bg-gray-7" : toneSolidClass[forecastTone[c]],
                    )}
                    style={{ flexGrow: bucket.acv, flexBasis: 0 }}
                  />
                );
              })}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-caption text-fg-muted">
              {forecastCategories.map((c) => (
                <li key={c} className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2 rounded-[3px]",
                      c === "omitted" ? "bg-gray-7" : toneSolidClass[forecastTone[c]],
                    )}
                  />
                  {forecastLabel[c]}
                  <span className="tabular text-fg">
                    {formatCurrencyCompact(forecast.byCategory[c].acv)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Card>
  );
}
