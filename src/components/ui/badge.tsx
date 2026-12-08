import { AlertTriangle, CircleAlert, Info } from "lucide-react";
import type { ReactNode } from "react";
import type { HealthBand, RiskLevel } from "@/lib/analytics/types";
import type { PartnerStatus, Severity } from "@/lib/types";
import {
  bandLabel,
  bandTone,
  riskLabel,
  riskTone,
  severityLabel,
  severityTone,
  statusLabel,
  statusTone,
  type Tone,
} from "./labels";

const toneClass: Record<Tone, string> = {
  good: "border-good-line bg-good-soft text-good-fg",
  warn: "border-warn-line bg-warn-soft text-warn-fg",
  crit: "border-crit-line bg-crit-soft text-crit-fg",
  neutral: "border-line bg-neutral-soft text-fg-muted",
  accent: "border-transparent bg-accent-soft text-accent-fg",
};

const dotClass: Record<Tone, string> = {
  good: "bg-good",
  warn: "bg-warn",
  crit: "bg-crit",
  neutral: "bg-fg-subtle",
  accent: "bg-accent",
};

export function Badge({
  tone = "neutral",
  dot = false,
  children,
  className = "",
  ...rest
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
  "data-testid"?: string;
  title?: string;
}) {
  return (
    <span
      {...rest}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-1.5 py-px font-medium text-xs leading-5 ${toneClass[tone]} ${className}`}
    >
      {dot ? (
        <span className={`size-1.5 shrink-0 rounded-full ${dotClass[tone]}`} aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}

/** Score + band, e.g. "82 Healthy". Never colour alone. */
export function HealthBadge({
  score,
  band,
  size = "md",
}: {
  score: number;
  band: HealthBand;
  size?: "md" | "lg";
}) {
  const tone = bandTone[band];
  return (
    <span
      data-testid="health-badge"
      title={`Health score ${score} of 100 – ${bandLabel[band]}`}
      className={`inline-flex shrink-0 items-center overflow-hidden whitespace-nowrap rounded-md border font-medium ${toneClass[tone]} ${
        size === "lg" ? "text-sm leading-6" : "text-xs leading-5"
      }`}
    >
      <span
        className={`tabular min-w-8 border-current/15 border-r px-1.5 text-center font-semibold ${size === "lg" ? "px-2" : ""}`}
      >
        {score}
      </span>
      <span className={`inline-flex items-center gap-1.5 px-1.5 ${size === "lg" ? "px-2" : ""}`}>
        <span className={`size-1.5 rounded-full ${dotClass[tone]}`} aria-hidden="true" />
        {bandLabel[band]}
      </span>
    </span>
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
  size?: "md" | "lg";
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

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  const tone = riskTone[risk];
  const filled = riskBars[risk];
  return (
    <span
      data-testid="risk-badge"
      className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-fg-muted text-xs"
    >
      <span className="flex items-end gap-px" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={`w-[3px] rounded-full ${i <= filled ? dotClass[tone] : "bg-line-strong"}`}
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
    <Badge tone={severityTone[severity]} data-testid="severity-badge">
      <Icon className="size-3" aria-hidden="true" strokeWidth={2.25} />
      {severityLabel[severity]}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: PartnerStatus }) {
  return (
    <Badge tone={statusTone[status]} dot>
      {statusLabel[status]}
    </Badge>
  );
}
