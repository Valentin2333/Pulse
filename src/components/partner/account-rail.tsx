import { ArrowRight, CheckCircle2, CircleDot, Flag, Star } from "lucide-react";
import Link from "next/link";
import { route } from "@/components/shell/nav-config";
import { Avatar } from "@/components/ui/avatar";
import { Badge, PriorityBadge, SeverityBadge, toneSolidClass } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { RelativeDate } from "@/components/ui/date-text";
import {
  contactRoleLabel,
  forecastLabel,
  forecastTone,
  sentimentLabel,
  sentimentTone,
  stageLabel,
  stageTone,
} from "@/components/ui/labels";
import { AS_OF, daysBetween } from "@/lib/as-of";
import type { PlaybookProgress } from "@/lib/domain/types";
import { formatCurrencyCompact, formatDate, formatDayCount } from "@/lib/format";
import type { Contact, Escalation, Renewal, Task } from "@/lib/types";
import { AddTaskButton } from "./add-task-button";

function TabLink({
  partnerId,
  tab,
  children,
}: {
  partnerId: string;
  tab: string;
  children: string;
}) {
  return (
    <Link
      href={route(`/partners/${partnerId}?tab=${tab}`)}
      scroll={false}
      className="focus-ring inline-flex items-center gap-1 rounded-sm font-medium text-accent-fg text-small hover:underline"
    >
      {children}
      <ArrowRight className="size-3.5" aria-hidden="true" />
    </Link>
  );
}

function byUrgency(a: Task, b: Task): number {
  return a.dueDate.localeCompare(b.dueDate) || (a.priority === "high" ? -1 : 0);
}

