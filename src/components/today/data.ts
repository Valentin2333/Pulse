import "server-only";
import type { HealthScore } from "@/lib/analytics";
import { AS_OF, addDays } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import {
  buildDailyQueue,
  isAtRisk,
  type MemberWorkload,
  type PlaybookProgress,
  playbookProgress,
  type QueueItem,
  teamWorkload,
} from "@/lib/domain";
import { getPortfolio } from "@/lib/portfolio";
import { getSession } from "@/lib/session";
import type { Task, TeamMember } from "@/lib/types";
import { displayTitle, isSnoozed, type TaskPartnerRef } from "../tasks/helpers";

/** Queue sections, in display order. */
export type QueueGroup = "now" | "today" | "soon";

export interface QueueEntry {
  item: QueueItem;
  group: QueueGroup;
  /** Title without a redundant " · <Partner>" suffix. */
  title: string;
  partner: TaskPartnerRef | null;
  task: Pick<Task, "id" | "title" | "snoozedUntil" | "priority" | "source" | "playbookKey"> | null;
  /** Prefill for "Create task" on alert / milestone items. */
  suggestedTaskTitle: string | null;
}

export type AgendaKind = "task" | "renewal" | "milestone";

export interface AgendaEntry {
  id: string;
  kind: AgendaKind;
  date: string;
  title: string;
  partner: TaskPartnerRef | null;
  /** e.g. "High priority", "$420K ACV · Proposal". */
  detail: string | null;
  overdueTask?: boolean;
}

export interface BookKpis {
  accounts: number;
  bookAcv: number;
  atRiskAcv: number;
  atRiskAccounts: number;
  renewals90d: number;
  renewals90dAcv: number;
}

export interface MyDayData {
  user: TeamMember;
  isLead: boolean;
  queue: QueueEntry[];
  counts: { overdue: number; dueToday: number; renewals30d: number; alerts: number };
  agenda: { date: string; entries: AgendaEntry[] }[];
  book: BookKpis;
  /** Team lead only: per-AM workload. */
  team: (MemberWorkload & { name: string })[] | null;
}

const AGENDA_DAYS = 7;

function groupFor(item: QueueItem, today: string): QueueGroup {
  if (item.kind === "task_overdue" || item.kind === "alert") return "now";
  if (item.dueDate !== null && item.dueDate < today) return "now";
  if (item.kind === "renewal_milestone" && item.dueDate !== null && item.dueDate > today)
    return "soon";
  return "today";
}

