import { formatCurrencyCompact, formatMonthYear, formatNumber, formatPercent } from "@/lib/format";
import type { MonthlyRow } from "./chart-data";

/** Table view of the charts: every value is reachable without hovering. */
export function MonthlyTable({ rows }: { rows: MonthlyRow[] }) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs"
      data-testid="chart-table"
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-body">
          <caption className="sr-only">
            Monthly card spend, active cards, decline rate and stablecoin funding for the last 12
            months
          </caption>
          <thead className="bg-sunken/60 text-fg-subtle text-caption">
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
                  className={`px-3 text-right ${r.declineRate > 0.05 ? "font-medium text-critical-fg" : ""}`}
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
    </div>
  );
}
