"use client";

import { Command } from "cmdk";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { type ReactNode, useState } from "react";
import { cn } from "./cn";
import { controlClass, useFieldControl } from "./field";
import type { ControlSize } from "./input";
import { menuItemClass, menuSurfaceClass } from "./select";

export interface ComboboxOption {
  value: string;
  label: string;
  /** Extra words to match on (owner name, region …). */
  keywords?: string[];
  /** Leading visual inside the list and the trigger. */
  icon?: ReactNode;
  /** Right-aligned meta in the list (e.g. a HealthBadge). */
  meta?: ReactNode;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  /** Selected value; null = nothing selected. */
  value: string | null;
  onValueChange: (value: string | null) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  /** Show a "None" row that clears the selection. */
  allowClear?: boolean;
  clearLabel?: string;
  size?: ControlSize;
  disabled?: boolean;
  id?: string;
  name?: string;
  "aria-label"?: string;
  className?: string;
}

const triggerSize: Record<ControlSize, string> = {
  sm: "h-8 px-2.5 text-small pointer-coarse:h-10",
  md: "h-9 px-3 text-body pointer-coarse:h-10",
};

/** Searchable single select (cmdk in a popover). Works inside `<Field>`; posts `name` via hidden input. */
export function Combobox({
  options,
  value,
  onValueChange,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  emptyText = "No matches",
  allowClear = false,
  clearLabel = "None",
  size = "md",
  disabled,
  id,
  name,
  className,
  ...rest
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const a11y = useFieldControl({ id });
  const selected = options.find((o) => o.value === value);
  const pick = (next: string | null) => {
    onValueChange(next);
    setOpen(false);
  };
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger
        type="button"
        id={a11y.id}
        disabled={disabled}
        role="combobox"
        aria-expanded={open}
        aria-describedby={a11y["aria-describedby"]}
        aria-invalid={a11y["aria-invalid"]}
        aria-label={rest["aria-label"]}
        className={cn(
          controlClass,
          triggerSize[size],
          "inline-flex items-center justify-between gap-2 text-left",
          className,
        )}
      >
        <span className={cn("flex min-w-0 items-center gap-2", !selected && "text-fg-subtle")}>
          {selected?.icon ? <span className="flex shrink-0">{selected.icon}</span> : null}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
      </PopoverPrimitive.Trigger>
      {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          sideOffset={4}
          align="start"
          collisionPadding={8}
          className={cn(
            menuSurfaceClass,
            "w-(--radix-popover-trigger-width) min-w-64 max-w-[calc(100vw-1rem)] origin-(--radix-popover-content-transform-origin)",
          )}
        >
          <Command loop>
            <div className="flex items-center gap-2 border-line border-b px-3">
              <Search className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
              <Command.Input
                placeholder={searchPlaceholder}
                className="h-10 w-full bg-transparent text-body text-fg outline-none placeholder:text-fg-subtle"
              />
            </div>
            <Command.List className="max-h-72 overflow-y-auto overscroll-contain p-1">
              <Command.Empty className="px-3 py-6 text-center text-fg-subtle text-small">
                {emptyText}
              </Command.Empty>
              {allowClear ? (
                <Command.Item
                  value="__none__"
                  keywords={[clearLabel]}
                  onSelect={() => pick(null)}
                  className={cn(menuItemClass, "text-fg-muted")}
                >
                  <span className="flex-1">{clearLabel}</span>
                  {value === null ? <Check className="text-accent-fg" aria-hidden="true" /> : null}
                </Command.Item>
              ) : null}
              {options.map((option) => (
                <Command.Item
                  key={option.value}
                  value={option.value}
                  keywords={[option.label, ...(option.keywords ?? [])]}
                  onSelect={() => pick(option.value)}
                  className={menuItemClass}
                >
                  {option.icon ? <span className="flex shrink-0">{option.icon}</span> : null}
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {option.meta ? <span className="flex shrink-0">{option.meta}</span> : null}
                  <Check
                    className={cn(
                      "text-accent-fg",
                      option.value === value ? "opacity-100" : "opacity-0",
                    )}
                    aria-hidden="true"
                  />
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
