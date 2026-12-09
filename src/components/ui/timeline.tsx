import type { ReactNode } from "react";
import { toneSoftClass } from "./badge";
import { cn } from "./cn";
import { canonicalTone, type Tone } from "./labels";

/** Vertical activity timeline. Children are <TimelineItem>s, newest first. */
export function Timeline({
  children,
  className,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <ol aria-label={ariaLabel} className={cn("relative flex flex-col", className)}>
      {children}
    </ol>
  );
}

export interface TimelineItemProps {
  /** 14px icon inside the node. */
  icon: ReactNode;
  tone?: Tone;
  title: ReactNode;
  /** Right side / after the title: timestamp (use <DateText>), author … */
  meta?: ReactNode;
  /** Body text (notes, email body excerpt). */
  children?: ReactNode;
  /** Trailing actions (menu). */
  actions?: ReactNode;
  className?: string;
}

export function TimelineItem({
  icon,
  tone = "neutral",
  title,
  meta,
  children,
  actions,
  className,
}: TimelineItemProps) {
  return (
    <li className={cn("group/tl relative flex gap-3 pb-5 last:pb-0", className)}>
      <span
        aria-hidden="true"
        className="absolute top-8 bottom-0 left-[13px] w-px bg-line group-last/tl:hidden"
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative z-[1] flex size-7 shrink-0 items-center justify-center rounded-full border [&_svg]:size-3.5",
          toneSoftClass[canonicalTone(tone)],
        )}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <p className="min-w-0 font-medium text-body text-fg">{title}</p>
          <div className="flex items-center gap-2">
            {meta ? <span className="text-caption text-fg-subtle">{meta}</span> : null}
            {actions}
          </div>
        </div>
        {children ? (
          <div className="mt-1 whitespace-pre-line text-pretty text-fg-muted text-small">
            {children}
          </div>
        ) : null}
      </div>
    </li>
  );
}
