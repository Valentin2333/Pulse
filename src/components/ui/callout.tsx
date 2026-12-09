import { CheckCircle2, CircleAlert, Info, Lightbulb, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { toneSoftClass } from "./badge";
import { cn } from "./cn";
import { canonicalTone, type Tone } from "./labels";

const defaultIcon = {
  positive: CheckCircle2,
  warning: TriangleAlert,
  critical: CircleAlert,
  info: Info,
  neutral: Info,
  accent: Lightbulb,
} as const;

/** Inline message block. Use role="alert" only for errors that appear after an action. */
export function Callout({
  tone = "info",
  title,
  children,
  icon,
  action,
  role,
  className,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  /** Override the default tone icon; pass `null` for none. */
  icon?: ReactNode | null;
  action?: ReactNode;
  role?: "alert" | "status";
  className?: string;
}) {
  const t = canonicalTone(tone);
  const Icon = defaultIcon[t];
  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-small",
        toneSoftClass[t],
        className,
      )}
    >
      {icon === null ? null : (
        <span className="mt-0.5 flex shrink-0 [&_svg]:size-4" aria-hidden="true">
          {icon ?? <Icon />}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? (
          <div className={cn("text-pretty", title ? "mt-0.5 text-fg-muted" : "text-current")}>
            {children}
          </div>
        ) : null}
      </div>
      {action ? <div className="-my-1 flex shrink-0 items-center">{action}</div> : null}
    </div>
  );
}
