import type { Alert, HealthScore, RiskLevel } from "./types";

/** Renewal risk: combines health band and active alerts. */
export function computeRiskLevel(health: HealthScore, alerts: Alert[]): RiskLevel {
  if (health.band === "red" || alerts.some((a) => a.severity === "high")) return "high";
  if (health.band === "amber" || alerts.some((a) => a.severity === "med")) return "medium";
  return "low";
}
