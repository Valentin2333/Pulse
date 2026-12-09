import { Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { forecastLabel, forecastTone, stageLabel, stageTone } from "@/components/ui/labels";
import type { ForecastCategory, RenewalStage } from "@/lib/types";

export function StageBadge({ stage, size = "md" }: { stage: RenewalStage; size?: "sm" | "md" }) {
  return (
    <Badge
      tone={stageTone[stage]}
      variant="outline"
      size={size}
      data-testid="stage-badge"
      title={`Stage: ${stageLabel[stage]}`}
    >
      <span className="sr-only">Stage: </span>
      {stageLabel[stage]}
    </Badge>
  );
}

/** Forecast category. The target icon tells it apart from the health band ("At risk" exists in both). */
export function ForecastBadge({
  forecast,
  size = "md",
}: {
  forecast: ForecastCategory;
  size?: "sm" | "md";
}) {
  return (
    <Badge
      tone={forecastTone[forecast]}
      icon={<Target aria-hidden="true" />}
      size={size}
      data-testid="forecast-badge"
      title={`Forecast: ${forecastLabel[forecast]}`}
    >
      <span className="sr-only">Forecast: </span>
      {forecastLabel[forecast]}
    </Badge>
  );
}
