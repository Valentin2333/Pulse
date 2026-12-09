"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrencyCompact, formatPercent } from "@/lib/format";

export interface WorkloadChartDatum {
  name: string;
  bookAcv: number;
  atRiskAcv: number;
}

const SERIES = [
  { key: "bookAcv", label: "Book ACV", color: "var(--series-1)" },
  { key: "atRiskAcv", label: "At-risk ACV", color: "var(--series-2)" },
] as const;

function TooltipBody({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: WorkloadChartDatum }[];
}) {
  const d = payload?.[0]?.payload;
  if (!active || d === undefined) return null;
  return (
    <div className="min-w-44 rounded-lg border border-line bg-overlay px-3 py-2 text-caption shadow-md">
      <p className="mb-1.5 font-medium text-fg">{d.name}</p>
      <ul className="flex flex-col gap-1">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-fg-muted">
              <span
                aria-hidden="true"
                className="size-2 rounded-[2px]"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </span>
            <span className="tabular font-medium text-fg">{formatCurrencyCompact(d[s.key])}</span>
          </li>
        ))}
        <li className="flex justify-between gap-4 border-line-subtle border-t pt-1 text-fg-muted">
          Share at risk
          <span className="tabular font-medium text-fg">
            {d.bookAcv === 0 ? "–" : formatPercent(d.atRiskAcv / d.bookAcv, 0)}
          </span>
        </li>
      </ul>
    </div>
  );
}

/** Book ACV vs at-risk ACV per account manager (grouped horizontal bars, one axis). */
export function WorkloadChart({ data }: { data: WorkloadChartDatum[] }) {
  const summary = data
    .map(
      (d) =>
        `${d.name}: book ${formatCurrencyCompact(d.bookAcv)}, at risk ${formatCurrencyCompact(d.atRiskAcv)}`,
    )
    .join("; ");
  return (
    <figure className="flex flex-col gap-3" data-testid="workload-chart">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-fg-muted">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-[3px]"
              style={{ backgroundColor: s.color }}
            />
            {s.label}
          </span>
        ))}
      </figcaption>
      <div
        role="img"
        aria-label={`Book and at-risk ACV by account manager. ${summary}`}
        className="h-72 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            accessibilityLayer={false}
            margin={{ top: 0, right: 48, bottom: 0, left: 0 }}
            barGap={2}
            barCategoryGap="22%"
          >
            <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
            <XAxis
              type="number"
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
              tick={{ fill: "var(--chart-text)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={92}
              tick={{ fill: "var(--fg-muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip cursor={{ fill: "var(--hover)" }} content={<TooltipBody />} />
            {SERIES.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={s.color}
                radius={[0, 4, 4, 0]}
                maxBarSize={14}
                isAnimationActive={false}
              >
                <LabelList
                  dataKey={s.key}
                  position="right"
                  formatter={(v: unknown) =>
                    typeof v === "number" ? formatCurrencyCompact(v) : ""
                  }
                  style={{ fill: "var(--fg-muted)", fontSize: 11 }}
                />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
