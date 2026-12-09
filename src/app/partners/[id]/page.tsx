import { Archive, CalendarX2, Gauge, Percent, Users, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AccountActions } from "@/components/partner/account-actions";
import { type AccountClientData, AccountProvider } from "@/components/partner/account-context";
import { AccountHeader } from "@/components/partner/account-header";
import { renewalRisks } from "@/components/partner/account-model";
import {
  EscalationsCard,
  KeyPeople,
  NextSteps,
  RenewalSnapshot,
} from "@/components/partner/account-rail";
import { AccountTabs } from "@/components/partner/account-tabs";
import { buildActivity } from "@/components/partner/activity-events";
import { ActivityTab } from "@/components/partner/activity-tab";
import { buildChartData } from "@/components/partner/chart-data";
import { HealthScoreCard } from "@/components/partner/health-score-card";
import { RenewalTab } from "@/components/partner/renewal-tab";
import { AlertsPanel, SuggestionsPanel } from "@/components/partner/signal-panels";
import { StakeholdersTab } from "@/components/partner/stakeholders-tab";
import { TasksTab } from "@/components/partner/tasks-tab";
import { TrendsSection } from "@/components/partner/trends-section";
import { Callout } from "@/components/ui/callout";
import { Card } from "@/components/ui/card";
import { Delta } from "@/components/ui/delta";
import { EmptyState } from "@/components/ui/empty-state";
import { StatGrid, StatTile } from "@/components/ui/stat-tile";
import type { AlertRule } from "@/lib/analytics";
import { AS_OF } from "@/lib/as-of";
import {
  buildMergeContext,
  openAlertTask,
  playbookProgress,
  stakeholderGaps,
  suggestTemplate,
} from "@/lib/domain";
import type { EmailTemplateKey, MergeContext, PlaybookProgress } from "@/lib/domain/types";
import { formatCurrencyCompact, formatDate, formatNumber, formatPercent } from "@/lib/format";
import { getPartnerDetail, type PartnerDetail } from "@/lib/portfolio";
import { PartnerIdParamSchema } from "@/lib/schemas";
import { getSession } from "@/lib/session";

const TABS = ["overview", "activity", "stakeholders", "renewal", "tasks"] as const;
type Tab = (typeof TABS)[number];
const TEMPLATE_KEYS = [
  "renewal_kickoff",
  "qbr_invite",
  "risk_check_in",
  "escalation_update",
  "expansion_intro",
  "no_contact_follow_up",
  "renewal_proposal",
] as const satisfies readonly EmailTemplateKey[];

