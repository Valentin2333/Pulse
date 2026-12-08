import { CheckCircle2, CircleDot, Lightbulb, ShieldCheck } from "lucide-react";
import { AlertItem } from "@/components/alerts/alert-item";
import { Badge, SeverityBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { severityRank, suggestionLabel } from "@/components/ui/labels";
import type { Alert, ExpansionSuggestion } from "@/lib/analytics/types";
import { AS_OF, daysBetween } from "@/lib/as-of";
import { formatDate, formatDayCount } from "@/lib/format";
import type { Escalation } from "@/lib/types";

export function ActiveAlerts({ alerts }: { alerts: Alert[] }) {
  const sorted = [...alerts].sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
  return (
    <Card aria-labelledby="alerts-heading" data-testid="partner-alerts">
      <CardHeader
        id="alerts-heading"
        title="Active alerts"
        description="Churn signals from the last 30–60 days"
        action={
          sorted.length > 0 ? (
            <Badge tone="crit" className="tabular">
              {sorted.length}
            </Badge>
          ) : null
        }
      />
      <div className="p-4 pt-3 sm:p-5 sm:pt-3">
        {sorted.length === 0 ? (
          <p className="flex items-center gap-2 rounded-lg bg-good-soft px-3 py-2.5 text-good-fg text-sm">
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            No active alerts
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sorted.map((a) => (
              <AlertItem key={a.id} alert={a} />
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export function ExpansionSuggestions({
  suggestions,
  suppressed,
}: {
  suggestions: ExpansionSuggestion[];
  suppressed: boolean;
}) {
  return (
    <Card aria-labelledby="suggestions-heading" data-testid="partner-suggestions">
      <CardHeader
        id="suggestions-heading"
        title="Expansion opportunities"
        description="Rule-based, with the evidence behind each"
      />
      <div className="p-4 pt-3 sm:p-5 sm:pt-3">
        {suggestions.length === 0 ? (
          <p className="text-fg-subtle text-sm">
            {suppressed
              ? "Suggestions are paused while the partner is in the red health band."
              : "No expansion signals right now."}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {suggestions.map((s) => (
              <li key={s.id} className="rounded-lg border border-line bg-surface-2/50 p-3.5">
                <div className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-md bg-accent-soft text-accent-fg">
                    <Lightbulb className="size-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-fg-subtle text-xs">{suggestionLabel[s.kind]}</span>
                </div>
                <p className="mt-2 font-medium text-fg text-sm">{s.title}</p>
                <p className="mt-1 text-pretty text-fg-muted text-sm leading-relaxed">
                  {s.rationale}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export function EscalationTimeline({ escalations }: { escalations: Escalation[] }) {
  const sorted = [...escalations].sort((a, b) => {
    const openA = a.resolvedAt === null ? 0 : 1;
    const openB = b.resolvedAt === null ? 0 : 1;
    return openA - openB || b.openedAt.localeCompare(a.openedAt);
  });
  const open = sorted.filter((e) => e.resolvedAt === null).length;
  return (
    <Card aria-labelledby="escalations-heading" data-testid="partner-escalations">
      <CardHeader
        id="escalations-heading"
        title="Escalations"
        description={
          sorted.length === 0 ? "None on record" : `${open} open · ${sorted.length - open} resolved`
        }
      />
      <div className="p-4 pt-3 sm:p-5 sm:pt-3">
        {sorted.length === 0 ? (
          <p className="text-fg-subtle text-sm">No escalations on record.</p>
        ) : (
          <ol className="relative flex flex-col gap-3">
            <span className="absolute top-2 bottom-2 left-[7px] w-px bg-line" aria-hidden="true" />
            {sorted.map((e) => {
              const isOpen = e.resolvedAt === null;
              const days = isOpen
                ? daysBetween(e.openedAt, AS_OF)
                : daysBetween(e.openedAt, e.resolvedAt ?? e.openedAt);
              return (
                <li
                  key={e.id}
                  className="relative flex gap-3"
                  data-testid="escalation-item"
                  data-open={isOpen}
                >
                  <span
                    className={`relative z-10 mt-3 flex size-[15px] shrink-0 items-center justify-center rounded-full bg-surface ${
                      isOpen ? "text-crit" : "text-fg-subtle"
                    }`}
                    aria-hidden="true"
                  >
                    {isOpen ? (
                      <CircleDot className="size-[15px]" />
                    ) : (
                      <CheckCircle2 className="size-[15px]" />
                    )}
                  </span>
                  <div
                    className={`min-w-0 flex-1 rounded-lg border p-3 ${
                      isOpen ? "border-crit-line bg-crit-soft/60" : "border-line"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SeverityBadge severity={e.severity} />
                      <Badge>{e.team}</Badge>
                      {isOpen ? (
                        <Badge tone="crit" dot>
                          Open
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-2 text-fg text-sm leading-snug">{e.summary}</p>
                    <p className="tabular mt-1.5 text-fg-subtle text-xs">
                      {formatDate(e.openedAt)}
                      {isOpen
                        ? ` · open for ${formatDayCount(days)}`
                        : ` → ${formatDate(e.resolvedAt ?? e.openedAt)} · resolved in ${formatDayCount(days)}`}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Card>
  );
}
