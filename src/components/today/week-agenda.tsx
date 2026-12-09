import { CalendarDays, CalendarRange, CircleDot, Workflow } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { route } from "@/components/shell/nav-config";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { AS_OF } from "@/lib/as-of";
import { weekdayShort } from "../tasks/helpers";
import type { AgendaEntry, AgendaKind } from "./data";

const KIND_ICON: Record<AgendaKind, ReactNode> = {
  task: <CircleDot />,
  renewal: <CalendarRange />,
  milestone: <Workflow />,
};
const KIND_CLASS: Record<AgendaKind, string> = {
  task: "text-fg-subtle",
  renewal: "text-critical-fg",
  milestone: "text-accent-fg",
};
const KIND_LABEL: Record<AgendaKind, string> = {
  task: "Task",
  renewal: "Renewal",
  milestone: "Playbook milestone",
};

const MAX_PER_DAY = 4;

export function WeekAgenda({ days }: { days: { date: string; entries: AgendaEntry[] }[] }) {
  const total = days.reduce((n, d) => n + d.entries.length, 0);
  const busy = days.filter((d) => d.entries.length > 0);
  return (
    <Card aria-labelledby="week-heading" data-testid="week-agenda">
      <CardHeader
        id="week-heading"
        title="This week"
        icon={<CalendarDays />}
        description={`${total} ${total === 1 ? "item" : "items"} in the next 7 days`}
      />
      <div className="px-4 pt-3 pb-4 sm:px-5">
        {busy.length === 0 ? (
          <p className="rounded-lg bg-sunken px-3 py-4 text-center text-fg-muted text-small">
            Nothing scheduled this week. A good time to book QBRs.
          </p>
        ) : (
          <ol className="flex flex-col gap-3.5">
            {busy.map((day) => {
              const shown = day.entries.slice(0, MAX_PER_DAY);
              const more = day.entries.length - shown.length;
              const isToday = day.date === AS_OF;
              return (
                <li key={day.date} data-testid="agenda-day">
                  <p
                    className={cn(
                      "mb-1.5 flex items-baseline gap-1.5 font-medium text-caption",
                      isToday ? "text-accent-fg" : "text-fg-subtle",
                    )}
                  >
                    <span className="uppercase tracking-wide">
                      {isToday ? "Today" : weekdayShort(day.date).split(" ")[0]}
                    </span>
                    <span className="font-normal">
                      {weekdayShort(day.date).split(" ").slice(1).join(" ")}
                    </span>
                  </p>
                  <ul className="flex flex-col gap-1.5 border-line border-l pl-3">
                    {shown.map((e) => (
                      <li key={e.id} className="flex min-w-0 items-start gap-2 text-small">
                        <span
                          className={cn(
                            "mt-[3px] flex shrink-0 [&_svg]:size-3.5",
                            KIND_CLASS[e.kind],
                          )}
                          role="img"
                          aria-label={KIND_LABEL[e.kind]}
                        >
                          {KIND_ICON[e.kind]}
                        </span>
                        <span className="min-w-0 leading-5">
                          <span className="text-fg">
                            {e.kind === "renewal" && e.partner
                              ? `${e.partner.name} renews`
                              : e.title}
                          </span>
                          {e.partner && e.kind !== "renewal" ? (
                            <>
                              {" "}
                              <Link
                                href={route(`/partners/${e.partner.id}`)}
                                className="focus-ring rounded-sm text-fg-subtle hover:text-fg hover:underline"
                              >
                                · {e.partner.name}
                              </Link>
                            </>
                          ) : null}
                          {e.kind === "renewal" && e.partner ? (
                            <>
                              {" "}
                              <Link
                                href={route(`/partners/${e.partner.id}`)}
                                className="focus-ring rounded-sm text-fg-subtle capitalize hover:text-fg hover:underline"
                              >
                                · {e.detail}
                              </Link>
                            </>
                          ) : null}
                        </span>
                      </li>
                    ))}
                    {more > 0 ? (
                      <li className="text-caption text-fg-subtle">+{more} more</li>
                    ) : null}
                  </ul>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <CardFooter>
        <Link
          href={route("/tasks?view=upcoming")}
          className="focus-ring rounded-sm font-medium text-accent-fg hover:underline"
        >
          All upcoming tasks
        </Link>
        <Link
          href={route("/renewals")}
          className="focus-ring rounded-sm text-fg-muted hover:text-fg hover:underline"
        >
          Renewals
        </Link>
      </CardFooter>
    </Card>
  );
}
