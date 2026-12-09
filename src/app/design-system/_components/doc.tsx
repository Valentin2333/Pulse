import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

export function DocSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 border-line border-t pt-10 pb-4 first:border-t-0 first:pt-0"
    >
      <h2 id={`${id}-title`} className="text-fg text-h1">
        {title}
      </h2>
      {description ? (
        <p className="mt-1.5 max-w-2xl text-pretty text-fg-muted">{description}</p>
      ) : null}
      <div className="mt-6 flex flex-col gap-8">{children}</div>
    </section>
  );
}

export function DocBlock({
  title,
  description,
  children,
  code,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** Import / usage snippet. */
  code?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div>
        <h3 className="text-fg text-h3">{title}</h3>
        {description ? (
          <p className="mt-0.5 max-w-3xl text-fg-muted text-small">{description}</p>
        ) : null}
      </div>
      {children}
      {code ? (
        // A named, focusable region so keyboard users can scroll long snippets (axe
        // scrollable-region-focusable); <section> with a label is the region landmark.
        <section
          // biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable code must be reachable by keyboard (WCAG 2.1.1).
          tabIndex={0}
          aria-label={`${title}: code example`}
          className="focus-ring scrollbar-none overflow-x-auto rounded-lg border border-line bg-sunken"
        >
          <pre className="w-max min-w-full px-3.5 py-2.5 font-mono text-[12px] text-fg-muted leading-5">
            <code>{code}</code>
          </pre>
        </section>
      ) : null}
    </div>
  );
}

/** Bordered preview canvas for live examples. */
export function Specimen({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
      {label ? (
        <p className="eyebrow border-line-subtle border-b bg-sunken/50 px-4 py-2">{label}</p>
      ) : null}
      <div className={cn("flex flex-wrap items-center gap-3 p-4 sm:p-5", className)}>
        {children}
      </div>
    </div>
  );
}

export function DoDont({ dos, donts }: { dos: string[]; donts: string[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-positive-line bg-positive-soft/50 p-4">
        <p className="font-semibold text-positive-fg text-small">Do</p>
        <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-4 text-fg-muted text-small marker:text-positive">
          {dos.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl border border-critical-line bg-critical-soft/50 p-4">
        <p className="font-semibold text-critical-fg text-small">Don’t</p>
        <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-4 text-fg-muted text-small marker:text-critical">
          {donts.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Swatch({
  name,
  utility,
  cssVar,
  light,
  dark,
  usage,
}: {
  name: string;
  utility: string;
  cssVar: string;
  light: string;
  dark: string;
  usage: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-lg border border-line bg-surface p-2.5">
      <div
        className="size-11 shrink-0 rounded-md border border-line shadow-xs"
        style={{ background: `var(--${cssVar})` }}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium font-mono text-[12.5px] text-fg">{name}</p>
        <p className="truncate font-mono text-[11px] text-fg-subtle">{utility}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fg-subtle">
          <span className="inline-flex items-center gap-1">
            <span
              className="size-2.5 rounded-sm border border-black/10"
              style={{ background: light }}
              aria-hidden="true"
            />
            <span className="font-mono">{light}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="size-2.5 rounded-sm border border-white/15"
              style={{ background: dark }}
              aria-hidden="true"
            />
            <span className="font-mono">{dark}</span>
          </span>
        </div>
        <p className="mt-1 text-caption text-fg-muted">{usage}</p>
      </div>
    </div>
  );
}
