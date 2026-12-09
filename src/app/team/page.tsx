import { Briefcase, CalendarClock, ListChecks, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { toRenewalItem } from "@/components/renewals/items";
import { type AttentionItem, AttentionList } from "@/components/team/attention-list";
import { WorkloadChart } from "@/components/team/workload-chart";
import { type WorkloadRow, WorkloadTable } from "@/components/team/workload-table";
import { Card, CardHeader, CardSection } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { StatGrid, StatTile } from "@/components/ui/stat-tile";
import { AS_OF, addDays } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { isAtRisk, teamWorkload } from "@/lib/domain/workload";
import { formatCurrencyCompact, formatPercent } from "@/lib/format";
import { getPortfolio } from "@/lib/portfolio";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Team" };

/** The attention list looks this far ahead. */
const ATTENTION_DAYS = 120;
const ATTENTION_LIMIT = 10;

export default async function TeamPage() {
  const [portfolio, session, repo] = await Promise.all([
    getPortfolio(),
    getSession(),
    getRepository(),
  ]);
  const tasks = await repo.listTasks();
  const ams = session.team.filter((m) => m.role === "am");
  const workloads = teamWorkload(ams, portfolio.partners, tasks, portfolio.renewals, AS_OF);
  const rows: WorkloadRow[] = ams.flatMap((member) => {
    const workload = workloads.find((w) => w.memberId === member.id);
    return workload ? [{ member, workload, href: `/partners?owner=${member.id}&scope=all` }] : [];
  });

  const total = (pick: (r: WorkloadRow) => number) => rows.reduce((n, r) => n + pick(r), 0);
  const book = total((r) => r.workload.bookAcv);
  const atRisk = total((r) => r.workload.atRiskAcv);
  const overdue = total((r) => r.workload.overdueTasks);
  const openTasks = total((r) => r.workload.openTasks);
  const renewals = total((r) => r.workload.renewals90d);
  const renewalsAcv = total((r) => r.workload.renewals90dAcv);

  const summaryBy = new Map(portfolio.partners.map((s) => [s.partner.id, s]));
  const end = addDays(AS_OF, ATTENTION_DAYS);
  const attention: AttentionItem[] = portfolio.renewals
    .flatMap((r) => {
      const s = summaryBy.get(r.partnerId);
      if (
        s === undefined ||
        s.partner.status === "churned" ||
        r.stage === "closed_won" ||
        r.stage === "closed_lost" ||
        r.renewalDate < AS_OF ||
        r.renewalDate > end ||
        !isAtRisk(s, r)
      ) {
        return [];
      }
      const reasons = [
        s.health.band === "red" ? "Red health" : null,
        s.risk === "high" ? "High risk" : null,
        s.alerts.length > 0
          ? `${s.alerts.length} ${s.alerts.length === 1 ? "alert" : "alerts"}`
          : null,
      ].filter((x): x is string => x !== null);
      return [{ item: toRenewalItem(r, s, tasks, AS_OF), reasons }];
    })
    .sort((a, b) => b.item.currentAcv - a.item.currentAcv || a.item.daysLeft - b.item.daysLeft)
    .slice(0, ATTENTION_LIMIT);
  const attentionAcv = attention.reduce((n, a) => n + a.item.currentAcv, 0);

  const attentionCard = (
    <Card
      aria-labelledby="attention-heading"
      className={session.isLead ? "border-accent-line" : undefined}
    >
      <CardHeader
        id="attention-heading"
        title="At-risk renewals"
        description={`Top ${ATTENTION_LIMIT} by ACV, next ${ATTENTION_DAYS} days · ${formatCurrencyCompact(attentionAcv)} exposed`}
        icon={<ShieldAlert />}
        divider
      />
      <AttentionList items={attention} />
    </Card>
  );

  const chartCard = (
    <Card aria-labelledby="chart-heading">
      <CardHeader
        id="chart-heading"
        title="Book vs at-risk ACV"
        description="At risk = red health, high risk or forecast at risk"
      />
      <CardSection>
        <WorkloadChart
          data={rows.map((r) => ({
            name: r.member.name.split(" ")[0] ?? r.member.name,
            bookAcv: r.workload.bookAcv,
            atRiskAcv: r.workload.atRiskAcv,
          }))}
        />
      </CardSection>
    </Card>
  );

  return (
    <>
      <PageHeader
        title="Team"
        description={
          session.isLead
            ? `Your team of ${ams.length} account managers: book, risk and workload as of today. Open an AM to see their accounts.`
            : `Book and workload across the ${ams.length} account managers. Your row is highlighted.`
        }
      />

      <StatGrid columns={4} className="mb-6">
        <StatTile
          data-testid="kpi-team-book"
          label="Team book ACV"
          icon={<Briefcase />}
          value={formatCurrencyCompact(book)}
          hint={`${total((r) => r.workload.accounts)} live accounts`}
        />
        <StatTile
          data-testid="kpi-team-at-risk"
          label="At-risk ACV"
          icon={<ShieldAlert />}
          value={formatCurrencyCompact(atRisk)}
          hint={`${book === 0 ? "0%" : formatPercent(atRisk / book, 0)} of book`}
        />
        <StatTile
          data-testid="kpi-team-renewals"
          label="Renewals · 90d"
          icon={<CalendarClock />}
          value={renewals}
          hint={`${formatCurrencyCompact(renewalsAcv)} ACV`}
          href="/renewals?scope=all"
        />
        <StatTile
          data-testid="kpi-team-overdue"
          label="Overdue tasks"
          icon={<ListChecks />}
          value={overdue}
          unit={`/ ${openTasks} open`}
          hint={overdue === 0 ? "Nothing overdue" : "Across the team"}
        />
      </StatGrid>

      {session.isLead ? (
        <div className="mb-8 grid items-start gap-6 xl:grid-cols-2">
          {attentionCard}
          {chartCard}
        </div>
      ) : null}

      <section aria-labelledby="workload-heading" className="mb-8">
        <SectionHeader
          id="workload-heading"
          title="Workload by account manager"
          description="Select an account manager to open their book."
        />
        <WorkloadTable rows={rows} currentUserId={session.user.id} />
      </section>

      {session.isLead ? null : (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          {chartCard}
          {attentionCard}
        </div>
      )}
    </>
  );
}
