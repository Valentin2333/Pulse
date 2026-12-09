import { ListChecks } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { route } from "@/components/shell/nav-config";
import { NewTaskButton } from "@/components/tasks/new-task-button";
import { BookKpiCard } from "@/components/today/book-kpis";
import { CalendarSubscribe } from "@/components/today/calendar-subscribe";
import { getMyDayData } from "@/components/today/data";
import { PriorityQueue } from "@/components/today/priority-queue";
import { QuickAdd } from "@/components/today/quick-add";
import { TeamStrip } from "@/components/today/team-strip";
import { WeekAgenda } from "@/components/today/week-agenda";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { AS_OF } from "@/lib/as-of";

export const metadata: Metadata = { title: "My Day" };

const LONG_DATE = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export default async function MyDayPage() {
  const data = await getMyDayData();
  const firstName = data.user.name.split(" ")[0] ?? data.user.name;
  const { overdue, dueToday, renewals30d } = data.counts;

  const summary = [
    { text: plural(overdue, "overdue", "overdue"), urgent: overdue > 0 },
    { text: `${dueToday} due today`, urgent: false },
    { text: plural(renewals30d, "renewal in 30 days", "renewals in 30 days"), urgent: false },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="font-medium text-fg-subtle text-small" data-testid="today-date">
            {LONG_DATE.format(new Date(`${AS_OF}T00:00:00Z`))}
          </span>
        }
        title={`Good morning, ${firstName}`}
        description={
          <span data-testid="today-summary">
            {summary.map((s, i) => (
              <span key={s.text}>
                {i > 0 ? <span aria-hidden="true"> · </span> : null}
                <span className={cn(s.urgent && "font-medium text-critical-fg")}>{s.text}</span>
              </span>
            ))}
          </span>
        }
        actions={
          <>
            <Link href={route("/tasks")} className={buttonClass({ variant: "secondary" })}>
              <ListChecks aria-hidden="true" />
              All tasks
            </Link>
            <NewTaskButton />
          </>
        }
      />

      {data.team ? <TeamStrip team={data.team} /> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="queue-heading" className="min-w-0">
          <SectionHeader
            id="queue-heading"
            title="Priority queue"
            count={data.queue.length}
            description="Ranked by urgency, account tier, ACV and health. Each item says why it is here."
          />
          <PriorityQueue entries={data.queue} />
        </section>
        <aside aria-label="Planning" className="flex min-w-0 flex-col gap-4">
          <WeekAgenda days={data.agenda} />
          <QuickAdd />
          <BookKpiCard book={data.book} isLead={data.isLead} />
          <CalendarSubscribe userId={data.user.id} />
        </aside>
      </div>
    </>
  );
}
