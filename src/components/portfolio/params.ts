import { z } from "zod";
import { partnerTypes, regions } from "@/lib/schemas";

export const sortKeys = ["name", "region", "health", "risk", "spend", "acv", "renewal"] as const;
export type SortKey = (typeof sortKeys)[number];
export type SortDir = "asc" | "desc";

export const bandFilters = ["all", "green", "amber", "red"] as const;
export const typeFilters = ["all", ...partnerTypes] as const;
export const regionFilters = ["all", ...regions] as const;

/** Default direction when a column is first sorted (worst / most urgent first). */
export const defaultDir: Record<SortKey, SortDir> = {
  name: "asc",
  region: "asc",
  health: "asc",
  risk: "desc",
  spend: "desc",
  acv: "desc",
  renewal: "asc",
};

export const sortLabel: Record<SortKey, string> = {
  name: "Partner",
  region: "Region",
  health: "Health",
  risk: "Risk",
  spend: "30d spend",
  acv: "ACV",
  renewal: "Renewal",
};

/** URL search params for `/`. Every field falls back to its default when missing or invalid. */
export const PortfolioParamsSchema = z.object({
  q: z.string().trim().max(80).catch(""),
  band: z.enum(bandFilters).catch("all"),
  type: z.enum(typeFilters).catch("all"),
  region: z.enum(regionFilters).catch("all"),
  sort: z.enum(sortKeys).catch("health"),
  dir: z.enum(["asc", "desc"]).catch("asc"),
  churned: z.enum(["0", "1"]).catch("0"),
});

export type PortfolioParams = z.infer<typeof PortfolioParamsSchema>;

export const DEFAULT_PARAMS: PortfolioParams = PortfolioParamsSchema.parse({});

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** Takes the first value of repeated params so `?band=red&band=amber` still parses. */
export function firstValues(raw: RawSearchParams): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw)) {
    out[key] = Array.isArray(value) ? value[0] : value;
  }
  return out;
}

export function parsePortfolioParams(raw: RawSearchParams): PortfolioParams {
  return PortfolioParamsSchema.parse(firstValues(raw));
}

/** Serialises params, omitting defaults, e.g. "/?band=red&sort=acv&dir=desc". */
export function portfolioHref(params: PortfolioParams, overrides: Partial<PortfolioParams> = {}) {
  const merged: PortfolioParams = { ...params, ...overrides };
  const search = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_PARAMS) as (keyof PortfolioParams)[]) {
    const value = merged[key];
    if (value !== DEFAULT_PARAMS[key] && value !== "") search.set(key, value);
  }
  const qs = search.toString();
  return qs === "" ? "/" : `/?${qs}`;
}

export function isFiltered(params: PortfolioParams): boolean {
  return (
    params.q !== "" ||
    params.band !== "all" ||
    params.type !== "all" ||
    params.region !== "all" ||
    params.churned === "1"
  );
}
