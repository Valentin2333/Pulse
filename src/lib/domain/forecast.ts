import type { Partner, Renewal } from "@/lib/types";
import type { ForecastSummary } from "./types";

export function computeForecast(
  _renewals: Renewal[],
  _partners: Partner[],
  _today: string,
  _windowDays = 120,
): ForecastSummary {
  throw new Error("not implemented");
}