/** Top 3 open tasks plus the next renewal playbook step. */
export function NextSteps({
  partnerId,
  tasks,
  playbook,
  churned,
}: {
  partnerId: string;
  tasks: Task[];
  playbook: PlaybookProgress[];
  churned: boolean;
}) {
  const open = tasks.filter((t) => t.status === "open").sort(byUrgency);
  const top = open.slice(0, 3);
  const nextStep = churned
    ? undefined
    : playbook.find(
        (p) =>
          (p.state === "overdue" || p.state === "upcoming" || p.state === "open") &&
          !top.some((t) => t.id === p.taskId),
      );
  return (
    <Card aria-labelledby="next-steps-heading" data-testid="next-steps">
      <CardHeader
        id="next-steps-heading"
        title="Next steps"
        description={open.length === 0 ? "Nothing open" : `${open.length} open on this account`}
        action={<AddTaskButton partnerId={partnerId} size="sm" variant="ghost" label="Add" />}
      />
      <div className="flex flex-col gap-3 px-4 pt-3 pb-4 sm:px-5">
        {top.length === 0 ? (
          <p className="text-fg-subtle text-small">
            No open tasks. Add one to plan the next touchpoint.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-line-subtle">
            {top.map((t) => (
              <li key={t.id} className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0">
                <CircleDot
                  className={cn(
                    "mt-0.5 size-4 shrink-0",
                    t.dueDate < AS_OF ? "text-critical" : "text-fg-subtle",
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-body text-fg leading-snug">{t.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-caption text-fg-subtle">
                    <RelativeDate value={t.dueDate} due highlightOverdue />
                    <PriorityBadge priority={t.priority} />
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {nextStep ? (
          <div className="rounded-lg border border-line bg-sunken/50 p-3">
            <p className="flex items-center gap-1.5 text-caption text-fg-subtle">
              <Flag className="size-3.5" aria-hidden="true" />
              Next playbook step · {nextStep.step.key}
            </p>
            <p className="mt-1 font-medium text-body text-fg">{nextStep.step.title}</p>
            <p className="mt-0.5 text-caption">
              <RelativeDate value={nextStep.dueDate} due highlightOverdue />
              {nextStep.taskId === null ? (
                <span className="text-fg-subtle"> · no task yet</span>
              ) : null}
            </p>
          </div>
        ) : null}
        <TabLink partnerId={partnerId} tab="tasks">
          All tasks
        </TabLink>
      </div>
    </Card>
  );
}

export function RenewalSnapshot({
  partnerId,
  renewal,
  playbook,
}: {
  partnerId: string;
  renewal: Renewal;
  playbook: PlaybookProgress[];
}) {
  const days = daysBetween(AS_OF, renewal.renewalDate);
  const done = playbook.filter((p) => p.state === "done").length;
  const needed = playbook.filter((p) => p.state !== "not_needed").length;
  return (
    <Card aria-labelledby="renewal-snap-heading" data-testid="renewal-snapshot">
      <CardHeader
        id="renewal-snap-heading"
        title="Renewal"
        description={formatDate(renewal.renewalDate)}
        action={<Badge tone={stageTone[renewal.stage]}>{stageLabel[renewal.stage]}</Badge>}
      />
      <div className="flex flex-col gap-3 px-4 pt-3 pb-4 sm:px-5">
        <dl className="grid grid-cols-3 gap-3">
          <div>
            <dt className="text-caption text-fg-subtle">{days < 0 ? "Overdue" : "Days left"}</dt>
            <dd
              className={cn(
                "tabular mt-0.5 font-semibold text-h2",
                days < 0 ? "text-critical-fg" : days <= 60 ? "text-warning-fg" : "text-fg",
              )}
            >
              {Math.abs(days)}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-fg-subtle">ACV</dt>
            <dd className="tabular mt-0.5 font-semibold text-fg text-h2">
              {formatCurrencyCompact(renewal.currentAcv)}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-fg-subtle">Forecast</dt>
            <dd className="mt-1.5">
              <Badge tone={forecastTone[renewal.forecast]} dot>
                {forecastLabel[renewal.forecast]}
              </Badge>
            </dd>
          </div>
        </dl>
        <p className="text-small">
          <span className="text-fg-subtle">Next step: </span>
          <span className={renewal.nextStep ? "text-fg" : "text-fg-subtle italic"}>
            {renewal.nextStep ?? "Not set"}
          </span>
        </p>
        {needed > 0 ? (
          <p className="text-caption text-fg-subtle">
            Playbook {done} of {needed} steps done
          </p>
        ) : null}
        <TabLink partnerId={partnerId} tab="renewal">
          Open renewal plan
        </TabLink>
      </div>
    </Card>
  );
}

export function KeyPeople({
  partnerId,
  contacts,
  gapCount,
}: {
  partnerId: string;
  contacts: Contact[];
  gapCount: number;
}) {
  const shown = [...contacts].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)).slice(0, 4);
  return (
    <Card aria-labelledby="people-heading" data-testid="key-people">
      <CardHeader
        id="people-heading"
        title="Key people"
        description={`${contacts.length} ${contacts.length === 1 ? "contact" : "contacts"} mapped`}
        action={
          gapCount > 0 ? (
            <Badge tone="warning">
              {gapCount} {gapCount === 1 ? "gap" : "gaps"}
            </Badge>
          ) : null
        }
      />
      <div className="flex flex-col gap-3 px-4 pt-3 pb-4 sm:px-5">
        {shown.length === 0 ? (
          <p className="text-fg-subtle text-small">No contacts mapped yet.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {shown.map((c) => (
              <li key={c.id} className="flex items-center gap-2.5">
                <Avatar name={c.name} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 truncate font-medium text-body text-fg">
                    {c.name}
                    {c.isPrimary ? (
                      <Star
                        className="size-3 shrink-0 fill-warning text-warning"
                        aria-label="Primary contact"
                      />
                    ) : null}
                  </p>
                  <p className="truncate text-caption text-fg-subtle">
                    {contactRoleLabel[c.role]} ·{" "}
                    {c.lastContactedAt ? (
                      <RelativeDate value={c.lastContactedAt} />
                    ) : (
                      "never contacted"
                    )}
                  </p>
                </div>
                <span
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    toneSolidClass[sentimentTone[c.sentiment]],
                  )}
                  title={`${sentimentLabel[c.sentiment]} sentiment`}
                  aria-hidden="true"
                />
                <span className="sr-only">{sentimentLabel[c.sentiment]} sentiment</span>
              </li>
            ))}
          </ul>
        )}
        <TabLink partnerId={partnerId} tab="stakeholders">
          Stakeholder map
        </TabLink>
      </div>
    </Card>
  );
}

export function EscalationsCard({ escalations }: { escalations: Escalation[] }) {
  const sorted = [...escalations].sort((a, b) => {
    const openA = a.resolvedAt === null ? 0 : 1;
    const openB = b.resolvedAt === null ? 0 : 1;
    return openA - openB || b.openedAt.localeCompare(a.openedAt);
  });
  const open = sorted.filter((e) => e.resolvedAt === null).length;
  const shown = sorted.slice(0, 4);
  return (
    <Card aria-labelledby="escalations-heading" data-testid="partner-escalations">
      <CardHeader
        id="escalations-heading"
        title="Escalations"
        description={
          sorted.length === 0 ? "None on record" : `${open} open · ${sorted.length - open} resolved`
        }
      />
      <div className="px-4 pt-3 pb-4 sm:px-5">
        {shown.length === 0 ? (
          <p className="text-fg-subtle text-small">No escalations on record.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {shown.map((e) => {
              const isOpen = e.resolvedAt === null;
              const days = daysBetween(e.openedAt, e.resolvedAt ?? AS_OF);
              return (
                <li
                  key={e.id}
                  data-testid="escalation-item"
                  data-open={isOpen}
                  className={cn(
                    "rounded-lg border p-3",
                    isOpen ? "border-critical-line bg-critical-soft/50" : "border-line",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isOpen ? (
                      <SeverityBadge severity={e.severity} />
                    ) : (
                      <Badge tone="positive" icon={<CheckCircle2 aria-hidden="true" />}>
                        Resolved
                      </Badge>
                    )}
                    <Badge>{e.team}</Badge>
                  </div>
                  <p className="mt-1.5 text-body text-fg leading-snug">{e.summary}</p>
                  <p className="tabular mt-1 text-caption text-fg-subtle">
                    {formatDate(e.openedAt)} ·{" "}
                    {isOpen
                      ? `open ${formatDayCount(days)}`
                      : `resolved in ${formatDayCount(days)}`}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
