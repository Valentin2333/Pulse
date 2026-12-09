import { Fragment } from "react";
import { cn } from "@/components/ui/cn";
import { MERGE_FIELDS } from "@/lib/domain/templates";
import type { MergeContext, MergeField } from "@/lib/domain/types";

const PLACEHOLDER = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

type Token = { kind: "text"; value: string } | { kind: "field"; name: string };

const LABEL = new Map<string, string>(MERGE_FIELDS.map((f) => [f.field, f.label]));

function isMergeField(name: string): name is MergeField {
  return LABEL.has(name);
}

/** Splits template text into literal runs and {{field}} placeholders. */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const match of text.matchAll(PLACEHOLDER)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ kind: "text", value: text.slice(last, index) });
    tokens.push({ kind: "field", name: match[1] ?? "" });
    last = index + match[0].length;
  }
  if (last < text.length) tokens.push({ kind: "text", value: text.slice(last) });
  return tokens;
}

/** Inline chip for a merge field name. */
export function FieldChip({ name, className }: { name: string; className?: string }) {
  return (
    <span
      title={LABEL.get(name) ?? "Unknown field"}
      className={cn(
        "mx-px inline-flex items-center whitespace-nowrap rounded-[5px] border border-accent-line bg-accent-soft px-1 py-px font-medium font-mono text-[0.8em] text-accent-fg leading-[1.35]",
        className,
      )}
    >
      <span aria-hidden="true" className="opacity-60">
        {"{{"}
      </span>
      {name}
      <span aria-hidden="true" className="opacity-60">
        {"}}"}
      </span>
    </span>
  );
}

/** Template source with merge fields rendered as highlighted chips. */
export function MergeSource({ text }: { text: string }) {
  return (
    <>
      {tokenize(text).map((t, i) =>
        t.kind === "text" ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positional and static.
          <Fragment key={i}>{t.value}</Fragment>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: the same field can appear twice.
          <FieldChip key={i} name={t.name} />
        ),
      )}
    </>
  );
}

/**
 * Rendered text with merged values subtly highlighted (hover shows which field each came from)
 * and missing values flagged, matching `renderTemplate`'s "[field]" output.
 */
export function MergePreview({ text, context }: { text: string; context: MergeContext }) {
  return (
    <>
      {tokenize(text).map((t, i) => {
        if (t.kind === "text") {
          // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positional and static.
          return <Fragment key={i}>{t.value}</Fragment>;
        }
        const value = isMergeField(t.name) ? context[t.name] : undefined;
        if (value !== undefined && value !== "") {
          return (
            <mark
              // biome-ignore lint/suspicious/noArrayIndexKey: the same field can appear twice.
              key={i}
              title={`${LABEL.get(t.name) ?? t.name} ({{${t.name}}})`}
              className="rounded-[3px] bg-accent-soft px-0.5 text-fg [box-decoration-break:clone]"
            >
              {value}
            </mark>
          );
        }
        return (
          <mark
            // biome-ignore lint/suspicious/noArrayIndexKey: the same field can appear twice.
            key={i}
            title={`No value for ${LABEL.get(t.name) ?? t.name}`}
            className="rounded-[3px] border border-warning-line border-dashed bg-warning-soft px-0.5 font-mono text-[0.85em] text-warning-fg"
          >
            [{t.name}]<span className="sr-only"> (missing value)</span>
          </mark>
        );
      })}
    </>
  );
}
