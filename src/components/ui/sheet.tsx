"use client";

import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./cn";
import { DialogOverlay, PanelHeader, type PanelHeaderProps } from "./dialog";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export { DialogBody as SheetBody, DialogFooter as SheetFooter } from "./dialog";

/** right/left: side panel. bottom: bottom sheet. auto: right panel on ≥ md, bottom sheet below. */
export type SheetSide = "right" | "left" | "bottom" | "auto";

const sideClass: Record<SheetSide, string> = {
  right:
    "inset-y-0 right-0 h-dvh w-full max-w-md border-l data-[state=closed]:animate-sheet-out-right data-[state=open]:animate-sheet-in-right",
  left: "inset-y-0 left-0 h-dvh w-[min(20rem,88vw)] border-r data-[state=closed]:animate-sheet-out-left data-[state=open]:animate-sheet-in-left",
  bottom:
    "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl border-t pb-safe data-[state=closed]:animate-sheet-out-bottom data-[state=open]:animate-sheet-in-bottom",
  auto: "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl border-t pb-safe data-[state=closed]:animate-sheet-out-bottom data-[state=open]:animate-sheet-in-bottom md:inset-x-auto md:inset-y-0 md:right-0 md:bottom-auto md:h-dvh md:max-h-none md:w-full md:max-w-md md:rounded-none md:border-t-0 md:border-l md:pb-0 md:data-[state=closed]:animate-sheet-out-right md:data-[state=open]:animate-sheet-in-right",
};

export interface SheetContentProps
  extends Omit<ComponentProps<typeof DialogPrimitive.Content>, "title">,
    Omit<PanelHeaderProps, "className"> {
  side?: SheetSide;
}

/** Slide-over panel. Use `SheetBody` / `SheetFooter` inside, like a Dialog. */
export function SheetContent({
  side = "auto",
  title,
  description,
  hideTitle,
  hideClose,
  className,
  children,
  ...rest
}: SheetContentProps) {
  const showHandle = side === "bottom" || side === "auto";
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col border-line bg-overlay text-fg shadow-lg outline-none",
          sideClass[side],
          className,
        )}
        {...rest}
      >
        {showHandle ? (
          <div
            className={cn(
              "mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-gray-6",
              side === "auto" && "md:hidden",
            )}
            aria-hidden="true"
          />
        ) : null}
        <PanelHeader
          title={title}
          description={description}
          hideTitle={hideTitle}
          hideClose={hideClose}
        />
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
