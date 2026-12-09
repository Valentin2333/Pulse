import { AlertTriangle, CircleAlert, Info } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import type { HealthBand, RiskLevel } from "@/lib/analytics/types";
import type { PartnerStatus, Severity, TaskPriority } from "@/lib/types";
import { cn } from "./cn";
import {
  bandLabel,
  bandTone,
  type CanonicalTone,
  canonicalTone,
  priorityLabel,
  priorityTone,
  riskLabel,
  riskTone,
  severityLabel,
  severityTone,
  statusLabel,
  statusTone,
  type Tone,
} from "./labels";

/** Soft (tinted) tone classes: border + background + text. */
export const toneSoftClass: Record<CanonicalTone, string> = {
  positive: "border-positive-line bg-positive-soft text-positive-fg",
  warning: "border-warning-line bg-warning-soft text-warning-fg",
  critical: "border-critical-line bg-critical-soft text-critical-fg",
  info: "border-info-line bg-info-soft text-info-fg",
  neutral: "border-neutral-line bg-neutral-soft text-neutral-fg",
  accent: "border-accent-line bg-accent-soft text-accent-fg",
};

/** Solid tone colour for dots, bars and icons. */
export const toneSolidClass: Record<CanonicalTone, string> = {
  positive: "bg-positive",
  warning: "bg-warning",
  critical: "bg-critical",
  info: "bg-info",
  neutral: "bg-neutral",
  accent: "bg-accent",
};

/** Fills behind text (solid Badge): white text ≥ 4.5:1 in both themes; warning takes dark text. */
export const toneFillClass: Record<CanonicalTone, string> = {
  positive: "bg-positive-solid text-white",
  warning: "bg-warning text-gray-12 dark:text-canvas",
  critical: "bg-critical-solid text-white",
  info: "bg-info-solid text-white",
  neutral: "bg-neutral-solid text-white",
  accent: "bg-accent text-fg-on-accent",
};

/** Text colour for a tone (AA on surface and on its soft background). */
export const toneTextClass: Record<CanonicalTone, string> = {
  positive: "text-positive-fg",
  warning: "text-warning-fg",
  critical: "text-critical-fg",
  info: "text-info-fg",
  neutral: "text-fg-muted",
  accent: "text-accent-fg",
};

export interface BadgeProps extends Omit<ComponentProps<"span">, "children"> {
  tone?: Tone;
  /** Leading status dot (colour is never alone: the label carries the meaning). */
  dot?: boolean;
  /** Leading icon (12px). */
  icon?: ReactNode;
  /** `outline`: border + text only (for dense tables). `solid`: count pills. */
  variant?: "soft" | "outline" | "solid";
  size?: "sm" | "md";
  children: ReactNode;
  "data-testid"?: string;
}

/** Status label / chip. Use tones for meaning, `neutral` for metadata (tier, region …). */
export function Badge({
  tone = "neutral",
  dot = false,
  icon,
  variant = "soft",
  size = "md",
  className,
  children,
  ...rest
}: BadgeProps) {
  const t = canonicalTone(tone);
  return (
    <span
      {...rest}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border font-medium [&_svg]:size-3 [&_svg]:shrink-0",
        size === "md" ? "h-5 px-1.5 text-caption" : "h-4.5 px-1 text-micro",
        variant === "soft" && toneSoftClass[t],
        variant === "outline" && cn("border-line bg-transparent", toneTextClass[t]),
        variant === "solid" && cn("border-transparent", toneFillClass[t]),
        className,
      )}
    >
      {dot ? (
        <span
          className={cn("size-1.5 shrink-0 rounded-full", toneSolidClass[t])}
          aria-hidden="true"
        />
      ) : null}
      {icon}
      {children}
    </span>
  );
}

/** Small numeric pill (nav counts, tab counts). `tone="critical"` for urgent counts. */
export function CountBadge({
  count,
  tone = "neutral",
  label,
  max = 99,
  className,
}: {
  count: number;
  tone?: "neutral" | "critical" | "accent";
  /** Screen-reader suffix, e.g. "overdue tasks". */
  label?: string;
  max?: number;
  className?: string;
}) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "tabular inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-full px-1.5 font-semibold text-micro",
        tone === "critical" && "bg-critical-solid text-white",
        tone === "accent" && "bg-accent text-fg-on-accent",
        tone === "neutral" && "bg-gray-4 text-fg-muted dark:bg-gray-5",
        className,
      )}
    >
      <span aria-hidden={label ? true : undefined}>{count > max ? `${max}+` : count}</span>
      {label ? (
        <span className="sr-only">
          {" "}
          ({count} {label})
        </span>
      ) : null}
    </span>
  );
}

