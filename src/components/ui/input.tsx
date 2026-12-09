"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";
import { controlClass, useFieldControl } from "./field";

export type ControlSize = "sm" | "md";

const inputSize: Record<ControlSize, string> = {
  sm: "h-8 px-2.5 text-small pointer-coarse:h-10",
  md: "h-9 px-3 text-body pointer-coarse:h-10",
};

export interface InputProps extends Omit<ComponentProps<"input">, "size"> {
  size?: ControlSize;
  /** Icon inside the left edge (e.g. a search glass). Decorative. */
  leadingIcon?: ReactNode;
  /** Element inside the right edge (e.g. a Kbd hint or clear button). */
  trailing?: ReactNode;
}

/** Text input. Inside a `<Field>` it picks up id / aria-describedby / aria-invalid. */
export function Input({
  size = "md",
  leadingIcon,
  trailing,
  className,
  id,
  required,
  ...rest
}: InputProps) {
  const a11y = useFieldControl({
    id,
    required,
    "aria-describedby": rest["aria-describedby"],
    "aria-invalid": rest["aria-invalid"],
  });
  const input = (
    <input
      {...rest}
      {...a11y}
      className={cn(
        controlClass,
        inputSize[size],
        leadingIcon ? "pl-8.5" : null,
        trailing ? "pr-9" : null,
        !(leadingIcon || trailing) && className,
      )}
    />
  );
  if (!(leadingIcon || trailing)) return input;
  return (
    <div className={cn("relative flex items-center", className)}>
      {leadingIcon ? (
        <span
          className="pointer-events-none absolute left-2.5 flex text-fg-subtle [&_svg]:size-4"
          aria-hidden="true"
        >
          {leadingIcon}
        </span>
      ) : null}
      {input}
      {trailing ? <span className="absolute right-2 flex items-center">{trailing}</span> : null}
    </div>
  );
}

export interface TextareaProps extends ComponentProps<"textarea"> {
  /** Grow with content (CSS field-sizing where supported). */
  autoGrow?: boolean;
}

export function Textarea({ className, id, required, autoGrow = true, ...rest }: TextareaProps) {
  const a11y = useFieldControl({
    id,
    required,
    "aria-describedby": rest["aria-describedby"],
    "aria-invalid": rest["aria-invalid"],
  });
  return (
    <textarea
      rows={3}
      {...rest}
      {...a11y}
      className={cn(
        controlClass,
        "min-h-20 px-3 py-2 text-body leading-relaxed",
        autoGrow && "field-sizing-content max-h-80",
        className,
      )}
    />
  );
}

export interface NativeSelectProps extends Omit<ComponentProps<"select">, "size"> {
  size?: ControlSize;
}

/** Styled native `<select>` — the right default on mobile and for simple filters. */
export function NativeSelect({
  size = "md",
  className,
  id,
  required,
  children,
  ...rest
}: NativeSelectProps) {
  const a11y = useFieldControl({
    id,
    required,
    "aria-describedby": rest["aria-describedby"],
    "aria-invalid": rest["aria-invalid"],
  });
  return (
    <div className={cn("relative flex min-w-0", className)}>
      <select
        {...rest}
        {...a11y}
        className={cn(controlClass, inputSize[size], "appearance-none truncate pr-8")}
      >
        {children}
      </select>
      <svg
        viewBox="0 0 16 16"
        className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-fg-subtle"
        aria-hidden="true"
      >
        <path
          d="m4 6 4 4 4-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
