"use client";

import { Check, ChevronRight, ListPlus, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { route } from "@/components/shell/nav-config";
import { Avatar } from "@/components/ui/avatar";
import { Badge, SeverityBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { ruleLabel, severityLabel, tierLabel } from "@/components/ui/labels";
import { toast } from "@/components/ui/toast";
import { createTaskFromAlert } from "@/lib/actions/tasks";
import type { Alert } from "@/lib/analytics/types";
import { formatCurrencyCompact } from "@/lib/format";
import { severities } from "@/lib/schemas";
import type { Severity, Tier } from "@/lib/types";

export interface InboxAlert {
  alert: Alert;
  partnerName: string;
  tier: Tier;
  acv: number;
  ownerName: string;
  chips: string[];
  /** Title for the task this alert would create. */
  taskTitle: string;
  taskDueDate: string;
  /** An alert task already exists for this alert. */
  hasTask: boolean;
}

const railClass: Record<Severity, string> = {
  high: "bg-critical",
  med: "bg-warning",
  low: "bg-gray-7",
};

function AlertRow({
  item,
  showOwner,
  created,
  onCreate,
}: {
  item: InboxAlert;
  showOwner: boolean;
  created: boolean;
  onCreate: () => void;
}) {
  const { alert } = item;
  const partnerHref = `/partners/${alert.partnerId}`;
  const done = item.hasTask || created;
  return (
    <li
      data-testid="alert-item"
      data-rule={alert.rule}
      data-severity={alert.severity}
      className="relative flex gap-3 overflow-hidden rounded-lg border border-line bg-surface p-3.5 pl-4 shadow-xs sm:p-4 sm:pl-5"
    >
      <span
        aria-hidden="true"
        className={cn("absolute inset-y-0 left-0 w-[3px]", railClass[alert.severity])}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <SeverityBadge severity={alert.severity} />
          <span className="text-caption text-fg-subtle">{ruleLabel[alert.rule]}</span>
          <span className="ml-auto flex items-center gap-1.5 text-caption text-fg-subtle">
            {tierLabel[item.tier]} · {formatCurrencyCompact(item.acv)} ACV
            {showOwner ? (
              <>
                <span aria-hidden="true">·</span>
                <Avatar name={item.ownerName} size="xs" />
                <span>{item.ownerName}</span>
              </>
            ) : null}
          </span>
        </div>
        <h3 className="mt-2 text-body text-fg">
          <Link
            href={route(partnerHref)}
            className="focus-ring rounded-sm font-semibold hover:underline"
          >
            {item.partnerName}
          </Link>
          <span className="text-fg-subtle"> · </span>
          <span className="font-medium">{alert.title}</span>
        </h3>
        <p className="mt-1 text-pretty text-fg-muted text-small">{alert.message}</p>
        {item.chips.length > 0 ? (
          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Evidence">
            {item.chips.map((chip) => (
              <li key={chip}>
                <Badge tone="neutral" variant="outline" className="tabular">
                  {chip}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={done ? "ghost" : "secondary"}
            disabled={done}
            leadingIcon={done ? <Check aria-hidden="true" /> : <ListPlus aria-hidden="true" />}
            onClick={onCreate}
            data-testid="alert-create-task"
          >
            {done ? "Task created" : "Create task"}
          </Button>
          <Link
            href={route(`${partnerHref}?action=email`)}
            className={buttonClass({ size: "sm", variant: "ghost" })}
          >
            <Mail aria-hidden="true" />
            Draft email
          </Link>
          <Link
            href={route(partnerHref)}
            className={buttonClass({ size: "sm", variant: "ghost", className: "sm:ml-auto" })}
          >
            Open account
            <ChevronRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </li>
  );
}

/** Alerts grouped by severity, with one-click triage actions. */
export function AlertInbox({ items, showOwner }: { items: InboxAlert[]; showOwner: boolean }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [created, markCreated] = useOptimistic(
    new Set<string>(),
    (state: Set<string>, id: string) => new Set(state).add(id),
  );

  const create = (item: InboxAlert) => {
    startTransition(async () => {
      markCreated(item.alert.id);
      const result = await createTaskFromAlert({
        partnerId: item.alert.partnerId,
        title: item.taskTitle,
        dueDate: item.taskDueDate,
      }).catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      if (result.ok) {
        toast.success("Task created", {
          description: item.taskTitle,
          action: { label: "View", onClick: () => router.push(route("/tasks")) },
        });
      } else {
        toast.error(result.error, { description: "The task was not created." });
      }
    });
  };

  return (
    <div className="flex flex-col gap-8">
      {severities
        .slice()
        .reverse()
        .map((severity) => {
          const group = items.filter((i) => i.alert.severity === severity);
          if (group.length === 0) return null;
          const id = `sev-${severity}`;
          return (
            <section key={severity} aria-labelledby={id}>
              <h2 id={id} className="mb-3 flex items-baseline gap-2 text-fg text-h3">
                {severityLabel[severity]} severity
                <span className="tabular font-normal text-body text-fg-subtle">{group.length}</span>
              </h2>
              <ul className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
                {group.map((item) => (
                  <AlertRow
                    key={item.alert.id}
                    item={item}
                    showOwner={showOwner}
                    created={created.has(item.alert.id)}
                    onCreate={() => create(item)}
                  />
                ))}
              </ul>
            </section>
          );
        })}
    </div>
  );
}
