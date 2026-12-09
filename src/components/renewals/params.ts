import { z } from "zod";
import {
  buildHref,
  firstValues,
  OwnerParam,
  type RawSearchParams,
  ScopeParam,
} from "@/components/portfolio/url";

export const renewalViews = ["board", "timeline", "table"] as const;
export type RenewalView = (typeof renewalViews)[number];

export const renewalViewLabel: Record<RenewalView, string> = {
  board: "Board",
  timeline: "Timeline",
  table: "Table",
};

export const renewalSortKeys = [
  "partner",
  "owner",
  "date",
  "acv",
  "proposed",
  "stage",
  "forecast",
  "health",
] as const;
export type RenewalSortKey = (typeof renewalSortKeys)[number];
export type SortDir = "asc" | "desc";

export const renewalDefaultDir: Record<RenewalSortKey, SortDir> = {
  partner: "asc",
  owner: "asc",
  date: "asc",
  acv: "desc",
  proposed: "desc",
  stage: "asc",
  forecast: "asc",
  health: "asc",
};

export const RenewalParamsSchema = z.object({
  view: z.enum(renewalViews).catch("board"),
  scope: ScopeParam,
  owner: OwnerParam,
  sort: z.enum(renewalSortKeys).catch("date"),
  dir: z.enum(["asc", "desc"]).optional().catch(undefined),
});

export type RenewalParams = z.infer<typeof RenewalParamsSchema>;

export const DEFAULT_RENEWAL_PARAMS: RenewalParams = RenewalParamsSchema.parse({});

export function parseRenewalParams(raw: RawSearchParams): RenewalParams {
  return RenewalParamsSchema.parse(firstValues(raw));
}

export function renewalSortDir(params: RenewalParams): SortDir {
  return params.dir ?? renewalDefaultDir[params.sort];
}

export function renewalsHref(
  params: RenewalParams,
  overrides: Partial<RenewalParams> = {},
): string {
  return buildHref("/renewals", { ...params, ...overrides }, DEFAULT_RENEWAL_PARAMS);
}

export function renewalSortHref(params: RenewalParams, key: RenewalSortKey): string {
  if (params.sort !== key) return renewalsHref(params, { sort: key, dir: undefined });
  const next: SortDir = renewalSortDir(params) === "asc" ? "desc" : "asc";
  return renewalsHref(params, { dir: next === renewalDefaultDir[key] ? undefined : next });
}
