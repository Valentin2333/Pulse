"use client";

import { createContext, type ReactNode, useContext, useId } from "react";
import { cn } from "./cn";

type AriaInvalid = boolean | "true" | "false" | "grammar" | "spelling";

interface FieldContextValue {
  id: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

/**
 * Props a control inside a `<Field>` should spread: id, aria-describedby, aria-invalid, required.
 * Input / Textarea / NativeSelect / Select / Combobox call this automatically; explicit props win.
 */
export function useFieldControl(props: {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: AriaInvalid;
  required?: boolean;
}): {
  id: string | undefined;
  "aria-describedby": string | undefined;
  "aria-invalid": AriaInvalid | undefined;
  required: boolean | undefined;
} {
  const field = useContext(FieldContext);
  return {
    id: props.id ?? field?.id,
    "aria-describedby": props["aria-describedby"] ?? field?.describedBy,
    "aria-invalid": props["aria-invalid"] ?? (field?.invalid ? true : undefined),
    required: props.required ?? (field?.required || undefined),
  };
}

export interface FieldProps {
  label: ReactNode;
  children: ReactNode;
  /** Helper text under the control. */
  hint?: ReactNode;
  /** Error message (string or zod-style string[]). Sets aria-invalid on the control. */
  error?: string | string[] | null;
  /** Marks the control required and shows a subtle "Required" marker. */
  required?: boolean;
  /** Optional: fixed id for the control (otherwise generated). */
  id?: string;
  /** Visually hide the label (still read by screen readers). */
  hideLabel?: boolean;
  /** Right side of the label row, e.g. a character count or "Optional". */
  labelAside?: ReactNode;
  className?: string;
}

/** Label + control + hint + error, wired with htmlFor / aria-describedby / aria-invalid. */
export function Field({
  label,
  children,
  hint,
  error,
  required = false,
  id,
  hideLabel = false,
  labelAside,
  className,
}: FieldProps) {
  const generated = useId();
  const controlId = id ?? `f${generated}`;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const message = Array.isArray(error) ? error[0] : error;
  const invalid = Boolean(message);
  const describedBy = [hint ? hintId : null, invalid ? errorId : null].filter(Boolean).join(" ");
  return (
    <FieldContext.Provider
      value={{ id: controlId, describedBy: describedBy || undefined, invalid, required }}
    >
      <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
        <div className={cn("flex items-baseline justify-between gap-2", hideLabel && "sr-only")}>
          <label htmlFor={controlId} className="font-medium text-fg text-small">
            {label}
            {required ? (
              <span className="ml-0.5 text-fg-subtle" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
          {labelAside ? <span className="text-caption text-fg-subtle">{labelAside}</span> : null}
        </div>
        {children}
        {hint && !invalid ? (
          <p id={hintId} className="text-caption text-fg-subtle">
            {hint}
          </p>
        ) : null}
        {hint && invalid ? (
          <p id={hintId} className="sr-only">
            {hint}
          </p>
        ) : null}
        {invalid ? (
          <p id={errorId} className="flex items-start gap-1 text-caption text-critical-fg">
            <svg viewBox="0 0 16 16" className="mt-px size-3.5 shrink-0" aria-hidden="true">
              <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.15" />
              <path
                d="M8 4.5v4M8 11h.01"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            {message}
          </p>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
}

/** Shared look for text-like controls. */
export const controlClass =
  "w-full min-w-0 rounded-md border border-line-strong bg-surface text-fg shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-fg-subtle hover:border-gray-8 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-accent/20 disabled:cursor-not-allowed disabled:bg-sunken disabled:text-fg-disabled aria-invalid:border-critical aria-invalid:focus-visible:ring-critical/20 dark:bg-sunken dark:disabled:bg-gray-3";

/**
 * Label + error for a group of controls (SegmentedControl, RadioGroup, checkbox list):
 * renders a <fieldset> with the label as its <legend>.
 */
export function FieldGroup({
  label,
  children,
  hint,
  error,
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  hint?: ReactNode;
  error?: string | string[] | null;
  className?: string;
}) {
  const id = useId();
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <fieldset
      aria-describedby={message ? `${id}-error` : hint ? `${id}-hint` : undefined}
      className={cn("m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0", className)}
    >
      <legend className="mb-1.5 p-0 font-medium text-fg text-small">{label}</legend>
      {children}
      {hint && !message ? (
        <p id={`${id}-hint`} className="text-caption text-fg-subtle">
          {hint}
        </p>
      ) : null}
      {message ? (
        <p id={`${id}-error`} className="text-caption text-critical-fg">
          {message}
        </p>
      ) : null}
    </fieldset>
  );
}
