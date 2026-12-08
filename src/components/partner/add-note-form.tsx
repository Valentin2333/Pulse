"use client";

import { CheckCircle2, Info, Loader2, LogIn } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  addNoteAction,
  type NoteFormState,
  type SignInState,
  signInAsDemoAction,
} from "@/app/partners/[id]/actions";
import { noteTypeLabel } from "@/components/ui/labels";
import { noteTypes } from "@/lib/schemas";

const MAX = 2000;
const initial: NoteFormState = { status: "idle" };

function SignInGate({ partnerId }: { partnerId: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAsDemoAction, {});
  return (
    <form
      action={action}
      className="flex flex-col items-start gap-2 rounded-lg border border-line border-dashed bg-surface-2/50 p-4"
    >
      <input type="hidden" name="partnerId" value={partnerId} />
      <p className="text-fg-muted text-sm">
        Adding notes needs a session. Continue as the demo account manager.
      </p>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-fg px-3.5 font-medium text-bg text-sm transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogIn className="size-4" aria-hidden="true" />
        )}
        Continue as demo AM
      </button>
      {state.error ? (
        <p role="alert" className="text-crit-fg text-sm">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

export function AddNoteForm({
  partnerId,
  needsSignIn,
  inMemory,
}: {
  partnerId: string;
  needsSignIn: boolean;
  inMemory: boolean;
}) {
  const [state, action, pending] = useActionState(addNoteAction, initial);
  const [length, setLength] = useState(state.values?.body?.length ?? 0);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state.status === "success") setLength(0);
    if (state.status === "error" && state.fieldErrors?.body) bodyRef.current?.focus();
  }, [state]);

  if (needsSignIn) return <SignInGate partnerId={partnerId} />;

  const typeError = state.fieldErrors?.type?.[0];
  const bodyError = state.fieldErrors?.body?.[0];
  const selectedType = state.values?.type ?? "call";

  return (
    <form
      action={action}
      data-testid="add-note-form"
      aria-labelledby="add-note-heading"
      className="flex flex-col gap-3"
      noValidate
    >
      <h3 id="add-note-heading" className="sr-only">
        Add note
      </h3>
      <input type="hidden" name="partnerId" value={partnerId} />

      <fieldset aria-describedby={typeError ? "note-type-error" : undefined}>
        <legend className="mb-1.5 font-medium text-fg-subtle text-xs">Type</legend>
        <div className="flex flex-wrap gap-1.5">
          {noteTypes.map((t) => (
            <label key={`${t}-${state.submittedAt ?? 0}`} className="cursor-pointer">
              <input
                type="radio"
                name="type"
                value={t}
                defaultChecked={t === selectedType}
                className="peer sr-only"
              />
              <span className="inline-flex h-8 items-center rounded-md border border-line bg-surface px-3 font-medium text-fg-muted text-xs transition-colors hover:border-line-strong hover:text-fg peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent-fg peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-focus-visible:outline-offset-2">
                {noteTypeLabel[t]}
              </span>
            </label>
          ))}
        </div>
        {typeError ? (
          <p id="note-type-error" className="mt-1 text-crit-fg text-xs">
            {typeError}
          </p>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="note-body" className="font-medium text-fg-subtle text-xs">
            Note
          </label>
          <span
            className={`tabular text-xs ${length > MAX ? "text-crit-fg" : "text-fg-subtle"}`}
            aria-hidden="true"
          >
            {length}/{MAX}
          </span>
        </div>
        <textarea
          ref={bodyRef}
          id="note-body"
          name="body"
          rows={3}
          maxLength={MAX}
          defaultValue={state.values?.body ?? ""}
          key={state.submittedAt ?? "draft"}
          onChange={(e) => setLength(e.target.value.length)}
          placeholder="What happened? e.g. QBR recap, next steps, owners…"
          aria-invalid={bodyError ? true : undefined}
          aria-describedby={bodyError ? "note-body-error" : undefined}
          className={`min-h-24 w-full resize-y rounded-lg border bg-surface px-3 py-2 text-fg text-sm shadow-card transition-colors placeholder:text-fg-subtle hover:border-line-strong focus-visible:border-ring ${
            bodyError ? "border-crit" : "border-line"
          }`}
        />
        {bodyError ? (
          <p id="note-body-error" className="text-crit-fg text-xs">
            {bodyError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div aria-live="polite" className="min-h-5 text-sm">
          {state.status === "success" ? (
            <p className="flex items-center gap-1.5 text-good-fg" data-testid="add-note-success">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              {state.message}
            </p>
          ) : state.status === "error" && state.message && !bodyError && !typeError ? (
            <p role="alert" className="text-crit-fg">
              {state.message}
            </p>
          ) : inMemory ? (
            <p className="flex items-center gap-1.5 text-fg-subtle text-xs">
              <Info className="size-3.5 shrink-0" aria-hidden="true" />
              Demo mode: notes are kept in memory until the server restarts.
            </p>
          ) : null}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-fg px-4 font-medium text-bg text-sm shadow-card transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Saving…" : "Add note"}
        </button>
      </div>
    </form>
  );
}