const SearchSchema = z.object({
  tab: z.enum(TABS).catch("overview"),
  action: z.enum(["log", "email"]).optional().catch(undefined),
  template: z.enum(TEMPLATE_KEYS).optional().catch(undefined),
});

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function load(params: Props["params"]) {
  const parsed = PartnerIdParamSchema.safeParse(await params);
  if (!parsed.success) return null;
  return getPartnerDetail(parsed.data.id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const detail = await load(params);
  return { title: detail?.summary.partner.name ?? "Partner not found" };
}

export default async function PartnerPage({ params, searchParams }: Props) {
  const [detail, search, session] = await Promise.all([
    load(params),
    searchParams.then((s) => SearchSchema.parse(s)),
    getSession(),
  ]);
  if (detail === null) notFound();

  const { summary, escalations, notes, contacts, tasks } = detail;
  const p = summary.partner;
  const churned = p.status === "churned";
  const renewal = summary.renewal;
  const tab: Tab = search.tab;

  const playbook = renewal ? playbookProgress(renewal, tasks, AS_OF, p.contractStart) : [];
  const gaps = churned ? [] : stakeholderGaps(contacts, AS_OF, p.tier);
  const openTasks = tasks.filter((t) => t.status === "open");

  const mergeContexts: Record<string, MergeContext> = {};
  for (const contact of [null, ...contacts]) {
    mergeContexts[contact?.id ?? "none"] = buildMergeContext({
      summary,
      contact,
      sender: session.user,
      renewal,
      today: AS_OF,
      escalations,
    });
  }

  const clientData: AccountClientData = {
    partnerId: p.id,
    partnerName: p.name,
    churned,
    contacts,
    team: session.team.map((m) => ({ id: m.id, name: m.name })),
    user: { id: session.user.id, name: session.user.name },
    mergeContexts,
    suggestedTemplate: suggestTemplate(summary, renewal),
  };

  const base = `/partners/${p.id}`;
  const tabs = [
    { value: "overview", label: "Overview", href: base },
    { value: "activity", label: "Activity", href: `${base}?tab=activity`, count: notes.length },
    {
      value: "stakeholders",
      label: "Stakeholders",
      href: `${base}?tab=stakeholders`,
      count: contacts.length,
    },
    {
      value: "renewal",
      label: "Renewal",
      href: `${base}?tab=renewal`,
      count: playbook.filter((s) => s.state === "overdue").length,
    },
    { value: "tasks", label: "Tasks", href: `${base}?tab=tasks`, count: openTasks.length },
  ];

  return (
    <AccountProvider
      data={clientData}
      initialAction={search.action}
      initialTemplate={search.template}
    >
      <AccountHeader summary={summary} actions={<AccountActions />} />

      <div
        className="sticky top-(--topbar-height,0px) z-10 -mx-4 mb-5 bg-canvas/90 px-4 backdrop-blur sm:-mx-6 sm:px-6 md:mb-6 lg:-mx-10 lg:px-10"
        data-testid="tabs"
      >
        <AccountTabs items={tabs} active={tab} />
      </div>

      {tab === "overview" ? (
        <Overview
          detail={detail}
          playbook={playbook}
          gapCount={gaps.length}
          coveredAlertRules={summary.alerts
            .filter((a) => openAlertTask(a, openTasks) !== undefined)
            .map((a) => a.rule)}
          churned={churned}
        />
      ) : null}

      {tab === "activity" ? (
        <div className="flex flex-col gap-4 md:gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_22rem]">
          <ActivityTab events={buildActivity(notes, escalations, tasks)} />
          <aside className="flex min-w-0 flex-col gap-4 md:gap-6" aria-label="Account context">
            <KeyPeople partnerId={p.id} contacts={contacts} gapCount={gaps.length} />
            <NextSteps partnerId={p.id} tasks={tasks} playbook={playbook} churned={churned} />
          </aside>
        </div>
      ) : null}

      {tab === "stakeholders" ? <StakeholdersTab gaps={gaps} /> : null}

      {tab === "renewal" ? (
        renewal === null ? (
          <EmptyState title="No renewal on record" icon={<CalendarX2 />}>
            This account has no renewal opportunity yet. It is created from the contract dates.
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-4">
            {churned ? (
              <Callout tone="neutral" title="Churned account" icon={<Archive />}>
                The contract ended on {formatDate(p.renewalDate)} and was not renewed. The renewal
                is shown for reference and can't be changed.
              </Callout>
            ) : null}
            <RenewalTab
              renewal={renewal}
              playbook={playbook}
              taskTitles={Object.fromEntries(tasks.map((t) => [t.id, t.title]))}
              openTaskIds={openTasks.map((t) => t.id)}
              risks={churned ? [] : renewalRisks(summary, escalations, gaps, playbook)}
              churned={churned}
            />
          </div>
        )
      ) : null}

      {tab === "tasks" ? <TasksTab partnerId={p.id} tasks={tasks} /> : null}
    </AccountProvider>
  );
}

function Overview({
  detail: d,
  playbook: pb,
  gapCount,
  coveredAlertRules,
  churned: isChurned,
}: {
  detail: PartnerDetail;
  playbook: PlaybookProgress[];
  gapCount: number;
  /** Alert rules that already have an open follow-up task. */
  coveredAlertRules: AlertRule[];
  churned: boolean;
}) {
  const s = d.summary;
  const chartData = buildChartData(d.metrics, AS_OF);
  const decline = s.health.components.find((c) => c.key === "declineRate")?.value ?? 0;
  const nrr = s.retention?.nrr ?? null;
  return (
    // Phones: one column in order of importance (display: contents + order interleaves the
    // rail). Desktop: main column + side rail.
    <div className="flex flex-col gap-4 md:gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
        <div className="order-1 lg:order-none">
          {isChurned ? (
            <Card className="p-4 sm:p-5" data-testid="churned-notice">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-neutral-soft text-fg-muted">
                  <Archive className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-fg text-h3">Churned on contract end</h2>
                  <p className="mt-1 text-fg-muted text-small">
                    The contract ended on {formatDate(s.partner.renewalDate)} and was not renewed,
                    so no health score, alerts or suggestions are computed. History is kept below
                    for reference.
                  </p>
                </div>
              </div>
            </Card>
          ) : (
            <HealthScoreCard health={s.health} />
          )}
        </div>

        {isChurned ? null : (
          <div className="order-2 lg:order-none">
            <AlertsPanel alerts={s.alerts} coveredRules={coveredAlertRules} />
          </div>
        )}

        {isChurned ? null : (
          <div className="order-4 lg:order-none">
            <StatGrid columns={4}>
              <StatTile
                label="Card spend · 30d"
                icon={<Wallet />}
                value={formatCurrencyCompact(s.spend.last30)}
                delta={s.spend.previous30 > 0 ? <Delta value={s.spend.change} size="xs" /> : null}
                hint={s.spend.previous30 > 0 ? "vs prev. 30d" : "no baseline"}
                data-testid="kpi-spend"
              />
              <StatTile
                label="Active cards"
                icon={<Users />}
                value={formatNumber(s.activeCards.last30)}
                delta={
                  s.activeCards.previous30 > 0 ? (
                    <Delta value={s.activeCards.change} size="xs" />
                  ) : null
                }
                hint="30d average"
                data-testid="kpi-cards"
              />
              <StatTile
                label="Decline rate · 30d"
                icon={<Percent />}
                value={formatPercent(decline)}
                hint={decline > 0.05 ? "above the 5% threshold" : "threshold 5%"}
                data-testid="kpi-decline"
              />
              <StatTile
                label="NRR · 12 months"
                icon={<Gauge />}
                value={nrr === null ? "New" : formatPercent(nrr, 0)}
                hint={nrr === null ? "not in last year's cohort" : "net revenue retention"}
                data-testid="kpi-nrr"
              />
            </StatGrid>
          </div>
        )}

        <div className="order-5 lg:order-none">
          <TrendsSection data={chartData} />
        </div>
      </div>

      <aside
        aria-label="Account context"
        className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6"
      >
        <div className="order-3 lg:order-none">
          <NextSteps partnerId={s.partner.id} tasks={d.tasks} playbook={pb} churned={isChurned} />
        </div>
        {s.renewal && !isChurned ? (
          <div className="order-6 lg:order-none">
            <RenewalSnapshot partnerId={s.partner.id} renewal={s.renewal} playbook={pb} />
          </div>
        ) : null}
        {isChurned ? null : (
          <div className="order-7 lg:order-none">
            <SuggestionsPanel suggestions={s.suggestions} suppressed={s.health.band === "red"} />
          </div>
        )}
        <div className="order-8 lg:order-none">
          <KeyPeople partnerId={s.partner.id} contacts={d.contacts} gapCount={gapCount} />
        </div>
        <div className="order-9 lg:order-none">
          <EscalationsCard escalations={d.escalations} />
        </div>
      </aside>
    </div>
  );
}
