import "server-only";
import { unstable_rethrow } from "next/navigation";
import { AS_OF } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { getPortfolio } from "@/lib/portfolio";
import { getSession } from "@/lib/session";
import type { Task, TeamMember } from "@/lib/types";
import type { BellItem, ShellData, ShellMember } from "./types";

const toMember = (m: TeamMember): ShellMember => ({
  id: m.id,
  name: m.name,
  role: m.role,
  title: m.title,
});

/** Bell items for open tasks as of AS_OF: overdue, due today, and reminders that are due. */
export function bellItemsFor(
  tasks: Task[],
  partnerName: (id: string) => string | null,
): BellItem[] {
  const items: BellItem[] = [];
  for (const t of tasks) {
    if (t.status !== "open") continue;
    if (t.snoozedUntil !== null && t.snoozedUntil > AS_OF) continue;
    const base = {
      taskId: t.id,
      title: t.title,
      dueDate: t.dueDate,
      remindAt: t.remindAt,
      priority: t.priority,
      partnerId: t.partnerId,
      partnerName: t.partnerId ? partnerName(t.partnerId) : null,
    };
    if (t.dueDate < AS_OF) items.push({ ...base, kind: "overdue" });
    else if (t.dueDate === AS_OF) items.push({ ...base, kind: "due_today" });
    else if (t.remindAt !== null && t.remindAt.slice(0, 10) <= AS_OF)
      items.push({ ...base, kind: "reminder" });
  }
  const rank = { overdue: 0, due_today: 1, reminder: 2 } as const;
  const prio = { high: 0, med: 1, low: 2 } as const;
  return items.sort(
    (a, b) =>
      rank[a.kind] - rank[b.kind] ||
      a.dueDate.localeCompare(b.dueDate) ||
      prio[a.priority] - prio[b.priority],
  );
}

/** Everything the app shell needs, in one small payload. Null if the data layer is unavailable. */
export async function getShellData(): Promise<ShellData | null> {
  try {
    const [session, portfolio, repo] = await Promise.all([
      getSession(),
      getPortfolio(),
      getRepository(),
    ]);
    const tasks = await repo.listTasks({ ownerId: session.user.id, status: "open" });
    const names = new Map(portfolio.partners.map((s) => [s.partner.id, s.partner.name]));
    const bell = bellItemsFor(tasks, (id) => names.get(id) ?? null);
    const mine = session.isLead
      ? portfolio.partners
      : portfolio.partners.filter((s) => s.partner.ownerId === session.user.id);
    return {
      user: toMember(session.user),
      team: session.team.map(toMember),
      partners: portfolio.partners.map((s) => ({
        id: s.partner.id,
        name: s.partner.name,
        band: s.health.band,
        score: s.health.score,
        status: s.partner.status,
        ownerName: s.owner?.name ?? null,
      })),
      bell,
      myDayCount: bell.filter((b) => b.kind !== "reminder").length,
      alertCount: mine.reduce((sum, s) => sum + s.alerts.length, 0),
    };
  } catch (error) {
    // Let Next.js control flow through (dynamic-usage bailouts during prerender, redirects,
    // notFound); only real data-layer failures are logged.
    unstable_rethrow(error);
    console.error("[shell] data layer unavailable, rendering shell without data", error);
    return null;
  }
}
