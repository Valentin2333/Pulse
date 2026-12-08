import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { SeverityBadge } from "@/components/ui/badge";
import { ruleLabel } from "@/components/ui/labels";
import type { Alert } from "@/lib/analytics/types";

const railClass = {
  high: "bg-crit",
  med: "bg-warn",
  low: "bg-fg-subtle/50",
} as const;

/** One alert. With `partnerName`, the whole card links to the partner page. */
export function AlertItem({ alert, partnerName }: { alert: Alert; partnerName?: string }) {
  const linked = partnerName !== undefined;
  return (
    <li
      data-testid="alert-item"
      data-rule={alert.rule}
      data-severity={alert.severity}
      className={`group relative flex gap-3 overflow-hidden rounded-lg border border-line bg-surface p-3.5 pl-4 ${
        linked ? "shadow-card transition-colors hover:border-line-strong hover:bg-surface-2/50" : ""
      }`}
    >
      <span
        className={`absolute inset-y-0 left-0 w-[3px] ${railClass[alert.severity]}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <SeverityBadge severity={alert.severity} />
          <span className="text-fg-subtle text-xs">{ruleLabel[alert.rule]}</span>
        </div>
        {linked ? (
          <p className="mt-2 font-medium text-fg-muted text-xs">
            <Link
              href={`/partners/${alert.partnerId}` as Route}
              className="text-fg after:absolute after:inset-0 hover:underline"
            >
              {partnerName}
            </Link>
          </p>
        ) : null}
        <p className={`${linked ? "mt-0.5" : "mt-2"} font-medium text-fg text-sm`}>{alert.title}</p>
        <p className="mt-1 text-pretty text-fg-muted text-sm leading-relaxed">{alert.message}</p>
      </div>
      {linked ? (
        <ChevronRight
          className="mt-0.5 size-4 shrink-0 self-center text-fg-subtle transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      ) : null}
    </li>
  );
}
