import { toneSolidClass, toneTextClass } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { bandLabel, bandTone, type CanonicalTone } from "@/components/ui/labels";
import type { HealthComponent, HealthScore } from "@/lib/analytics/types";

const strokeVar: Record<CanonicalTone, string> = {
  positive: "var(--positive)",
  warning: "var(--warning)",
  critical: "var(--critical)",
  info: "var(--info)",
  neutral: "var(--neutral)",
  accent: "var(--accent)",
};

/** Same thresholds as the overall band, applied to a component's share of its max. */
function componentTone(c: HealthComponent): CanonicalTone {
  const share = c.maxPoints === 0 ? 0 : c.points / c.maxPoints;
  if (share >= 0.7) return "positive";
  if (share >= 0.4) return "warning";
  return "critical";
}

/** 270° arc gauge. The track is a lighter step of the same ramp so state reads across the bar. */
function Gauge({ score, tone }: { score: number; tone: CanonicalTone }) {
  const sweep = 75; // % of the circle used by the arc (270°)
  const value = (Math.max(0, Math.min(100, score)) / 100) * sweep;
  return (
    <svg viewBox="0 0 120 120" className="size-32 shrink-0 sm:size-36" aria-hidden="true">
      <g transform="rotate(135 60 60)">
        <circle
          cx="60"
          cy="60"
          r="50"
          fill="none"
          stroke="var(--gray-4)"
          strokeWidth="10"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${sweep} 100`}
        />
        {value > 0 ? (
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            stroke={strokeVar[tone]}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${value} 100`}
          />
        ) : null}
      </g>
      <text
        x="60"
        y="62"
        textAnchor="middle"
        className="fill-fg font-semibold"
        style={{ fontSize: 34, letterSpacing: "-0.02em" }}
      >
        {score}
      </text>
      <text x="60" y="82" textAnchor="middle" className="fill-fg-subtle" style={{ fontSize: 11 }}>
        of 100
      </text>
    </svg>
  );
}

export function HealthScoreCard({ health }: { health: HealthScore }) {
  const tone = bandTone[health.band];
  const lost = health.components
    .map((c) => ({ c, lost: c.maxPoints - c.points }))
    .filter((x) => x.lost > 0)
    .sort((a, b) => b.lost - a.lost)[0];

  return (
    <section
      aria-labelledby="health-heading"
      data-testid="health-score"
      className="@container rounded-xl border border-line bg-surface shadow-xs"
    >
      <div className="flex flex-col gap-5 p-4 sm:p-5 @2xl:flex-row @2xl:gap-8">
        <div className="flex flex-col gap-3 @2xl:w-56">
          <div>
            <h2 id="health-heading" className="text-fg text-h3">
              Health score
            </h2>
            <p className="mt-0.5 text-fg-subtle text-caption">Sum of 5 weighted signals</p>
          </div>
          <div className="flex items-center gap-5 @2xl:flex-col @2xl:items-start @2xl:gap-2">
            <Gauge score={health.score} tone={tone} />
            <div>
              <p
                className={cn("font-semibold text-body", toneTextClass[tone])}
                data-testid="health-band"
              >
                <span
                  className={cn("mr-1.5 inline-block size-2 rounded-full", toneSolidClass[tone])}
                  aria-hidden="true"
                />
                {bandLabel[health.band]}
              </p>
              <p className="mt-0.5 max-w-48 text-fg-subtle text-caption">
                {health.band === "green"
                  ? "≥ 70 points"
                  : health.band === "amber"
                    ? "40–69 points"
                    : "Below 40 points"}
                {lost ? (
                  <>
                    {" · biggest gap: "}
                    <span className="whitespace-nowrap">{lost.c.label.toLowerCase()}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>
        </div>
        <p className="sr-only">
          Health score {health.score} out of 100, band {bandLabel[health.band]}.
        </p>

        <ol className="flex min-w-0 flex-1 flex-col divide-y divide-line border-line border-t @2xl:border-t-0 @2xl:border-l @2xl:pl-8">
          {health.components.map((c) => {
            const cTone = componentTone(c);
            const pct = c.maxPoints === 0 ? 0 : (c.points / c.maxPoints) * 100;
            return (
              <li
                key={c.key}
                className="py-3 first:pt-3 last:pb-0 @2xl:first:pt-0"
                data-testid={`health-component-${c.key}`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 text-body">
                    <span className="font-medium text-fg">{c.label}</span>
                    <span className="tabular ml-2 text-fg-muted text-caption">
                      {c.displayValue}
                    </span>
                  </p>
                  <p className="tabular shrink-0 text-body">
                    <span className="font-semibold text-fg">{Math.round(c.points * 10) / 10}</span>
                    <span className="text-fg-subtle">/{c.maxPoints}</span>
                    <span className="sr-only"> points</span>
                  </p>
                </div>
                <div
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-4 dark:bg-gray-5"
                  aria-hidden="true"
                >
                  <div
                    className={cn("h-full rounded-full", toneSolidClass[cTone])}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-fg-subtle text-caption">{c.reason}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
