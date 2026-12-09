import { CalendarArrowDown } from "lucide-react";
import type { Metadata } from "next";
import { route } from "@/components/shell/nav-config";
import { getTasksPageData } from "@/components/tasks/data";
import { NewTaskButton } from "@/components/tasks/new-task-button";
import {
  DONE_PAGE_SIZE,
  parseTasksParams,
  type RawSearchParams,
  tasksHref,
} from "@/components/tasks/params";
import { TasksFilters } from "@/components/tasks/tasks-filters";
import { TasksList } from "@/components/tasks/tasks-list";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { LinkTabs } from "@/components/ui/tabs";

export const metadata: Metadata = { title: "Tasks" };

const VIEW_LABEL = {
  overdue: "Overdue",
  today: "Today",
  upcoming: "Upcoming",
  snoozed: "Snoozed",
  done: "Done",
} as const;

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const data = await getTasksPageData(parseTasksParams(await searchParams));
  const { params, counts, defaultScope } = data;
  const href = (overrides: Parameters<typeof tasksHref>[1]) =>
    tasksHref(params, overrides, { scope: defaultScope });
  const filtered =
    params.priority !== "all" ||
    params.source !== "all" ||
    params.q !== "" ||
    (params.scope === "team" && params.owner !== "all");
  const open = counts.overdue + counts.today + counts.upcoming;
  const scopeText = params.scope === "mine" ? "your" : "the team's";

  return (
    <>
      <PageHeader
        title="Tasks"
        description={`${open} open across ${scopeText} accounts · ${counts.overdue} overdue · ${counts.today} due today. Complete, snooze or reprioritise in bulk; click a task to edit it.`}
        actions={
          <>
            <a
              href={`/api/calendar/${data.userId}.ics`}
              download
              className={buttonClass({ variant: "secondary" })}
              data-testid="export-ics"
            >
              <CalendarArrowDown aria-hidden="true" />
              Export .ics
            </a>
            <NewTaskButton />
          </>
        }
      />
      <TasksFilters
        params={params}
        defaultScope={defaultScope}
        team={data.team}
        countLabel={`${data.total} ${data.total === 1 ? "task" : "tasks"}`}
      />
      <LinkTabs
        aria-label="Task views"
        active={params.view}
        className="mb-4"
        items={(Object.keys(VIEW_LABEL) as (keyof typeof VIEW_LABEL)[]).map((v) => ({
          value: v,
          label: VIEW_LABEL[v],
          href: href({ view: v, page: 1 }),
          count: v === "done" ? undefined : counts[v],
        }))}
      />
      <div data-testid="tasks-view" data-view={params.view}>
        <TasksList
          rows={data.rows}
          view={params.view}
          team={data.team}
          showOwner={params.scope === "team"}
          canReassign={params.scope === "team" || data.isLead}
          filtered={filtered}
          clearFiltersHref={href({ priority: "all", source: "all", q: "", owner: "all", page: 1 })}
        />
        {params.view === "done" && data.total > DONE_PAGE_SIZE ? (
          <Pagination
            page={params.page}
            pageSize={DONE_PAGE_SIZE}
            total={data.total}
            itemLabel="completed tasks"
            hrefFor={(page) => route(href({ page }))}
          />
        ) : null}
      </div>
    </>
  );
}
