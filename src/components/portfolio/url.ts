import { z } from "zod";

/** Raw Next.js `searchParams`. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

/** Takes the first value of repeated params so `?band=red&band=amber` still parses. */
export function firstValues(raw: RawSearchParams): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw)) {
    out[key] = Array.isArray(value) ? value[0] : value;
  }
  return out;
}

export const scopes = ["mine", "all"] as const;
export type Scope = (typeof scopes)[number];

/** `?scope=` as given (undefined = use the persona default). Invalid values fall back to the default. */
export const ScopeParam = z.enum(scopes).optional().catch(undefined);

/** Team filter: "all" or a team member id. */
export const OwnerParam = z.union([z.literal("all"), z.uuid()]).catch("all");

/** The lead sees the whole team by default; account managers see their own book. */
export function effectiveScope(scope: Scope | undefined, isLead: boolean): Scope {
  return scope ?? (isLead ? "all" : "mine");
}

/**
 * Builds `path?query` from a params object, leaving out values equal to their default and empty
 * strings / undefined, so URLs stay short and shareable.
 */
export function buildHref<T extends Record<string, string | undefined>>(
  path: string,
  params: T,
  defaults: Partial<T>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || value === defaults[key]) continue;
    search.set(key, value);
  }
  const qs = search.toString();
  return qs === "" ? path : `${path}?${qs}`;
}