/** Score + band, e.g. "82 Healthy". Never colour alone. */
export function HealthBadge({
  score,
  band,
  size = "md",
  className,
}: {
  score: number;
  band: HealthBand;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const tone = bandTone[band];
  return (
    <span
      data-testid="health-badge"
      title={`Health score ${score} of 100 – ${bandLabel[band]}`}
      className={cn(
        "inline-flex shrink-0 items-center overflow-hidden whitespace-nowrap rounded-md border font-medium",
        toneSoftClass[tone],
        size === "lg" ? "h-7 text-body" : size === "md" ? "h-5 text-caption" : "h-4.5 text-micro",
        className,
      )}
    >
      <span
        className={cn(
          "tabular flex h-full min-w-7 items-center justify-center border-current/15 border-r px-1.5 font-semibold",
          size === "lg" && "min-w-9 px-2",
        )}
      >
        {score}
      </span>
      <span className={cn("inline-flex items-center gap-1.5 px-1.5", size === "lg" && "px-2")}>
        <span className={cn("size-1.5 rounded-full", toneSolidClass[tone])} aria-hidden="true" />
        {bandLabel[band]}
      </span>
    </span>
  );
}

/** Band only (no score), e.g. in the command palette or compact lists. */
export function HealthBandBadge({ band, size = "md" }: { band: HealthBand; size?: "sm" | "md" }) {
  return (
    <Badge tone={bandTone[band]} dot size={size} data-testid="health-band-badge">
      {bandLabel[band]}
    </Badge>
  );
}

/**
 * Health badge for a partner: churned partners get a neutral "Churned" chip instead of a
 * score, because a computed score for a dead account is misleading.
 */
export function PartnerHealthBadge({
  status,
  score,
  band,
  size = "md",
}: {
  status: PartnerStatus;
  score: number;
  band: HealthBand;
  size?: "sm" | "md" | "lg";
}) {
  if (status === "churned") {
    return (
      <Badge tone="neutral" data-testid="health-badge" title="Churned – no health score">
        Churned
      </Badge>
    );
  }
  return <HealthBadge score={score} band={band} size={size} />;
}

const riskBars: Record<RiskLevel, number> = { low: 1, medium: 2, high: 3 };

/** Three-bar risk meter + label. */
export function RiskBadge({ risk, className }: { risk: RiskLevel; className?: string }) {
  const tone = riskTone[risk];
  const filled = riskBars[risk];
  return (
    <span
      data-testid="risk-badge"
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-caption text-fg-muted",
        className,
      )}
    >
      <span className="flex items-end gap-px" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("w-[3px] rounded-full", i <= filled ? toneSolidClass[tone] : "bg-gray-6")}
            style={{ height: `${4 + i * 3}px` }}
          />
        ))}
      </span>
      {riskLabel[risk]}
      <span className="sr-only"> risk</span>
    </span>
  );
}

const severityIcon: Record<Severity, typeof Info> = {
  high: AlertTriangle,
  med: CircleAlert,
  low: Info,
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const Icon = severityIcon[severity];
  return (
    <Badge
      tone={severityTone[severity]}
      data-testid="severity-badge"
      icon={<Icon aria-hidden="true" strokeWidth={2.25} />}
    >
      {severityLabel[severity]}
    </Badge>
  );
}

/** Partner lifecycle: Onboarding / Live / Paused / Churned. */
export function StatusBadge({ status }: { status: PartnerStatus }) {
  return (
    <Badge tone={statusTone[status]} dot>
      {statusLabel[status]}
    </Badge>
  );
}

/** Alias of StatusBadge (v2 name). */
export const StatusChip = StatusBadge;

const priorityBars: Record<TaskPriority, number> = { low: 1, med: 2, high: 3 };

/** Task priority: compact signal-bar glyph + label (label can be visually hidden). */
export function PriorityBadge({
  priority,
  hideLabel = false,
}: {
  priority: TaskPriority;
  hideLabel?: boolean;
}) {
  const tone = priorityTone[priority];
  const filled = priorityBars[priority];
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-caption text-fg-muted"
      title={`${priorityLabel[priority]} priority`}
    >
      <span className="flex h-3 items-end gap-px" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "w-[3px] rounded-[1px]",
              i <= filled ? (tone === "neutral" ? "bg-gray-9" : toneSolidClass[tone]) : "bg-gray-6",
            )}
            style={{ height: `${3 + i * 3}px` }}
          />
        ))}
      </span>
      <span className={hideLabel ? "sr-only" : undefined}>
        {priorityLabel[priority]}
        <span className="sr-only"> priority</span>
      </span>
    </span>
  );
}
