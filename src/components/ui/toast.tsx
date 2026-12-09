"use client";

import { CheckCircle2, CircleAlert, Info, Loader2, TriangleAlert } from "lucide-react";
import { Toaster as SonnerToaster, toast as sonnerToast } from "sonner";

/**
 * Toasts. Mount `<Toaster />` once (the root layout does). Call `toast("Saved")`,
 * `toast.success(…)`, `toast.error(…)`, `toast.promise(…)` from any client component.
 * Toasts are announced politely by screen readers; keep them short and never the only
 * place an error is shown for a form (use field errors too).
 */
export const toast = sonnerToast;

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      offset={20}
      mobileOffset={{ bottom: "calc(var(--tabbar-height) + env(safe-area-inset-bottom) + 12px)" }}
      gap={8}
      visibleToasts={4}
      closeButton={false}
      icons={{
        success: <CheckCircle2 className="size-4 text-positive" aria-hidden="true" />,
        error: <CircleAlert className="size-4 text-critical" aria-hidden="true" />,
        warning: <TriangleAlert className="size-4 text-warning" aria-hidden="true" />,
        info: <Info className="size-4 text-info" aria-hidden="true" />,
        loading: <Loader2 className="size-4 animate-spin text-fg-subtle" aria-hidden="true" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group flex w-full items-start gap-2.5 rounded-lg border border-line bg-overlay px-3.5 py-3 text-fg shadow-lg sm:w-[22rem]",
          icon: "mt-0.5 flex size-4 shrink-0",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: "font-medium text-body leading-5",
          description: "text-fg-muted text-small",
          actionButton:
            "focus-ring ml-2 shrink-0 self-center rounded-md bg-accent px-2.5 py-1 font-medium text-fg-on-accent text-small hover:bg-accent-hover",
          cancelButton:
            "focus-ring ml-2 shrink-0 self-center rounded-md px-2 py-1 font-medium text-fg-muted text-small hover:bg-hover",
        },
      }}
    />
  );
}