export async function getMyDayData(): Promise<MyDayData> {
  const [session, portfolio, repo] = await Promise.all([
    getSession(),
    getPortfolio(),
    getRepository(),
  ]);
  const { user, isLead } = session;
  const allTasks = await repo.listTasks();
  const myTasks = allTasks.filter((t) => t.ownerId === user.id);

  const summaries = portfolio.partners;
  const mine = summaries.filter(
    (s) => s.partner.ownerId === user.id && s.partner.status !== "churned",
  );
  const partnerRef = new Map<string, TaskPartnerRef>(
    summaries.map((s) => [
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
  const ref = (id: string | null) => (id === null ? null : (partnerRef.get(id) ?? null));

  // Playbook progress for renewals on my accounts (tasks of any owner count toward a step).
  const playbook = new Map<string, PlaybookProgress[]>();
  for (const s of mine) {
    if (s.renewal === null) continue;
    const tasks = allTasks.filter((t) => t.partnerId === s.partner.id);
    playbook.set(s.partner.id, playbookProgress(s.renewal, tasks, AS_OF, s.partner.contractStart));
  }
  const health = new Map<string, HealthScore>(summaries.map((s) => [s.partner.id, s.health]));

  const raw = buildDailyQueue({
    today: AS_OF,
    tasks: myTasks,
    alerts: mine.flatMap((s) => s.alerts),
    partners: summaries.map((s) => s.partner),
    renewals: portfolio.renewals,
    playbook,
    health,
  });

  // A milestone counts as covered once an open task with its prefilled title exists
  // (manual tasks can't carry a playbookKey yet).
  const openTitles = new Set(
    allTasks.filter((t) => t.status === "open").map((t) => `${t.partnerId}|${t.title}`),
  );
  const taskById = new Map(myTasks.map((t) => [t.id, t]));

  const queue: QueueEntry[] = [];
  for (const item of raw) {
    if (item.kind === "renewal_milestone" && openTitles.has(`${item.partnerId}|${item.title}`))
      continue;
    const partner = ref(item.partnerId);
    const task = item.taskId ? (taskById.get(item.taskId) ?? null) : null;
    const alertTitle =
      item.kind === "alert" && partner
        ? `Follow up: ${displayTitle(item.title, partner.name)}`
        : null;
    queue.push({
      item,
      group: groupFor(item, AS_OF),
      title: displayTitle(item.title, partner?.name),
      partner,
      task: task
        ? {
            id: task.id,
            title: task.title,
            snoozedUntil: task.snoozedUntil,
            priority: task.priority,
            source: task.source,
            playbookKey: task.playbookKey,
          }
        : null,
      suggestedTaskTitle:
        item.kind === "renewal_milestone" ? item.title : item.kind === "alert" ? alertTitle : null,
    });
  }

  // Summary counts.
  const openMine = myTasks.filter((t) => t.status === "open" && !isSnoozed(t, AS_OF));
  const in30 = addDays(AS_OF, 30);
  const renewals30d = (
    isLead ? summaries.filter((x) => x.partner.status !== "churned") : mine
  ).filter(
    (s) =>
      s.renewal !== null &&
      s.renewal.renewalDate >= AS_OF &&
      s.renewal.renewalDate <= in30 &&
      s.renewal.stage !== "closed_won" &&
      s.renewal.stage !== "closed_lost",
  ).length;

  // This week agenda: next 7 days (today included).
  const horizon = addDays(AS_OF, AGENDA_DAYS - 1);
  const agendaEntries: AgendaEntry[] = [];
  for (const t of openMine) {
    if (t.dueDate < AS_OF || t.dueDate > horizon) continue;
    const partner = ref(t.partnerId);
    agendaEntries.push({
      id: `task:${t.id}`,
      kind: "task",
      date: t.dueDate,
      title: displayTitle(t.title, partner?.name),
      partner,
      detail: t.priority === "high" ? "High priority" : null,
    });
  }
  for (const s of isLead ? summaries.filter((x) => x.partner.status !== "churned") : mine) {
    const r = s.renewal;
    if (r === null || r.renewalDate < AS_OF || r.renewalDate > horizon) continue;
    if (r.stage === "closed_won" || r.stage === "closed_lost") continue;
    agendaEntries.push({
      id: `renewal:${r.id}`,
      kind: "renewal",
      date: r.renewalDate,
      title: "Renewal date",
      partner: ref(s.partner.id),
      detail: `${r.stage.replace("_", " ")} · ${r.forecast.replace("_", " ")}`,
    });
  }
  for (const [partnerId, steps] of playbook) {
    for (const p of steps) {
      if (p.taskId !== null || p.state !== "upcoming") continue;
      if (p.dueDate < AS_OF || p.dueDate > horizon) continue;
      const partner = ref(partnerId);
      agendaEntries.push({
        id: `milestone:${partnerId}:${p.step.key}`,
        kind: "milestone",
        date: p.dueDate,
        title: p.step.title,
        partner,
        detail: `${p.step.key} milestone`,
      });
    }
  }
  const kindRank: Record<AgendaKind, number> = { renewal: 0, milestone: 1, task: 2 };
  const agenda = Array.from({ length: AGENDA_DAYS }, (_, i) => addDays(AS_OF, i)).map((date) => ({
    date,
    entries: agendaEntries
      .filter((e) => e.date === date)
      .sort((a, b) => kindRank[a.kind] - kindRank[b.kind] || a.title.localeCompare(b.title)),
  }));

  // My book (lead: whole book).
  const book90 = addDays(AS_OF, 90);
  const bookSet = isLead ? summaries.filter((s) => s.partner.status !== "churned") : mine;
  const book: BookKpis = {
    accounts: bookSet.length,
    bookAcv: 0,
    atRiskAcv: 0,
    atRiskAccounts: 0,
    renewals90d: 0,
    renewals90dAcv: 0,
  };
  for (const s of bookSet) {
    book.bookAcv += s.partner.annualContractValue;
    if (isAtRisk(s, s.renewal)) {
      book.atRiskAcv += s.partner.annualContractValue;
      book.atRiskAccounts += 1;
    }
    const r = s.renewal;
    if (
      r !== null &&
      r.renewalDate >= AS_OF &&
      r.renewalDate <= book90 &&
      r.stage !== "closed_won" &&
      r.stage !== "closed_lost"
    ) {
      book.renewals90d += 1;
      book.renewals90dAcv += r.currentAcv;
    }
  }

  const team = isLead
    ? teamWorkload(
        session.team.filter((m) => m.role === "am"),
        summaries,
        allTasks,
        portfolio.renewals,
        AS_OF,
      ).map((w) => ({ ...w, name: session.team.find((m) => m.id === w.memberId)?.name ?? "—" }))
    : null;

  return {
    user,
    isLead,
    queue,
    counts: {
      overdue: openMine.filter((t) => t.dueDate < AS_OF).length,
      dueToday: openMine.filter((t) => t.dueDate === AS_OF).length,
      renewals30d,
      alerts: queue.filter((q) => q.item.kind === "alert").length,
    },
    agenda,
    book,
    team,
  };
}
