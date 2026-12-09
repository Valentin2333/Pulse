"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export type DialogSize = "sm" | "md" | "lg" | "xl";

const sizeClass: Record<DialogSize, string> = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
};

export function DialogOverlay({ className }: { className?: string }) {
  return (
    <DialogPrimitive.Overlay
      className={cn(
        "fixed inset-0 z-50 bg-backdrop backdrop-blur-[2px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in",
        className,
      )}
    />
  );
}

export function CloseButton({ className }: { className?: string }) {
  return (
    <DialogPrimitive.Close
      aria-label="Close"
      className={cn(
        "focus-ring inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-hover hover:text-fg pointer-coarse:size-10",
        className,
      )}
    >
      <X className="size-4" aria-hidden="true" />
    </DialogPrimitive.Close>
  );
}

export interface PanelHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Hide the visual title (still announced). */
  hideTitle?: boolean;
  hideClose?: boolean;
  className?: string;
}

/** Title + description + close, shared by Dialog and Sheet. */
export function PanelHeader({
  title,
  description,
  hideTitle,
  hideClose,
  className,
}: PanelHeaderProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-start gap-3 px-5 pt-5 pb-3",
        hideTitle && "sr-only",
        className,
      )}
    >
      <div className="min-w-0 flex-1 pt-0.5">
        <DialogPrimitive.Title className="text-fg text-h2">{title}</DialogPrimitive.Title>
        {description ? (
          <DialogPrimitive.Description className="mt-1 text-fg-muted text-small">
            {description}
          </DialogPrimitive.Description>
        ) : (
          <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
        )}
      </div>
      {hideClose ? null : <CloseButton className="-mt-1 -mr-2" />}
    </div>
  );
}

export interface DialogContentProps
  extends Omit<ComponentProps<typeof DialogPrimitive.Content>, "title">,
    Omit<PanelHeaderProps, "className"> {
  size?: DialogSize;
}

/**
 * Centred modal on ≥ sm; a bottom sheet on phones. Put body content directly inside (it scrolls)
 * and actions in `<DialogFooter>`.
 */
export function DialogContent({
  title,
  description,
  hideTitle,
  hideClose,
  size = "md",
  className,
  children,
  ...rest
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-2xl border border-line bg-overlay text-fg shadow-lg outline-none",
          "max-sm:pb-safe max-sm:data-[state=closed]:animate-sheet-out-bottom max-sm:data-[state=open]:animate-sheet-in-bottom",
          "sm:inset-x-auto sm:top-[12vh] sm:bottom-auto sm:left-1/2 sm:max-h-[80vh] sm:w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:rounded-xl sm:data-[state=closed]:animate-content-out sm:data-[state=open]:animate-content-in",
          sizeClass[size],
          className,
        )}
        {...rest}
      >
        <div
          className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-gray-6 sm:hidden"
          aria-hidden="true"
        />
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

/** Scrollable body region with standard padding. */
export function DialogBody({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto px-5 py-2", className)}>{children}</div>
  );
}

/** Action row: primary action last (right). Stacks full-width on phones. */
export function DialogFooter({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col-reverse gap-2 border-line border-t px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end [&>button]:max-sm:h-11",
        className,
      )}
    >
      {children}
    </div>
  );
}
