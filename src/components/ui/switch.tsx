"use client";

import { Switch as SwitchPrimitive } from "radix-ui";
import { type ReactNode, useId } from "react";
import { cn } from "./cn";

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  name?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  size?: "sm" | "md";
  className?: string;
}

/** On/off toggle for settings that apply immediately. Label sits left, switch right. */
export function Switch({ label, description, id, className, size = "md", ...rest }: SwitchProps) {
  const generated = useId();
  const controlId = id ?? `sw${generated}`;
  const control = (
    <SwitchPrimitive.Root
      id={controlId}
      aria-describedby={description ? `${controlId}-desc` : undefined}
      className={cn(
        "focus-ring group relative inline-flex shrink-0 items-center rounded-full bg-gray-6 p-0.5 transition-colors duration-200 ease-standard hover:bg-gray-7 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-accent",
        size === "md" ? "h-5 w-9" : "h-4 w-7",
      )}
      {...rest}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "block rounded-full bg-white shadow-sm transition-transform duration-200 ease-standard",
          size === "md"
            ? "size-4 data-[state=checked]:translate-x-4"
            : "size-3 data-[state=checked]:translate-x-3",
        )}
      />
    </SwitchPrimitive.Root>
  );
  if (!label) return control;
  return (
    <div className={cn("flex items-start justify-between gap-4 pointer-coarse:py-1", className)}>
      <div className="flex min-w-0 flex-col">
        <label htmlFor={controlId} className="text-body text-fg leading-5">
          {label}
        </label>
        {description ? (
          <p id={`${controlId}-desc`} className="text-caption text-fg-subtle">
            {description}
          </p>
        ) : null}
      </div>
      {control}
    </div>
  );
}
