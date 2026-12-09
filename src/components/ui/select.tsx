"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "./cn";
import { controlClass, useFieldControl } from "./field";
import type { ControlSize } from "./input";

export interface SelectOption<V extends string = string> {
  value: V;
  label: ReactNode;
  /** Text used for typeahead when `label` is not a string. */
  textValue?: string;
  /** Leading visual (dot, avatar, icon). */
  icon?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface SelectProps<V extends string = string> {
  options: SelectOption<V>[];
  value?: V;
  defaultValue?: V;
  onValueChange?: (value: V) => void;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  size?: ControlSize;
  id?: string;
  required?: boolean;
  "aria-label"?: string;
  className?: string;
}

const triggerSize: Record<ControlSize, string> = {
  sm: "h-8 px-2.5 text-small pointer-coarse:h-10",
  md: "h-9 px-3 text-body pointer-coarse:h-10",
};

/**
 * Radix select with a rich option list (icons, descriptions). For plain filters, prefer
 * `NativeSelect`. Works inside `<Field>`.
 */
export function Select<V extends string = string>({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Select…",
  name,
  disabled,
  size = "md",
  id,
  required,
  className,
  ...rest
}: SelectProps<V>) {
  const a11y = useFieldControl({ id, required });
  return (
    <SelectPrimitive.Root
      value={value}
      defaultValue={defaultValue}
      onValueChange={(v) => onValueChange?.(v as V)}
      name={name}
      disabled={disabled}
      required={a11y.required}
    >
      <SelectPrimitive.Trigger
        id={a11y.id}
        aria-describedby={a11y["aria-describedby"]}
        aria-invalid={a11y["aria-invalid"]}
        aria-label={rest["aria-label"]}
        className={cn(
          controlClass,
          triggerSize[size],
          "inline-flex items-center justify-between gap-2 text-left data-placeholder:text-fg-subtle",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon className="shrink-0 text-fg-subtle">
          <ChevronDown className="size-4" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className={cn(
            menuSurfaceClass,
            "max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin)",
          )}
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                textValue={
                  option.textValue ??
                  (typeof option.label === "string" ? option.label : option.value)
                }
                className={cn(menuItemClass, "pr-8")}
              >
                {option.icon ? <span className="flex shrink-0">{option.icon}</span> : null}
                <span className="flex min-w-0 flex-col">
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  {option.description ? (
                    <span className="text-caption text-fg-subtle">{option.description}</span>
                  ) : null}
                </span>
                <SelectPrimitive.ItemIndicator className="absolute right-2 flex text-accent-fg">
                  <Check className="size-4" aria-hidden="true" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

/** Floating surface shared by menus, selects, popovers and comboboxes. */
export const menuSurfaceClass =
  "z-50 overflow-hidden rounded-lg border border-line bg-overlay text-fg shadow-lg data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out";

/** Row inside a menu / listbox. Highlight follows keyboard focus (data-highlighted) and cmdk (data-selected). */
export const menuItemClass =
  "relative flex min-h-8 cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-body text-fg outline-none pointer-coarse:min-h-10 data-highlighted:bg-hover data-[selected=true]:bg-hover [&[data-disabled]:not([data-disabled=false])]:pointer-events-none [&[data-disabled]:not([data-disabled=false])]:text-fg-disabled [&_svg]:size-4 [&_svg]:shrink-0";
