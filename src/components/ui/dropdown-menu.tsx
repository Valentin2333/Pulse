"use client";

import { Check, ChevronRight } from "lucide-react";
import { DropdownMenu as Menu } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";
import { menuItemClass, menuSurfaceClass } from "./select";

export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;
export const DropdownMenuGroup = Menu.Group;
export const DropdownMenuSub = Menu.Sub;
export const DropdownMenuRadioGroup = Menu.RadioGroup;

export function DropdownMenuContent({
  className,
  sideOffset = 6,
  ...rest
}: ComponentProps<typeof Menu.Content>) {
  return (
    <Menu.Portal>
      <Menu.Content
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cn(
          menuSurfaceClass,
          "min-w-48 origin-(--radix-dropdown-menu-content-transform-origin) p-1",
          className,
        )}
        {...rest}
      />
    </Menu.Portal>
  );
}

export interface DropdownMenuItemProps extends ComponentProps<typeof Menu.Item> {
  icon?: ReactNode;
  /** Keyboard hint on the right, e.g. <Kbd>⌘K</Kbd> or "⌘K". */
  shortcut?: ReactNode;
  /** Destructive action (red). */
  danger?: boolean;
}

export function DropdownMenuItem({
  icon,
  shortcut,
  danger,
  className,
  children,
  ...rest
}: DropdownMenuItemProps) {
  return (
    <Menu.Item
      className={cn(
        menuItemClass,
        danger && "text-critical-fg data-highlighted:bg-critical-soft",
        className,
      )}
      {...rest}
    >
      {icon ? (
        <span className={cn("flex", danger ? "text-critical-fg" : "text-fg-subtle")}>{icon}</span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut ? <span className="ml-4 text-caption text-fg-subtle">{shortcut}</span> : null}
    </Menu.Item>
  );
}

export function DropdownMenuCheckboxItem({
  className,
  children,
  ...rest
}: ComponentProps<typeof Menu.CheckboxItem>) {
  return (
    <Menu.CheckboxItem className={cn(menuItemClass, "pl-8", className)} {...rest}>
      <Menu.ItemIndicator className="absolute left-2 flex text-accent-fg">
        <Check aria-hidden="true" />
      </Menu.ItemIndicator>
      {children}
    </Menu.CheckboxItem>
  );
}

export function DropdownMenuRadioItem({
  className,
  children,
  ...rest
}: ComponentProps<typeof Menu.RadioItem>) {
  return (
    <Menu.RadioItem className={cn(menuItemClass, "pr-8", className)} {...rest}>
      {children}
      <Menu.ItemIndicator className="absolute right-2 flex text-accent-fg">
        <Check aria-hidden="true" />
      </Menu.ItemIndicator>
    </Menu.RadioItem>
  );
}

export function DropdownMenuLabel({ className, ...rest }: ComponentProps<typeof Menu.Label>) {
  return <Menu.Label className={cn("eyebrow px-2 pt-2 pb-1", className)} {...rest} />;
}

export function DropdownMenuSeparator({
  className,
  ...rest
}: ComponentProps<typeof Menu.Separator>) {
  return <Menu.Separator className={cn("-mx-1 my-1 h-px bg-line", className)} {...rest} />;
}

export function DropdownMenuSubTrigger({
  className,
  children,
  icon,
  ...rest
}: ComponentProps<typeof Menu.SubTrigger> & { icon?: ReactNode }) {
  return (
    <Menu.SubTrigger
      className={cn(menuItemClass, "data-[state=open]:bg-hover", className)}
      {...rest}
    >
      {icon ? <span className="flex text-fg-subtle">{icon}</span> : null}
      <span className="flex-1">{children}</span>
      <ChevronRight className="text-fg-subtle" aria-hidden="true" />
    </Menu.SubTrigger>
  );
}

export function DropdownMenuSubContent({
  className,
  ...rest
}: ComponentProps<typeof Menu.SubContent>) {
  return (
    <Menu.Portal>
      <Menu.SubContent
        sideOffset={4}
        className={cn(menuSurfaceClass, "min-w-44 p-1", className)}
        {...rest}
      />
    </Menu.Portal>
  );
}
