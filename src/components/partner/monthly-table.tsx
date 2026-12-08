import { Table2 } from "lucide-react";
import { formatCurrencyCompact, formatMonthYear, formatNumber, formatPercent } from "@/lib/format";
import type { MonthlyRow } from "./chart-data";

/** Table view of the charts: every value is reachable without hovering. */
export function MonthlyTable({ rows }: { rows: MonthlyRow[] }) {
  return (
    <details className="group rounded-xl border border-line bg-surface shadow-card">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-medium text-fg-muted text-sm transition-colors hover:text-fg sm:px-5 [&::-webkit-details-marker]:hidden">
        <Table2 className="size-4 text-fg-subtle" aria-hidden="true" />
        <span className="group-open:hidden">Show chart data as a table</span>
        <span className="hidden group-open:inline">Hide data table</span>
      </summary>
      <div className="overflow-x-auto border-line border-t">
        <table className="w-full min-w-[40rem] text-sm">
          <caption className="sr-only">Monthly totals for the last 12 months</caption>
          <thead className="bg-surface-2/60 text-fg-subtle text-xs">
            <tr>
              <th scope="col" className="h-9 px-4 text-left font-medium sm:pl-5">
                Month
              </th>
              <th scope="col" className="px-3 text-right font-medium">
                Card spend
              </th>
              <th scope="col" className="px-3 text-right font-medium">
                Avg active cards
              </th>
              <th scope="col" className="px-3 text-right font-medium">
                Decline rate
              </th>
              <th scope="col" className="px-3 text-right font-medium">
                USDC
              </th>
              <th scope="col" className="px-3 text-right font-medium">
                EURC
              </th>
              <th scope="col" className="px-4 text-right font-medium sm:pr-5">
                USDT
              </th>
            </tr>
          </thead>
          <tbody className="tabular divide-y divide-line text-fg-muted">
            {rows.map((r) => (
              <tr key={r.month}>
                <th scope="row" className="h-9 px-4 text-left font-medium text-fg sm:pl-5">
                  {formatMonthYear(r.month)}
                </th>
                <td className="px-3 text-right">{formatCurrencyCompact(r.spend)}</td>
                <td className="px-3 text-right">{formatNumber(r.avgActiveCards)}</td>
                <td
                  className={`px-3 text-right ${r.declineRate > 0.05 ? "font-medium text-crit-fg" : ""}`}
                >
                  {formatPercent(r.declineRate)}
                </td>
                <td className="px-3 text-right">{formatCurrencyCompact(r.funding.USDC)}</td>
                <td className="px-3 text-right">{formatCurrencyCompact(r.funding.EURC)}</td>
                <td className="px-4 text-right sm:pr-5">{formatCurrencyCompact(r.funding.USDT)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
