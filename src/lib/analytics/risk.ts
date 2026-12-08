import type { Alert, HealthScore, RiskLevel } from "./types";

/** Renewal risk: combines health band and active alerts. */
export function computeRiskLevel(_health: HealthScore, _alerts: Alert[]): RiskLevel {
  throw new Error("not implemented");
}
