import type { HealthBand, RiskLevel } from "@/lib/analytics/types";
import { daysBetween } from "@/lib/as-of";
import { playbookProgress } from "@/lib/domain/playbook";
import type { PlaybookStepKey, PlaybookStepState } from "@/lib/domain/types";
import type { PartnerSummary } from "@/lib/portfolio";
import type { ForecastCategory, Renewal, RenewalStage, Task, Tier } from "@/lib/types";
import type { RenewalSortKey, SortDir } from "./params";

export interface PlaybookDot {
  key: PlaybookStepKey;
  title: string;
  dueDate: string;
  state: PlaybookStepState;
}

/** One renewal with the account context the pipeline shows. Serialisable. */
export interface RenewalItem {
  id: string;
  partnerId: string;
  partnerName: string;
  tier: Tier;
  ownerId: string;
  ownerName: string;
  renewalDate: string;
  daysLeft: number;
  currentAcv: number;
  proposedAcv: number | null;
  stage: RenewalStage;
  forecast: ForecastCategory;
  nextStep: string | null;
  healthScore: number;
  band: HealthBand;
  risk: RiskLevel;
  playbook: PlaybookDot[];
}

export function toRenewalItem(
  renewal: Renewal,
  summary: PartnerSummary,
  tasks: Task[],
  today: string,
): RenewalItem {
  return {
    id: renewal.id,
    partnerId: renewal.partnerId,
    partnerName: summary.partner.name,
    tier: summary.partner.tier,
    ownerId: summary.partner.ownerId,
    ownerName: summary.owner?.name ?? "Unassigned",
    renewalDate: renewal.renewalDate,
    daysLeft: daysBetween(today, renewal.renewalDate),
    currentAcv: renewal.currentAcv,
    proposedAcv: renewal.proposedAcv,
    stage: renewal.stage,
    forecast: renewal.forecast,
    nextStep: renewal.nextStep,
    healthScore: summary.health.score,
    band: summary.health.band,
    risk: summary.risk,
    playbook: playbookProgress(renewal, tasks, today, summary.partner.contractStart).map((p) => ({
      key: p.step.key,
      title: p.step.title,
      dueDate: p.dueDate,
      state: p.state,
    })),
  };
}

const stageOrder: Record<RenewalStage, number> = {
  not_started: 0,
  discovery: 1,
  proposal: 2,
  negotiation: 3,
  verbal: 4,
  closed_won: 5,
  closed_lost: 6,
};

const forecastOrder: Record<ForecastCategory, number> = {
  at_risk: 0,
  best_case: 1,
  commit: 2,
  omitted: 3,
};

function compare(key: RenewalSortKey, a: RenewalItem, b: RenewalItem): number {
  switch (key) {
    case "partner":
      return a.partnerName.localeCompare(b.partnerName);
    case "owner":
      return a.ownerName.localeCompare(b.ownerName);
    case "date":
      return a.renewalDate.localeCompare(b.renewalDate);
    case "acv":
      return a.currentAcv - b.currentAcv;
    case "proposed":
      return (a.proposedAcv ?? -1) - (b.proposedAcv ?? -1);
    case "stage":
      return stageOrder[a.stage] - stageOrder[b.stage];
    case "forecast":
      return forecastOrder[a.forecast] - forecastOrder[b.forecast];
    case "health":
      return a.healthScore - b.healthScore;
  }
}

export function sortRenewals(
  items: RenewalItem[],
  key: RenewalSortKey,
  dir: SortDir,
): RenewalItem[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...items].sort(
    (a, b) =>
      compare(key, a, b) * sign ||
      a.renewalDate.localeCompare(b.renewalDate) ||
      a.partnerName.localeCompare(b.partnerName),
  );
}

export function sumAcv(items: RenewalItem[]): number {
  return items.reduce((n, i) => n + i.currentAcv, 0);
}
