import { z } from "zod";
import { partnerTypes, regions, tiers } from "@/lib/schemas";
import { buildHref, firstValues, OwnerParam, type RawSearchParams, ScopeParam } from "./url";

export type { RawSearchParams } from "./url";

export const sortKeys = [
  "name",
  "owner",
  "region",
  "health",
  "risk",
  "spend",
  "acv",
  "renewal",
  "alerts",
] as const;
export type SortKey = (typeof sortKeys)[number];
export type SortDir = "asc" | "desc";

/** Saved quick views (tabs above the table). */
export const views = ["all", "attention", "renewing", "expansion", "single"] as const;
export type PortfolioView = (typeof views)[number];

export const viewLabel: Record<PortfolioView, string> = {
  all: "All",
  attention: "Needs attention",
  renewing: "Renewing ≤ 90d",
  expansion: "Expansion signals",
  single: "Single-threaded",
};

export const bandFilters = ["all", "green", "amber", "red"] as const;
export const tierFilters = ["all", ...tiers] as const;
export const typeFilters = ["all", ...partnerTypes] as const;
export const regionFilters = ["all", ...regions] as const;

/** Default direction when a column is first sorted (worst / most urgent / biggest first). */
export const defaultDir: Record<SortKey, SortDir> = {
  name: "asc",
  owner: "asc",
  region: "asc",
  health: "asc",
  risk: "desc",
  spend: "desc",
  acv: "desc",
  renewal: "asc",
  alerts: "desc",
};

export const sortLabel: Record<SortKey, string> = {
  name: "Partner",
  owner: "Owner",
  region: "Region",
  health: "Health",
  risk: "Risk",
  spend: "30d spend",
  acv: "ACV",
  renewal: "Renewal",
  alerts: "Alerts",
};

/** URL search params for `/partners`. Every field falls back to its default when missing or invalid. */
export const PortfolioParamsSchema = z.object({
  view: z.enum(views).catch("all"),
  scope: ScopeParam,
  q: z.string().trim().max(80).catch(""),
  band: z.enum(bandFilters).catch("all"),
  tier: z.enum(tierFilters).catch("all"),
  type: z.enum(typeFilters).catch("all"),
  region: z.enum(regionFilters).catch("all"),
  owner: OwnerParam,
  churned: z.enum(["0", "1"]).catch("0"),
  sort: z.enum(sortKeys).catch("health"),
  /** Omitted = the column's default direction. */
  dir: z.enum(["asc", "desc"]).optional().catch(undefined),
});

export type PortfolioParams = z.infer<typeof PortfolioParamsSchema>;

export const DEFAULT_PARAMS: PortfolioParams = PortfolioParamsSchema.parse({});

export function parsePortfolioParams(raw: RawSearchParams): PortfolioParams {
  return PortfolioParamsSchema.parse(firstValues(raw));
}

export function sortDirOf(params: PortfolioParams): SortDir {
  return params.dir ?? defaultDir[params.sort];
}

/** Serialises params, omitting defaults, e.g. "/partners?band=red&sort=acv". */
export function portfolioHref(
  params: PortfolioParams,
  overrides: Partial<PortfolioParams> = {},
): string {
  return buildHref("/partners", { ...params, ...overrides }, DEFAULT_PARAMS);
}

/** Href for a sortable column header: toggles direction on the active column. */
export function sortHref(params: PortfolioParams, key: SortKey): string {
  if (params.sort !== key) return portfolioHref(params, { sort: key, dir: undefined });
  const next: SortDir = sortDirOf(params) === "asc" ? "desc" : "asc";
  return portfolioHref(params, { dir: next === defaultDir[key] ? undefined : next });
}

/** True when any narrowing filter (not view / scope / sort) is active. */
export function isFiltered(params: PortfolioParams): boolean {
  return (
    params.q !== "" ||
    params.band !== "all" ||
    params.tier !== "all" ||
    params.type !== "all" ||
    params.region !== "all" ||
    params.owner !== "all" ||
    params.churned === "1"
  );
}
