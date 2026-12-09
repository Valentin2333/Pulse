import { cn } from "@/components/ui/cn";
import { CopyButton } from "./copy-button";

/** Monospace code block with a title bar and a copy button. */
export function CodeBlock({
  code,
  title,
  language,
  copyLabel = "Copy",
  copied = "Copied to clipboard",
  maxHeight = false,
  className,
}: {
  /** Cap the height (long payloads scroll inside the block). */
  maxHeight?: boolean;
  code: string;
  /** Shown in the header, e.g. "Request" or "curl". */
  title?: string;
  /** Small label on the right of the header, e.g. "bash" or "json". */
  language?: string;
  copyLabel?: string;
  copied?: string;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "m-0 min-w-0 overflow-hidden rounded-lg border border-line bg-sunken",
        className,
      )}
    >
      <figcaption className="flex h-9 items-center justify-between gap-2 border-line border-b bg-surface/60 pr-1 pl-3.5">
        <span className="flex min-w-0 items-center gap-2 text-caption">
          {title ? <span className="truncate font-medium text-fg-muted">{title}</span> : null}
          {language ? (
            <span className="eyebrow shrink-0" aria-hidden={title ? true : undefined}>
              {language}
            </span>
          ) : null}
        </span>
        <CopyButton
          text={code}
          label={copyLabel}
          what={copied}
          iconOnly
          size="sm"
          className="size-7 pointer-coarse:size-9"
        />
      </figcaption>
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable code must be reachable by keyboard (WCAG 2.1.1).
        tabIndex={0}
        className={cn(
          "focus-ring-inset overflow-x-auto px-3.5 py-3 font-mono text-[12.5px] text-fg leading-5",
          maxHeight && "max-h-80 overflow-y-auto",
        )}
      >
        <code>{code}</code>
      </pre>
    </figure>
  );
}

/** Inline monospace token. */
export function InlineCode({ children, className }: { children: string; className?: string }) {
  return (
    <code
      className={cn(
        "rounded-sm border border-line bg-sunken px-1 py-px font-mono text-[0.85em] text-fg",
        className,
      )}
    >
      {children}
    </code>
  );
}
