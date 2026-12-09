"use client";

import { ChevronDown, ChevronUp, History, Loader2 } from "lucide-react";
import { useMemo, useOptimistic, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, SeverityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { DateText } from "@/components/ui/date-text";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/radio-group";
import { TimelineItem } from "@/components/ui/timeline";
import { formatMonthYear } from "@/lib/format";
import type { Note } from "@/lib/types";
import { useAccount } from "./account-context";
import { ActivityComposer } from "./activity-composer";
import {
  type ActivityEvent,
  type ActivityFilter,
  matchesFilter,
  noteToEvent,
} from "./activity-events";
import { ACTIVITY_ICON, ACTIVITY_TONE } from "./activity-icons";

const FILTERS: { value: ActivityFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "call", label: "Calls" },
  { value: "meeting", label: "Meetings" },
  { value: "QBR", label: "QBRs" },
  { value: "email", label: "Emails" },
  { value: "internal", label: "Internal" },
  { value: "escalation", label: "Escalations" },
  { value: "task", label: "Tasks" },
];

const LONG_BODY = 360;

function Body({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  if (text.length <= LONG_BODY) return <>{text}</>;
  return (
    <>
      {expanded ? text : `${text.slice(0, LONG_BODY).trimEnd()}…`}
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="focus-ring mt-1 flex items-center gap-0.5 rounded-sm font-medium text-accent-fg text-caption hover:underline"
      >
        {expanded ? (
          <>
            Show less <ChevronUp className="size-3.5" aria-hidden="true" />
          </>
        ) : (
          <>
            Show more <ChevronDown className="size-3.5" aria-hidden="true" />
          </>
        )}
      </button>
    </>
  );
}

function EventItem({ event }: { event: ActivityEvent }) {
  const { data } = useAccount();
  const Icon = ACTIVITY_ICON[event.kind];
  const author = event.authorId ? data.team.find((m) => m.id === event.authorId) : undefined;
  const contact = event.contactId ? data.contacts.find((c) => c.id === event.contactId) : undefined;
  return (
    <TimelineItem
      icon={event.pending ? <Loader2 className="animate-spin" /> : <Icon />}
      tone={ACTIVITY_TONE[event.kind]}
      className={event.pending ? "opacity-70" : undefined}
      title={
        <span data-testid="note-item" data-kind={event.kind} className="break-words">
          {event.title}
        </span>
      }
      meta={
        <span className="flex items-center gap-1.5">
          {author ? (
            <>
              <Avatar name={author.name} size="xs" />
              <span className="max-sm:sr-only">{author.name}</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          {event.pending ? "Saving…" : <DateText value={event.at} format="short" />}
        </span>
      }
    >
      {event.meta || contact || event.severity ? (
        <span className="mb-1 flex flex-wrap items-center gap-1.5">
          {event.severity ? <SeverityBadge severity={event.severity} /> : null}
          {event.meta ? <Badge variant="outline">{event.meta}</Badge> : null}
          {contact ? (
            <Badge
              icon={<Avatar name={contact.name} size="xs" className="-ml-1 size-3.5 text-[7px]" />}
            >
              {contact.name}
            </Badge>
          ) : null}
        </span>
      ) : null}
      {event.body ? <Body text={event.body} /> : null}
    </TimelineItem>
  );
}

export function ActivityTab({ events }: { events: ActivityEvent[] }) {
  const { data } = useAccount();
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [optimistic, addOptimistic] = useOptimistic(events, (state, note: Note) => [
    noteToEvent(note, true),
    ...state,
  ]);

  const counts = useMemo(() => {
    const out = {} as Record<ActivityFilter, number>;
    for (const f of FILTERS)
      out[f.value] = optimistic.filter((e) => matchesFilter(e, f.value)).length;
    return out;
  }, [optimistic]);

  const groups = useMemo(() => {
    const map = new Map<string, ActivityEvent[]>();
    for (const e of optimistic) {
      if (!matchesFilter(e, filter)) continue;
      const key = e.at.slice(0, 7);
      const list = map.get(key);
      if (list) list.push(e);
      else map.set(key, [e]);
    }
    return [...map.entries()];
  }, [optimistic, filter]);

  return (
    <div className="flex flex-col gap-6">
      <Card aria-labelledby="composer-heading">
        <CardHeader
          id="composer-heading"
          title="Log activity"
          description="Calls, meetings and emails update the contact's last-contacted date."
        />
        <div className="px-4 pt-3 pb-4 sm:px-5 sm:pb-5">
          <ActivityComposer data={data} compact onOptimistic={addOptimistic} />
        </div>
      </Card>

      <section aria-labelledby="timeline-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="timeline-heading" className="text-fg text-h2">
              Timeline
            </h2>
            <p className="text-caption text-fg-subtle">
              Notes, emails, escalations and completed tasks, newest first
            </p>
          </div>
        </div>
        <div className="scrollbar-none -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <SegmentedControl
            aria-label="Filter timeline"
            size="sm"
            value={filter}
            onValueChange={setFilter}
            options={FILTERS.map((f) => ({
              value: f.value,
              label: f.label,
              count: counts[f.value],
              disabled: f.value !== "all" && counts[f.value] === 0,
            }))}
          />
        </div>

        {groups.length === 0 ? (
          <EmptyState title="Nothing here yet" icon={<History />} size="sm">
            {filter === "all"
              ? "Log the first touchpoint above."
              : "No entries of this type. Try another filter."}
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-6" data-testid="activity-timeline">
            {groups.map(([month, list]) => (
              <section key={month} aria-label={formatMonthYear(`${month}-01`)}>
                <h3 className="eyebrow mb-3 flex items-center gap-2">
                  {formatMonthYear(`${month}-01`)}
                  <span className="tabular font-normal normal-case tracking-normal">
                    · {list.length}
                  </span>
                </h3>
                <ol className="relative flex flex-col rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5">
                  {list.map((e) => (
                    <EventItem key={e.id} event={e} />
                  ))}
                </ol>
              </section>
            ))}
          </div>
        )}
        {filter !== "all" && groups.length > 0 ? (
          <Button variant="link" className="self-start" onClick={() => setFilter("all")}>
            Show all activity
          </Button>
        ) : null}
      </section>
    </div>
  );
}
