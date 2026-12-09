import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/components/ui/cn";
import { Progress } from "@/components/ui/progress";
import {
  DataCardList,
  RowLink,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { MemberWorkload } from "@/lib/domain/types";
import { formatCurrencyCompact, formatPercent } from "@/lib/format";
import type { TeamMember } from "@/lib/types";

export interface WorkloadRow {
  member: TeamMember;
  workload: MemberWorkload;
  href: string;
}

function Meter({
  value,
  max,
  label,
  display,
  tone = "accent",
  align = "end",
}: {
  value: number;
  max: number;
  label: string;
  display: string;
  tone?: "accent" | "critical" | "warning";
  align?: "start" | "end";
}) {
  return (
    <div
      className={cn("flex min-w-24 flex-col gap-1", align === "end" ? "items-end" : "items-start")}
    >
      <span className="tabular text-fg">{display}</span>
      <Progress
        value={value}
        max={max}
        tone={tone}
        size="xs"
        aria-label={label}
        valueText={display}
        className="w-full max-w-28"
      />
    </div>
  );
}

function sum(rows: WorkloadRow[], key: keyof MemberWorkload): number {
  return rows.reduce((n, r) => {
    const v = r.workload[key];
    return typeof v === "number" ? n + v : n;
  }, 0);
}

/** Per-AM book and workload with bar-in-cell meters and a team total row. */
export function WorkloadTable({
  rows,
  currentUserId,
}: {
  rows: WorkloadRow[];
  currentUserId: string;
}) {
  const max = (key: keyof MemberWorkload) =>
    Math.max(
      1,
      ...rows.map((r) => {
        const v = r.workload[key];
        return typeof v === "number" ? v : 0;
      }),
    );
  const maxBook = max("bookAcv");
  const maxTasks = max("openTasks");
  const totalBook = sum(rows, "bookAcv");
  const totalRisk = sum(rows, "atRiskAcv");

  return (
    <>
      <Table
        className="hidden md:block"
        aria-label="Workload by account manager"
        data-testid="workload-table"
        stickyHeader={false}
      >
        <TableHeader>
          <tr>
            <TableHead>Account manager</TableHead>
            <TableHead numeric>Accounts</TableHead>
            <TableHead numeric>Book ACV</TableHead>
            <TableHead numeric>At-risk ACV</TableHead>
            <TableHead numeric className="hidden lg:table-cell">
              Red
            </TableHead>
            <TableHead numeric>Open tasks</TableHead>
            <TableHead numeric>Renewals · 90d</TableHead>
            <TableHead numeric className="hidden lg:table-cell">
              Alerts
            </TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {rows.map(({ member, workload: w, href }) => (
            <TableRow
              key={member.id}
              interactive
              selected={member.id === currentUserId}
              data-testid="workload-row"
              data-member-id={member.id}
            >
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar name={member.name} size="md" />
                  <div className="min-w-0">
                    <RowLink href={href} className="block truncate">
                      {member.name}
                      {member.id === currentUserId ? (
                        <span className="font-normal text-fg-subtle"> (you)</span>
                      ) : null}
                    </RowLink>
                    <p className="truncate text-caption text-fg-subtle">
                      {member.region} · {member.title.split(",")[0]}
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell numeric>{w.accounts}</TableCell>
              <TableCell numeric>
                <Meter
                  value={w.bookAcv}
                  max={maxBook}
                  label={`${member.name} book ACV`}
                  display={formatCurrencyCompact(w.bookAcv)}
                />
              </TableCell>
              <TableCell numeric>
                <div className="flex flex-col items-end gap-1">
                  <span className="tabular text-fg">
                    {formatCurrencyCompact(w.atRiskAcv)}
                    <span className="ml-1 text-caption text-fg-subtle">
                      {w.bookAcv === 0 ? "" : formatPercent(w.atRiskAcv / w.bookAcv, 0)}
                    </span>
                  </span>
                  <Progress
                    value={w.atRiskAcv}
                    max={maxBook}
                    tone="critical"
                    size="xs"
                    aria-label={`${member.name} at-risk ACV`}
                    valueText={formatCurrencyCompact(w.atRiskAcv)}
                    className="w-full max-w-28"
                  />
                </div>
              </TableCell>
              <TableCell
                numeric
                className={cn(
                  "hidden lg:table-cell",
                  w.redAccounts > 0 && "font-medium text-critical-fg",
                )}
              >
                {w.redAccounts}
              </TableCell>
              <TableCell numeric>
                <div className="flex flex-col items-end gap-1">
                  <span className="tabular whitespace-nowrap text-fg">
                    {w.openTasks}
                    {w.overdueTasks > 0 ? (
                      <span className="ml-1 text-caption font-medium text-critical-fg">
                        {w.overdueTasks} late
                      </span>
                    ) : null}
                  </span>
                  <Progress
                    value={w.openTasks}
                    max={maxTasks}
                    tone={w.overdueTasks > 0 ? "warning" : "accent"}
                    size="xs"
                    aria-label={`${member.name} open tasks`}
                    valueText={`${w.openTasks} open, ${w.overdueTasks} overdue`}
                    className="w-full max-w-28"
                  />
                </div>
              </TableCell>
              <TableCell numeric>
                <span className="flex flex-col items-end">
                  <span className="tabular">{w.renewals90d}</span>
                  <span className="tabular text-caption text-fg-subtle">
                    {formatCurrencyCompact(w.renewals90dAcv)}
                  </span>
                </span>
              </TableCell>
              <TableCell numeric className="hidden lg:table-cell">
                {w.activeAlerts}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <tfoot>
          <tr className="[&>td]:border-line [&>td]:border-t [&>td]:border-b-0 [&>td]:bg-sunken/60 [&>td]:font-medium">
            <TableCell>Team total</TableCell>
            <TableCell numeric>{sum(rows, "accounts")}</TableCell>
            <TableCell numeric>{formatCurrencyCompact(totalBook)}</TableCell>
            <TableCell numeric>
              {formatCurrencyCompact(totalRisk)}
              <span className="ml-1 font-normal text-caption text-fg-subtle">
                {totalBook === 0 ? "" : formatPercent(totalRisk / totalBook, 0)}
              </span>
            </TableCell>
            <TableCell numeric className="hidden lg:table-cell">
              {sum(rows, "redAccounts")}
            </TableCell>
            <TableCell numeric>
              {sum(rows, "openTasks")}
              <span className="ml-1 font-normal text-caption text-fg-subtle">
                {sum(rows, "overdueTasks")} late
              </span>
            </TableCell>
            <TableCell numeric>
              {sum(rows, "renewals90d")}
              <span className="ml-1 font-normal text-caption text-fg-subtle">
                {formatCurrencyCompact(sum(rows, "renewals90dAcv"))}
              </span>
            </TableCell>
            <TableCell numeric className="hidden lg:table-cell">
              {sum(rows, "activeAlerts")}
            </TableCell>
          </tr>
        </tfoot>
      </Table>

      <DataCardList className="md:hidden" aria-label="Workload by account manager">
        {rows.map(({ member, workload: w, href }) => (
          <li
            key={member.id}
            data-testid="workload-row"
            data-member-id={member.id}
            className={cn(
              "relative px-4 py-3.5 active:bg-hover",
              member.id === currentUserId && "bg-accent-soft/60",
            )}
          >
            <div className="flex items-center gap-3">
              <Avatar name={member.name} size="md" />
              <div className="min-w-0 flex-1">
                <RowLink href={href} className="block truncate">
                  {member.name}
                </RowLink>
                <p className="truncate text-caption text-fg-subtle">
                  {w.accounts} accounts · {member.region}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
              <Meter
                value={w.bookAcv}
                max={maxBook}
                align="start"
                label="Book ACV"
                display={`Book ${formatCurrencyCompact(w.bookAcv)}`}
              />
              <Meter
                value={w.atRiskAcv}
                max={maxBook}
                align="start"
                label="At-risk ACV"
                tone="critical"
                display={`At risk ${formatCurrencyCompact(w.atRiskAcv)}`}
              />
            </div>
            <dl className="mt-2.5 grid grid-cols-3 gap-x-3 text-small">
              <div>
                <dt className="text-caption text-fg-subtle">Tasks</dt>
                <dd className="tabular">
                  {w.openTasks}
                  {w.overdueTasks > 0 ? (
                    <span className="text-critical-fg"> · {w.overdueTasks} late</span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-caption text-fg-subtle">Renewals 90d</dt>
                <dd className="tabular">
                  {w.renewals90d} · {formatCurrencyCompact(w.renewals90dAcv)}
                </dd>
              </div>
              <div>
                <dt className="text-caption text-fg-subtle">Alerts · red</dt>
                <dd className="tabular">
                  {w.activeAlerts} · {w.redAccounts}
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </DataCardList>
    </>
  );
}
