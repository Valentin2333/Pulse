import "server-only";
import { AS_OF } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { getPortfolio } from "@/lib/portfolio";
import { getSession } from "@/lib/session";
import type { Task } from "@/lib/types";
import {
  displayTitle,
  PRIORITY_RANK,
  type TaskOwnerRef,
  type TaskPartnerRef,
  type TaskRowData,
  type TaskView,
  taskView,
} from "./helpers";
import { DONE_PAGE_SIZE, type ResolvedTasksParams, type TasksParams, taskViews } from "./params";

export interface TasksPageData {
  params: ResolvedTasksParams;
  defaultScope: ResolvedTasksParams["scope"];
  userId: string;
  userName: string;
  isLead: boolean;
  team: TaskOwnerRef[];
  counts: Record<TaskView, number>;
  rows: TaskRowData[];
  /** Total rows in the view before pagination (Done is paginated). */
  total: number;
}

function sortRows(rows: TaskRowData[], view: TaskView, sort: ResolvedTasksParams["sort"]) {
  const byDue = (a: Task, b: Task) =>
    view === "done"
      ? (b.completedAt ?? "").localeCompare(a.completedAt ?? "")
      : a.dueDate.localeCompare(b.dueDate);
  return rows.sort((x, y) => {
    const a = x.task;
    const b = y.task;
    if (sort === "priority") {
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || byDue(a, b);
    }
    return byDue(a, b) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  });
}

export async function getTasksPageData(parsed: TasksParams): Promise<TasksPageData> {
  const [session, portfolio, repo] = await Promise.all([
    getSession(),
    getPortfolio(),
    getRepository(),
  ]);
  const defaultScope = session.isLead ? "team" : "mine";
  const scope = parsed.scope ?? defaultScope;
  const all = await repo.listTasks(scope === "mine" ? { ownerId: session.user.id } : undefined);

  const partners = new Map<string, TaskPartnerRef>(
    portfolio.partners.map((s) => [
      s.partner.id,
      {
        id: s.partner.id,
        name: s.partner.name,
        score: s.health.score,
        band: s.health.band,
        status: s.partner.status,
      },
    ]),
  );
  const team: TaskOwnerRef[] = session.team.map((m) => ({ id: m.id, name: m.name }));
  const owners = new Map(team.map((m) => [m.id, m]));

  const q = parsed.q.toLowerCase();
  const filtered = all.filter((t) => {
    if (parsed.priority !== "all" && t.priority !== parsed.priority) return false;
    if (parsed.source !== "all" && t.source !== parsed.source) return false;
    if (scope === "team" && parsed.owner !== "all" && t.ownerId !== parsed.owner) return false;
    if (q !== "") {
      const partner = t.partnerId ? partners.get(t.partnerId) : undefined;
      const hay = `${t.title} ${t.description ?? ""} ${partner?.name ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const counts: Record<TaskView, number> = {
    overdue: 0,
    today: 0,
    upcoming: 0,
    snoozed: 0,
    done: 0,
  };
  for (const t of filtered) counts[taskView(t, AS_OF)] += 1;

  const view: TaskView =
    parsed.view ??
    taskViews.find((v) => v !== "snoozed" && v !== "done" && counts[v] > 0) ??
    "today";

  const rows = sortRows(
    filtered
      .filter((t) => taskView(t, AS_OF) === view)
      .map((task): TaskRowData => {
        const partner = task.partnerId ? (partners.get(task.partnerId) ?? null) : null;
        return {
          task,
          title: displayTitle(task.title, partner?.name),
          partner,
          owner: owners.get(task.ownerId) ?? null,
        };
      }),
    view,
    parsed.sort,
  );

  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / DONE_PAGE_SIZE));
  const page = view === "done" ? Math.min(parsed.page, pageCount) : 1;
  const visible =
    view === "done" ? rows.slice((page - 1) * DONE_PAGE_SIZE, page * DONE_PAGE_SIZE) : rows;

  return {
    params: { ...parsed, scope, view, page },
    defaultScope,
    userId: session.user.id,
    userName: session.user.name,
    isLead: session.isLead,
    team,
    counts,
    rows: visible,
    total,
  };
}
