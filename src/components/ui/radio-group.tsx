"use client";

import { RadioGroup as RadioPrimitive } from "radix-ui";
import { type ReactNode, useId } from "react";
import { cn } from "./cn";
import { segmentClass, segmentTrackClass } from "./segmented-links";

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
      className={cn(segmentTrackClass(fullWidth), className)}
      {...rest}
    >
      {options.map((option) => (
        <RadioPrimitive.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={segmentClass(size, fullWidth)}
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
