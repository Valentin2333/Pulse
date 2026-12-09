import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "link";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "focus-ring inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-standard active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:shrink-0";

const variantClass: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-fg-on-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.14),var(--shadow-xs)] hover:bg-accent-hover",
  secondary:
    "border border-line-strong bg-surface text-fg shadow-xs hover:border-line-strong hover:bg-sunken dark:bg-raised dark:hover:bg-gray-5",
  ghost: "text-fg-muted hover:bg-hover hover:text-fg data-[state=open]:bg-hover",
  danger:
    "bg-critical-solid text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),var(--shadow-xs)] hover:bg-critical-solid-hover",
  link: "h-auto! px-0! text-accent-fg underline-offset-4 hover:underline active:translate-y-0",
};

/** Heights: 32 / 36 / 40 on pointer devices; at least 40 on touch (coarse pointers). */
const sizeClass: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 text-small pointer-coarse:h-10 [&_svg]:size-3.5",
  md: "h-9 px-3.5 text-body pointer-coarse:h-10 [&_svg]:size-4",
  lg: "h-10 px-4 text-body [&_svg]:size-4",
};

const iconSizeClass: Record<ButtonSize, string> = {
  sm: "size-8 pointer-coarse:size-10 [&_svg]:size-4",
  md: "size-9 pointer-coarse:size-10 [&_svg]:size-[18px]",
  lg: "size-10 [&_svg]:size-5",
};

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, sets aria-busy and disables the button. */
  loading?: boolean;
  /** Icon before the label. */
  leadingIcon?: ReactNode;
  /** Icon after the label. */
  trailingIcon?: ReactNode;
  /** Render the child element (e.g. a Next `<Link>`) with button styles. */
  asChild?: boolean;
}

/** Returns the class string for a button look, e.g. to style a `<Link>` without `asChild`. */
export function buttonClass({
  variant = "secondary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(base, variantClass[variant], sizeClass[size], className);
}

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  leadingIcon,
  trailingIcon,
  asChild = false,
  className,
  disabled,
  children,
  type,
  ...rest
}: ButtonProps) {
  if (asChild) {
    return (
      <Slot.Root className={buttonClass({ variant, size, className })} {...rest}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      type={type ?? "button"}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, className })}
      {...rest}
    >
      {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : leadingIcon}
      {children}
      {trailingIcon}
    </button>
  );
}

export interface IconButtonProps extends Omit<ComponentProps<"button">, "aria-label" | "children"> {
  /** Required: icon-only buttons need an accessible name. */
  "aria-label": string;
  icon: ReactNode;
  variant?: Exclude<ButtonVariant, "link">;
  size?: ButtonSize;
  loading?: boolean;
}

/** Square icon-only button. `aria-label` is required by the type. */
export function IconButton({
  icon,
  variant = "ghost",
  size = "md",
  loading = false,
  className,
  disabled,
  type,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type ?? "button"}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(base, variantClass[variant], iconSizeClass[size], "px-0", className)}
      {...rest}
    >
      {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : icon}
    </button>
  );
}
