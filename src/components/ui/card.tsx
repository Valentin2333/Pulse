import type { ReactNode } from "react";
import { cn } from "./cn";

export interface CardProps {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article" | "li" | "aside";
  /** `flat`: no shadow (nested or dense layouts). `interactive`: hover lift for clickable cards. */
  variant?: "default" | "flat" | "interactive";
  /** Adds standard inner padding (otherwise compose CardHeader / CardSection / CardFooter). */
  padded?: boolean;
  id?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  "data-testid"?: string;
}

/** Container on the surface layer. */
export function Card({
  children,
  className,
  as: Tag = "section",
  variant = "default",
  padded = false,
  ...rest
}: CardProps) {
  return (
    <Tag
      {...rest}
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-line bg-surface *:min-w-0",
        variant === "default" && "shadow-xs",
        variant === "interactive" &&
          "shadow-xs transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-md",
        padded && "p-4 sm:p-5",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export interface CardHeaderProps {
  title: ReactNode;
  /** id for the heading, to reference from `aria-labelledby` on the Card. */
  id?: string;
  description?: ReactNode;
  /** Right-aligned action(s): a link, button or menu. */
  action?: ReactNode;
  /** Leading icon (16px, muted). */
  icon?: ReactNode;
  /** Heading level (default h2). */
  level?: 2 | 3;
  /** Draw a divider under the header. */
  divider?: boolean;
  className?: string;
}

export function CardHeader({
  title,
  id,
  description,
  action,
  icon,
  level = 2,
  divider = false,
  className,
}: CardHeaderProps) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-4.5",
        divider && "border-line border-b pb-3.5",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {icon ? (
          <span className="mt-0.5 flex text-fg-subtle [&_svg]:size-4" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <Heading id={id} className="text-fg text-h3">
            {title}
          </Heading>
          {description ? <p className="mt-0.5 text-caption text-fg-subtle">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="-my-1 flex shrink-0 items-center gap-1">{action}</div> : null}
    </div>
  );
}

/** Padded body block. Stack several with `divided` for hairlines between them. */
export function CardSection({
  children,
  className,
  divided = false,
}: {
  children: ReactNode;
  className?: string;
  /** Hairline above this section. */
  divided?: boolean;
}) {
  return (
    <div className={cn("px-4 py-4 sm:px-5", divided && "border-line border-t", className)}>
      {children}
    </div>
  );
}

/** Footer row on a sunken strip (secondary actions, "View all" links, meta). */
export function CardFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "mt-auto flex items-center justify-between gap-3 rounded-b-xl border-line border-t bg-sunken/60 px-4 py-2.5 text-small text-fg-muted sm:px-5",
        className,
      )}
    >
      {children}
    </div>
  );
}
