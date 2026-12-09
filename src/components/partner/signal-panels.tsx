"use client";

import { Check, Lightbulb, ListPlus, Mail, ShieldCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge, SeverityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ruleLabel, severityRank, suggestionLabel } from "@/components/ui/labels";
import { toast } from "@/components/ui/toast";
import { createTaskFromAlert } from "@/lib/actions/tasks";
import type { Alert, ExpansionSuggestion } from "@/lib/analytics/types";
import { AS_OF, addDays } from "@/lib/as-of";
import { useAccount } from "./account-context";

/** Title of the task created from an alert; also used to detect an existing one. */
export function alertTaskTitle(alert: Alert, partnerName: string): string {
  return `${alert.title} · ${partnerName}`;
}

function AlertRow({ alert, hasTask }: { alert: Alert; hasTask: boolean }) {
  const { data } = useAccount();
  const [created, setCreated] = useState(hasTask);
  const [pending, startTransition] = useTransition();
  const create = () =>
    startTransition(async () => {
      const result = await createTaskFromAlert({
        partnerId: data.partnerId,
        title: alertTaskTitle(alert, data.partnerName),
        dueDate: alert.severity === "high" ? AS_OF : addDays(AS_OF, 2),
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setCreated(true);
      toast.success("Task created", { description: result.data.title });
    });
  return (
    <li
      className="flex flex-col gap-2 rounded-lg border border-line bg-sunken/40 p-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
      data-testid="alert-item"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <SeverityBadge severity={alert.severity} />
          <span className="text-caption text-fg-subtle">{ruleLabel[alert.rule]}</span>
        </div>
        <p className="mt-1.5 font-medium text-body text-fg">{alert.title}</p>
        <p className="mt-0.5 text-pretty text-fg-muted text-small">{alert.message}</p>
      </div>
      {created ? (
        <Badge tone="positive" icon={<Check aria-hidden="true" />} className="self-start">
          Task open
        </Badge>
      ) : (
        <Button
          size="sm"
          leadingIcon={<ListPlus aria-hidden="true" />}
          onClick={create}
          loading={pending}
          className="self-start"
        >
          Create task
        </Button>
      )}
    </li>
  );
}

export function AlertsPanel({ alerts, taskTitles }: { alerts: Alert[]; taskTitles: string[] }) {
  const { data } = useAccount();
  const sorted = [...alerts].sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
  const existing = new Set(taskTitles);
  return (
    <Card aria-labelledby="alerts-heading" data-testid="partner-alerts">
      <CardHeader
        id="alerts-heading"
        title="Active alerts"
        description="Churn signals from the last 30–60 days"
        action={
          sorted.length > 0 ? (
            <Badge tone="critical" className="tabular">
              {sorted.length}
            </Badge>
          ) : null
        }
      />
      <div className="p-4 pt-3 sm:p-5 sm:pt-3">
        {sorted.length === 0 ? (
          <p className="flex items-center gap-2 rounded-lg bg-positive-soft px-3 py-2.5 text-positive-fg text-small">
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            No active alerts on this account.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sorted.map((a) => (
              <AlertRow
                key={a.id}
                alert={a}
                hasTask={existing.has(alertTaskTitle(a, data.partnerName))}
              />
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export function SuggestionsPanel({
  suggestions,
  suppressed,
}: {
  suggestions: ExpansionSuggestion[];
  suppressed: boolean;
}) {
  const { openComposer } = useAccount();
  return (
    <Card aria-labelledby="suggestions-heading" data-testid="partner-suggestions">
      <CardHeader
        id="suggestions-heading"
        title="Expansion opportunities"
        description="Rule-based, with the evidence behind each"
      />
      <div className="p-4 pt-3 sm:p-5 sm:pt-3">
        {suggestions.length === 0 ? (
          <p className="text-fg-subtle text-small">
            {suppressed
              ? "Suggestions are paused while the account is in the red health band."
              : "No expansion signals right now."}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {suggestions.map((s) => (
              <li key={s.id} className="rounded-lg border border-line bg-sunken/40 p-3.5">
                <div className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-md bg-accent-soft text-accent-fg">
                    <Lightbulb className="size-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-caption text-fg-subtle">{suggestionLabel[s.kind]}</span>
                </div>
                <p className="mt-2 font-medium text-body text-fg">{s.title}</p>
                <p className="mt-1 text-pretty text-fg-muted text-small">{s.rationale}</p>
                <Button
                  size="sm"
                  variant="ghost"
                  className="-ml-2 mt-2 text-accent-fg"
                  leadingIcon={<Mail aria-hidden="true" />}
                  onClick={() => openComposer({ template: "expansion_intro" })}
                >
                  Draft email
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
