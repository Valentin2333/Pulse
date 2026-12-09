import { ArrowRight, Users } from "lucide-react";
import Link from "next/link";
import { route } from "@/components/shell/nav-config";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import type { MemberWorkload } from "@/lib/domain/types";
import { formatCurrencyCompact } from "@/lib/format";

/** Team lead only: one compact tile per AM with the numbers a lead scans first. */
export function TeamStrip({ team }: { team: (MemberWorkload & { name: string })[] }) {
  const overdue = team.reduce((n, m) => n + m.overdueTasks, 0);
  const atRisk = team.reduce((n, m) => n + m.atRiskAcv, 0);
  return (
    <Card aria-labelledby="team-strip-heading" data-testid="team-strip" className="mb-6">
      <CardHeader
        id="team-strip-heading"
        title="Your team today"
        icon={<Users />}
        description={`${overdue} overdue tasks across the team · ${formatCurrencyCompact(atRisk)} ACV at risk`}
        action={
          <Link
            href={route("/team")}
            className="focus-ring inline-flex items-center gap-1 rounded-sm font-medium text-accent-fg text-small hover:underline"
          >
            Team view
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        }
      />
      <ul className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2 sm:px-4 lg:grid-cols-5">
        {team.map((m) => (
          <li key={m.memberId}>
            <Link
              href={route("/team")}
              className="focus-ring flex min-w-0 items-center gap-2.5 rounded-lg border border-line-subtle px-3 py-2.5 transition-colors hover:border-line hover:bg-hover"
            >
              <Avatar name={m.name} size="md" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium text-fg text-small">{m.name}</span>
                <span className="tabular truncate text-caption text-fg-subtle">
                  <span className={cn(m.overdueTasks > 0 && "font-medium text-critical-fg")}>
                    {m.overdueTasks} overdue
                  </span>
                  {" · "}
                  {formatCurrencyCompact(m.atRiskAcv)} at risk
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
