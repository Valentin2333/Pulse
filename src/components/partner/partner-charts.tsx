"use client";

import type { ReactNode } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Delta } from "@/components/ui/delta";
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
  formatMonth,
  formatMonthYear,
  formatNumber,
  formatNumberCompact,
  formatPercent,
} from "@/lib/format";
import type { FundingAsset } from "@/lib/types";
import type { ChartData } from "./chart-data";

const AXIS_TICK = { fill: "var(--chart-text)", fontSize: 11 };
const GRID = "var(--chart-grid)";
const ASSETS: { key: FundingAsset; color: string }[] = [
  { key: "USDC", color: "var(--series-1)" },
  { key: "EURC", color: "var(--series-2)" },
  { key: "USDT", color: "var(--series-3)" },
];

interface TooltipRow {
  label: string;
  value: string;
  color: string;
  /** "line" draws a short stroke key, "box" a filled square. */
  shape?: "line" | "box";
}

function TooltipCard({ title, rows }: { title: string; rows: TooltipRow[] }) {
  return (
    <div className="min-w-40 rounded-lg border border-line bg-overlay px-3 py-2 text-caption shadow-lg">
      <p className="mb-1.5 font-medium text-fg">{title}</p>
      <ul className="flex flex-col gap-1">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-fg-muted">
              <span
                aria-hidden="true"
                className={row.shape === "box" ? "size-2 rounded-[2px]" : "h-0.5 w-3 rounded-full"}
                style={{ backgroundColor: row.color }}
              />
              {row.label}
            </span>
            <span className="tabular font-medium text-fg">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LegendItem({
  color,
  label,
  shape = "line",
}: {
  color: string;
  label: string;
  shape?: "line" | "box" | "wash";
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={
          shape === "box"
            ? "size-2.5 rounded-[3px]"
            : shape === "wash"
              ? "h-2.5 w-3.5 rounded-[3px] border"
              : "h-0.5 w-3.5 rounded-full"
        }
        style={
          shape === "wash"
            ? {
                backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)`,
                borderColor: `color-mix(in srgb, ${color} 45%, transparent)`,
              }
            : { backgroundColor: color }
        }
      />
      {label}
    </span>
  );
}

function ChartCard({
  title,
  subtitle,
  headline,
  legend,
  summary,
  testId,
  children,
}: {
  title: string;
  subtitle: string;
  headline?: ReactNode;
  legend?: ReactNode;
  summary: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <figure
      data-testid={testId}
      className="flex min-w-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-fg text-h3">{title}</h3>
          <p className="mt-0.5 text-fg-subtle text-caption">{subtitle}</p>
        </div>
        {headline ? <div className="shrink-0 text-right">{headline}</div> : null}
      </div>
      {legend ? (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-fg-muted text-caption">
          {legend}
        </div>
      ) : null}
      <div role="img" aria-label={summary} className="mt-3 h-48 w-full sm:h-52">
        {children}
      </div>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}

function Headline({
  value,
  change,
  upIsGood = true,
}: {
  value: string;
  change?: number;
  upIsGood?: boolean;
}) {
  return (
    <>
      <p className="font-semibold text-fg text-body">{value}</p>
      {change !== undefined ? (
        <Delta
          value={change}
          upIsGood={upIsGood}
          className="text-caption"
          label="vs previous 30 days"
        />
      ) : null}
    </>
  );
}

function sumLast(values: number[], n: number, offset = 0): number {
  const end = values.length - offset;
  return values.slice(Math.max(0, end - n), end).reduce((a, b) => a + b, 0);
}

function pctChange(current: number, previous: number): number {
  return previous === 0 ? 0 : (current - previous) / previous;
}

export function PartnerCharts({ data }: { data: ChartData }) {
  const { daily, funding, monthTicks, summaries } = data;
  const spend = daily.map((d) => d.spend);
  const spend30 = sumLast(spend, 30);
  const spendPrev30 = sumLast(spend, 30, 30);
  const lastCards = daily.at(-1)?.activeCards ?? 0;
  const cards30 =
    sumLast(
      daily.map((d) => d.activeCards),
      30,
    ) / 30;
  const cardsPrev30 =
    sumLast(
      daily.map((d) => d.activeCards),
      30,
      30,
    ) / 30;
  const lastDecline = daily.at(-1)?.decline7 ?? null;
  const maxDecline = daily.reduce((m, d) => Math.max(m, d.decline7 ?? 0), 0);
  // Even 2-point steps up to at least 8%, so the 5% threshold always sits inside the plot.
  const declineMax = Math.max(0.08, Math.ceil((maxDecline * 1.1) / 0.02) * 0.02);
  const declineTicks = Array.from(
    { length: Math.round(declineMax / 0.02) + 1 },
    (_, i) => i * 0.02,
  );
  const activeAssets = ASSETS.filter((a) => funding.some((m) => m[a.key] > 0));
  const topAsset = activeAssets.at(-1)?.key;
  const fundingLast = funding.at(-1);
  const fundingLastTotal = fundingLast ? ASSETS.reduce((s, a) => s + fundingLast[a.key], 0) : 0;

  const xAxisDaily = (
    <XAxis
      dataKey="date"
      ticks={monthTicks}
      tickFormatter={(v: string) => formatMonth(v)}
      tick={AXIS_TICK}
      axisLine={{ stroke: "var(--chart-axis)" }}
      tickLine={false}
      minTickGap={18}
      interval="preserveStartEnd"
    />
  );

  return (
    <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
      <ChartCard
        testId="chart-spend"
        title="Card spend"
        subtitle="Daily, last 12 months"
        summary={summaries.spend}
        headline={
          <Headline
            value={`${formatCurrencyCompact(spend30)} · 30d`}
            change={pctChange(spend30, spendPrev30)}
          />
        }
        legend={
          <>
            <LegendItem color="var(--series-1)" label="Daily" shape="wash" />
            <LegendItem color="var(--series-1)" label="7-day average" />
          </>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={daily} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            {xAxisDaily}
            <YAxis
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <Tooltip
              cursor={{ stroke: "var(--line-strong)" }}
              content={({ active, payload, label }) => {
                const p = payload?.[0]?.payload as (typeof daily)[number] | undefined;
                if (!active || p === undefined) return null;
                return (
                  <TooltipCard
                    title={formatDate(String(label))}
                    rows={[
                      {
                        label: "Daily",
                        value: formatCurrency(p.spend),
                        color: "var(--series-1)",
                        shape: "box",
                      },
                      ...(p.spend7 === null
                        ? []
                        : [
                            {
                              label: "7-day avg",
                              value: formatCurrency(p.spend7),
                              color: "var(--series-1)",
                            },
                          ]),
                    ]}
                  />
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="spend"
              name="Daily"
              stroke="var(--series-1)"
              strokeOpacity={0.35}
              strokeWidth={1}
              fill="var(--series-1)"
              fillOpacity={0.1}
              isAnimationActive={false}
              activeDot={false}
            />
            <Line
              type="monotone"
              dataKey="spend7"
              name="7-day average"
              stroke="var(--series-1)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2 }}
              isAnimationActive={false}
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        testId="chart-active-cards"
        title="Active cards"
        subtitle="Daily, last 12 months"
        summary={summaries.cards}
        headline={
          <Headline value={formatNumber(lastCards)} change={pctChange(cards30, cardsPrev30)} />
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={daily} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            {xAxisDaily}
            <YAxis
              tickFormatter={(v: number) => formatNumberCompact(v)}
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={48}
              domain={["auto", "auto"]}
            />
            <Tooltip
              cursor={{ stroke: "var(--line-strong)" }}
              content={({ active, payload, label }) => {
                const p = payload?.[0]?.payload as (typeof daily)[number] | undefined;
                if (!active || p === undefined) return null;
                return (
                  <TooltipCard
                    title={formatDate(String(label))}
                    rows={[
                      {
                        label: "Active cards",
                        value: formatNumber(p.activeCards),
                        color: "var(--series-1)",
                      },
                    ]}
                  />
                );
              }}
            />
            <Line
              type="monotone"
              dataKey="activeCards"
              name="Active cards"
              stroke="var(--series-1)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        testId="chart-decline-rate"
        title="Decline rate"
        subtitle="7-day rolling, transaction-weighted"
        summary={summaries.decline}
        headline={
          <p
            className={`font-semibold text-body ${(lastDecline ?? 0) > 0.05 ? "text-critical-fg" : "text-fg"}`}
          >
            {lastDecline === null ? "–" : formatPercent(lastDecline)}
            <span className="block font-normal text-fg-subtle text-caption">
              {lastDecline === null
                ? "no transactions"
                : lastDecline > 0.05
                  ? "above threshold"
                  : "latest"}
            </span>
          </p>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={daily} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            {xAxisDaily}
            <YAxis
              tickFormatter={(v: number) => formatPercent(v, 0)}
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={48}
              domain={[0, declineMax]}
              ticks={declineTicks}
            />
            <Tooltip
              cursor={{ stroke: "var(--line-strong)" }}
              content={({ active, payload, label }) => {
                const p = payload?.[0]?.payload as (typeof daily)[number] | undefined;
                if (!active || p === undefined) return null;
                return (
                  <TooltipCard
                    title={formatDate(String(label))}
                    rows={[
                      {
                        label: "Decline rate",
                        value: p.decline7 === null ? "No transactions" : formatPercent(p.decline7),
                        color: "var(--series-1)",
                      },
                      { label: "Threshold", value: "5.0%", color: "var(--critical)" },
                    ]}
                  />
                );
              }}
            />
            <ReferenceLine
              y={0.05}
              stroke="var(--critical)"
              strokeDasharray="4 4"
              strokeWidth={1.25}
              label={{
                value: "5% threshold",
                position: "insideTopRight",
                fill: "var(--fg-muted)",
                fontSize: 11,
              }}
            />
            <Line
              type="monotone"
              dataKey="decline7"
              name="Decline rate"
              stroke="var(--series-1)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        testId="chart-funding"
        title="Stablecoin funding"
        subtitle="Monthly, by asset"
        summary={summaries.funding}
        headline={
          <p className="font-semibold text-fg text-body">
            {formatCurrencyCompact(fundingLastTotal)}
            <span className="block font-normal text-fg-subtle text-caption">
              {fundingLast ? formatMonthYear(fundingLast.month) : ""}
            </span>
          </p>
        }
        legend={activeAssets.map((a) => (
          <LegendItem key={a.key} color={a.color} label={a.key} shape="box" />
        ))}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={funding} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis
              dataKey="month"
              tickFormatter={(v: string) => formatMonth(v)}
              tick={AXIS_TICK}
              axisLine={{ stroke: "var(--chart-axis)" }}
              tickLine={false}
              minTickGap={8}
              interval="preserveStartEnd"
            />
            <YAxis
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-2)" }}
              content={({ active, payload, label }) => {
                const p = payload?.[0]?.payload as (typeof funding)[number] | undefined;
                if (!active || p === undefined) return null;
                const total = ASSETS.reduce((s, a) => s + p[a.key], 0);
                return (
                  <TooltipCard
                    title={formatMonthYear(String(label))}
                    rows={[
                      ...activeAssets.map((a) => ({
                        label: a.key,
                        value: formatCurrencyCompact(p[a.key]),
                        color: a.color,
                        shape: "box" as const,
                      })),
                      { label: "Total", value: formatCurrencyCompact(total), color: "transparent" },
                    ]}
                  />
                );
              }}
            />
            {activeAssets.map((a) => (
              <Bar
                key={a.key}
                dataKey={a.key}
                stackId="funding"
                fill={a.color}
                stroke="var(--surface)"
                strokeWidth={2}
                maxBarSize={24}
                radius={a.key === topAsset ? [4, 4, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
