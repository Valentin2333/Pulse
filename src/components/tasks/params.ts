import { z } from "zod";
import { taskPriorities, taskSources } from "@/lib/schemas";
import type { TaskView } from "./helpers";

export const taskViews = [
  "overdue",
  "today",
  "upcoming",
  "snoozed",
  "done",
] as const satisfies readonly TaskView[];
export const taskScopes = ["mine", "team"] as const;
export const taskSorts = ["due", "priority"] as const;

export type TaskScope = (typeof taskScopes)[number];
export type TaskSort = (typeof taskSorts)[number];

export const DONE_PAGE_SIZE = 25;

/**
 * URL search params for /tasks. Anything missing or invalid falls back to its default;
 * `scope` and `view` stay undefined so the page can pick persona- and data-aware defaults.
 */
export const TasksParamsSchema = z.object({
  scope: z.enum(taskScopes).optional().catch(undefined),
  view: z.enum(taskViews).optional().catch(undefined),
  priority: z.enum(["all", ...taskPriorities]).catch("all"),
  source: z.enum(["all", ...taskSources]).catch("all"),
  owner: z.union([z.literal("all"), z.uuid()]).catch("all"),
  q: z.string().trim().max(80).catch(""),
  sort: z.enum(taskSorts).catch("due"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type TasksParams = z.infer<typeof TasksParamsSchema>;

/** Resolved params (defaults applied). */
export interface ResolvedTasksParams extends Omit<TasksParams, "scope" | "view"> {
  scope: TaskScope;
  view: TaskView;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

export function parseTasksParams(raw: RawSearchParams): TasksParams {
  const first: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw)) {
    first[key] = Array.isArray(value) ? value[0] : value;
  }
  return TasksParamsSchema.parse(first);
}

/** Builds a /tasks URL, omitting defaults so links stay short. */
export function tasksHref(
  params: ResolvedTasksParams,
  overrides: Partial<ResolvedTasksParams> = {},
  defaults: { scope: TaskScope } = { scope: "mine" },
): string {
  const p = { ...params, ...overrides };
  const search = new URLSearchParams();
  if (p.scope !== defaults.scope) search.set("scope", p.scope);
  search.set("view", p.view);
  if (p.priority !== "all") search.set("priority", p.priority);
  if (p.source !== "all") search.set("source", p.source);
  if (p.scope === "team" && p.owner !== "all") search.set("owner", p.owner);
  if (p.q !== "") search.set("q", p.q);
  if (p.sort !== "due") search.set("sort", p.sort);
  if (p.view === "done" && p.page > 1) search.set("page", String(p.page));
  return `/tasks?${search.toString()}`;
}
