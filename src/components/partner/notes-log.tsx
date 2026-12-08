import { Mail, MessageSquareText, Phone, Presentation, TriangleAlert } from "lucide-react";
import { noteTypeLabel } from "@/components/ui/labels";
import { formatDate } from "@/lib/format";
import type { Note, NoteType } from "@/lib/types";

const icon: Record<NoteType, typeof Phone> = {
  call: Phone,
  QBR: Presentation,
  email: Mail,
  escalation: TriangleAlert,
};

const VISIBLE = 5;

function NoteItem({ note }: { note: Note }) {
  const Icon = icon[note.type];
  return (
    <li className="flex gap-3 py-3" data-testid="note-item">
      <span
        className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border ${
          note.type === "escalation"
            ? "border-crit-line bg-crit-soft text-crit-fg"
            : "border-line bg-surface-2 text-fg-muted"
        }`}
        aria-hidden="true"
      >
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-xs">
          <span className="font-medium text-fg">{noteTypeLabel[note.type]}</span>
          <time dateTime={note.createdAt} className="tabular text-fg-subtle">
            {formatDate(note.createdAt)}
          </time>
          {note.authorId !== null ? <span className="text-fg-subtle">· demo AM</span> : null}
        </p>
        <p className="mt-1 whitespace-pre-line break-words text-fg-muted text-sm leading-relaxed">
          {note.body}
        </p>
      </div>
    </li>
  );
}

export function NotesLog({ notes }: { notes: Note[] }) {
  if (notes.length === 0) {
    return (
      <p className="flex items-center gap-2 py-4 text-fg-subtle text-sm">
        <MessageSquareText className="size-4" aria-hidden="true" />
        No notes yet. Log the first touchpoint above.
      </p>
    );
  }
  const recent = notes.slice(0, VISIBLE);
  const older = notes.slice(VISIBLE);
  return (
    <div data-testid="notes-log">
      <ul className="divide-y divide-line">
        {recent.map((n) => (
          <NoteItem key={n.id} note={n} />
        ))}
      </ul>
      {older.length > 0 ? (
        <details className="group border-line border-t">
          <summary className="flex cursor-pointer list-none items-center gap-1 py-3 font-medium text-accent-fg text-sm hover:underline [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Show {older.length} earlier notes</span>
            <span className="hidden group-open:inline">Hide earlier notes</span>
          </summary>
          <ul className="divide-y divide-line border-line border-t">
            {older.map((n) => (
              <NoteItem key={n.id} note={n} />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
