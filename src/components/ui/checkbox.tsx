"use client";

import { Check, Minus } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { type ReactNode, useId } from "react";
import { cn } from "./cn";

export interface CheckboxProps {
  checked?: boolean | "indeterminate";
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Visible label. Omit only when `aria-label` is given. */
  label?: ReactNode;
  description?: ReactNode;
  name?: string;
  value?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  "aria-label"?: string;
  className?: string;
}

/** Checkbox with optional label + description. Whole row is the hit target. */
export function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  label,
  description,
  id,
  className,
  ...rest
}: CheckboxProps) {
  const generated = useId();
  const controlId = id ?? `cb${generated}`;
  const box = (
    <CheckboxPrimitive.Root
      id={controlId}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(v) => onCheckedChange?.(v === true)}
      aria-describedby={description ? `${controlId}-desc` : undefined}
      className="focus-ring peer mt-px flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-line-strong bg-surface shadow-xs transition-colors duration-150 hover:border-gray-8 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-accent data-[state=indeterminate]:border-accent data-[state=checked]:bg-accent data-[state=indeterminate]:bg-accent dark:bg-sunken"
      {...rest}
    >
      <CheckboxPrimitive.Indicator className="text-fg-on-accent data-[state=checked]:animate-pop-in">
        {checked === "indeterminate" ? (
          <Minus className="size-3" strokeWidth={3} aria-hidden="true" />
        ) : (
          <Check className="size-3" strokeWidth={3} aria-hidden="true" />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
  if (!label) return box;
  return (
    <div className={cn("flex items-start gap-2.5 pointer-coarse:py-1", className)}>
      {box}
      <div className="flex min-w-0 flex-col">
        <label htmlFor={controlId} className="text-body text-fg leading-5 peer-disabled:opacity-50">
          {label}
        </label>
        {description ? (
          <p id={`${controlId}-desc`} className="text-caption text-fg-subtle">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
