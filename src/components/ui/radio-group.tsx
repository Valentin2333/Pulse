"use client";

import { RadioGroup as RadioPrimitive } from "radix-ui";
import { type ReactNode, useId } from "react";
import { cn } from "./cn";

export interface RadioOption<V extends string = string> {
  value: V;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps<V extends string = string> {
  options: RadioOption<V>[];
  value?: V;
  defaultValue?: V;
  onValueChange?: (value: V) => void;
  name?: string;
  /** Accessible name for the group (use when no visible legend). */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  orientation?: "vertical" | "horizontal";
  disabled?: boolean;
  className?: string;
}

/** Classic radio list (arrow keys move, roving tabindex). */
export function RadioGroup<V extends string = string>({
  options,
  onValueChange,
  orientation = "vertical",
  className,
  ...rest
}: RadioGroupProps<V>) {
  const base = useId();
  return (
    <RadioPrimitive.Root
      orientation={orientation}
      onValueChange={(v) => onValueChange?.(v as V)}
      className={cn(
        "flex gap-2.5",
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap gap-x-5",
        className,
      )}
      {...rest}
    >
      {options.map((option) => {
        const id = `${base}-${option.value}`;
        return (
          <div key={option.value} className="flex items-start gap-2.5 pointer-coarse:py-1">
            <RadioPrimitive.Item
              id={id}
              value={option.value}
              disabled={option.disabled}
              className="focus-ring mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface shadow-xs transition-colors hover:border-gray-8 disabled:opacity-50 data-[state=checked]:border-accent data-[state=checked]:bg-accent dark:bg-sunken"
            >
              <RadioPrimitive.Indicator className="size-1.5 rounded-full bg-white data-[state=checked]:animate-pop-in" />
            </RadioPrimitive.Item>
            <div className="flex min-w-0 flex-col">
              <label htmlFor={id} className="text-body text-fg leading-5">
                {option.label}
              </label>
              {option.description ? (
                <span className="text-caption text-fg-subtle">{option.description}</span>
              ) : null}
            </div>
          </div>
        );
      })}
    </RadioPrimitive.Root>
  );
}

export interface SegmentedOption<V extends string = string> {
  value: V;
  label: ReactNode;
  icon?: ReactNode;
  /** Optional count shown after the label. */
  count?: number;
  disabled?: boolean;
}

export interface SegmentedControlProps<V extends string = string> {
  options: SegmentedOption<V>[];
  value: V;
  onValueChange: (value: V) => void;
  /** Required accessible name, e.g. "Task scope". */
  "aria-label": string;
  size?: "sm" | "md";
  /** Stretch segments to fill the width (mobile). */
  fullWidth?: boolean;
  className?: string;
}

/**
 * Single-choice segmented control (radio semantics). Use for 2–5 mutually exclusive views,
 * e.g. Mine / Team, or Light / Dark / System.
 */
export function SegmentedControl<V extends string = string>({
  options,
  value,
  onValueChange,
  size = "md",
  fullWidth = false,
  className,
  ...rest
}: SegmentedControlProps<V>) {
  return (
    <RadioPrimitive.Root
      value={value}
      onValueChange={(v) => onValueChange(v as V)}
      orientation="horizontal"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg border border-line bg-sunken p-0.5",
        fullWidth && "flex w-full",
        className,
      )}
      {...rest}
    >
      {options.map((option) => (
        <RadioPrimitive.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={cn(
            "focus-ring inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium text-fg-muted transition-[color,background-color,box-shadow] duration-150 hover:text-fg disabled:opacity-50 data-[state=checked]:bg-surface data-[state=checked]:text-fg data-[state=checked]:shadow-sm dark:data-[state=checked]:bg-gray-5 [&_svg]:size-3.5",
            size === "sm"
              ? "h-6 px-2 text-caption pointer-coarse:h-8"
              : "h-7 px-2.5 text-small pointer-coarse:h-9",
            fullWidth && "flex-1",
          )}
        >
          {option.icon}
          {option.label}
          {option.count !== undefined ? (
            <span className="tabular text-fg-subtle">{option.count}</span>
          ) : null}
        </RadioPrimitive.Item>
      ))}
    </RadioPrimitive.Root>
  );
}
