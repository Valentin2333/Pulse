import type { Escalation, Note, NoteType, Severity, Task } from "@/lib/types";

/** Anything that shows up on an account's activity timeline. */
export type ActivityKind = NoteType | "escalation_opened" | "escalation_resolved" | "task_done";

/** Filter buckets for the timeline (escalation notes and escalation events share one bucket). */
export type ActivityFilter =
  | "all"
  | "call"
  | "meeting"
  | "QBR"
  | "email"
  | "internal"
  | "escalation"
  | "task";

export interface ActivityEvent {
  /** Stable key, e.g. `note:<id>`, `esc-open:<id>`. */
  id: string;
  kind: ActivityKind;
  /** ISO timestamp the event happened. */
  at: string;
  title: string;
  body: string | null;
  authorId: string | null;
  contactId: string | null;
  severity: Severity | null;
  /** Extra line, e.g. the escalation team. */
  meta: string | null;
  /** True while a just-logged note is still being saved. */
  pending?: boolean;
}

export const NOTE_TITLE: Record<NoteType, string> = {
  call: "Call",
  meeting: "Meeting",
  QBR: "QBR",
  email: "Email sent",
  escalation: "Escalation note",
  internal: "Internal note",
};

export function noteToEvent(note: Note, pending = false): ActivityEvent {
  return {
    id: `note:${note.id}`,
    kind: note.type,
    at: note.createdAt,
    title: note.subject ?? NOTE_TITLE[note.type],
    body: note.body,
    authorId: note.authorId,
    contactId: note.contactId,
    severity: null,
    meta: note.subject === null ? null : NOTE_TITLE[note.type],
    pending,
  };
}

/** Unified, newest-first timeline: notes, escalations opened/resolved and completed tasks. */
export function buildActivity(notes: Note[], escalations: Escalation[], tasks: Task[]) {
  const events: ActivityEvent[] = notes.map((n) => noteToEvent(n));
  for (const e of escalations) {
    events.push({
      id: `esc-open:${e.id}`,
      kind: "escalation_opened",
      at: e.openedAt,
      title: `Escalation opened: ${e.summary}`,
      body: null,
      authorId: null,
      contactId: null,
      severity: e.severity,
      meta: `${e.team} team`,
    });
    if (e.resolvedAt !== null) {
      events.push({
        id: `esc-resolved:${e.id}`,
        kind: "escalation_resolved",
        at: e.resolvedAt,
        title: `Escalation resolved: ${e.summary}`,
        body: null,
        authorId: null,
        contactId: null,
        severity: e.severity,
        meta: `${e.team} team`,
      });
    }
  }
  for (const t of tasks) {
    if (t.status !== "done" || t.completedAt === null) continue;
    events.push({
      id: `task:${t.id}`,
      kind: "task_done",
      at: t.completedAt,
      title: `Completed: ${t.title}`,
      body: t.description,
      authorId: t.ownerId,
      contactId: null,
      severity: null,
      meta: null,
    });
  }
  return events.sort((a, b) => b.at.localeCompare(a.at));
}

export function matchesFilter(event: ActivityEvent, filter: ActivityFilter): boolean {
  if (filter === "all") return true;
  if (filter === "escalation") {
    return (
      event.kind === "escalation" ||
      event.kind === "escalation_opened" ||
      event.kind === "escalation_resolved"
    );
  }
  if (filter === "task") return event.kind === "task_done";
  return event.kind === filter;
}
