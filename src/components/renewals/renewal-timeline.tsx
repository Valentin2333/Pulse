import { expectedAcvOf } from "@/lib/domain/forecast";
import { formatCurrencyCompact } from "@/lib/format";
import type { RenewalItem } from "./items";
import { sumAcv } from "./items";
import { RenewalCard } from "./renewal-card";

const BUCKETS = [
  { id: "0-30", label: "0–30 days", min: Number.NEGATIVE_INFINITY, max: 30 },
  { id: "31-60", label: "31–60 days", min: 31, max: 60 },
  { id: "61-90", label: "61–90 days", min: 61, max: 90 },
  { id: "91-120", label: "91–120 days", min: 91, max: 120 },
  { id: "later", label: "Later", min: 121, max: Number.POSITIVE_INFINITY },
] as const;

/** How many cards the "Later" bucket shows before folding the rest. */
const LATER_LIMIT = 6;

function expected(items: RenewalItem[]): number {
  return items.reduce(
    (n, i) =>
      n +
      expectedAcvOf({
        id: i.id,
        partnerId: i.partnerId,
        renewalDate: i.renewalDate,
        currentAcv: i.currentAcv,
        proposedAcv: i.proposedAcv,
        stage: i.stage,
        forecast: i.forecast,
        nextStep: i.nextStep,
        updatedAt: "",
      }),
    0,
  );
}

/** Renewals grouped by how soon they are due, with count, ACV and expected ACV per bucket. */
export function RenewalTimeline({
  items,
  showOwner,
}: {
  items: RenewalItem[];
  showOwner: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
      {BUCKETS.map((bucket) => {
        const rows = items
          .filter((i) => i.daysLeft >= bucket.min && i.daysLeft <= bucket.max)
          .sort((a, b) => a.daysLeft - b.daysLeft);
        const visible = bucket.id === "later" ? rows.slice(0, LATER_LIMIT) : rows;
        const hidden = rows.length - visible.length;
        const id = `bucket-${bucket.id}`;
        return (
          <section
            key={bucket.id}
            aria-labelledby={id}
            data-testid="renewal-bucket"
            data-bucket={bucket.id}
            className="flex min-w-0 flex-col rounded-xl border border-line-subtle bg-sunken p-2"
          >
            <header className="px-1 pt-0.5 pb-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 id={id} className="flex items-center gap-1.5 font-semibold text-fg text-small">
                  {bucket.label}
                  <span className="tabular font-normal text-fg-subtle">
                    {rows.length}
                    <span className="sr-only"> {rows.length === 1 ? "renewal" : "renewals"}</span>
                  </span>
                </h2>
                <p className="tabular font-medium text-fg text-small">
                  <span className="sr-only">Total ACV </span>
                  {formatCurrencyCompact(sumAcv(rows))}
                </p>
              </div>
              <p className="tabular mt-0.5 text-right text-caption text-fg-subtle">
                {formatCurrencyCompact(expected(rows))} expected
              </p>
            </header>
            {rows.length === 0 ? (
              <p className="rounded-lg border border-line border-dashed px-3 py-6 text-center text-caption text-fg-subtle">
                No renewals in this window
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {visible.map((item) => (
                  <li key={item.id}>
                    <RenewalCard item={item} showOwner={showOwner} showStage />
                  </li>
                ))}
              </ul>
            )}
            {hidden > 0 ? (
              <details className="group mt-2">
                <summary className="focus-ring cursor-pointer list-none rounded-md px-1 py-1.5 text-center font-medium text-accent-fg text-caption hover:underline [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">Show {hidden} more</span>
                  <span className="hidden group-open:inline">Show fewer</span>
                </summary>
                <ul className="mt-1 flex flex-col gap-2">
                  {rows.slice(LATER_LIMIT).map((item) => (
                    <li key={item.id}>
                      <RenewalCard item={item} showOwner={showOwner} showStage />
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
