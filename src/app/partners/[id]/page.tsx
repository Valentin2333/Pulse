import { Archive } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddNoteForm } from "@/components/partner/add-note-form";
import { buildChartData } from "@/components/partner/chart-data";
import { HealthScoreCard } from "@/components/partner/health-score-card";
import { MonthlyTable } from "@/components/partner/monthly-table";
import { NotesLog } from "@/components/partner/notes-log";
import { PartnerCharts } from "@/components/partner/partner-charts";
import { PartnerHeader } from "@/components/partner/partner-header";
import {
  ActiveAlerts,
  EscalationTimeline,
  ExpansionSuggestions,
} from "@/components/partner/side-sections";
import { Card, CardHeader } from "@/components/ui/card";
import { AS_OF } from "@/lib/as-of";
import { readEnv } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { getPartnerDetail } from "@/lib/portfolio";
import { PartnerIdParamSchema } from "@/lib/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ id: string }> };

async function load(params: Props["params"]) {
  const parsed = PartnerIdParamSchema.safeParse(await params);
  if (!parsed.success) return null;
  return getPartnerDetail(parsed.data.id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const detail = await load(params);
  return { title: detail?.summary.partner.name ?? "Partner not found" };
}

async function needsSignIn(): Promise<boolean> {
  if (readEnv().dataSource !== "supabase") return false;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user === null;
}

export default async function PartnerPage({ params }: Props) {
  const detail = await load(params);
  if (detail === null) notFound();

  const { summary, metrics, escalations, notes } = detail;
  const p = summary.partner;
  const churned = p.status === "churned";
  const chartData = buildChartData(metrics, AS_OF);
  const signInRequired = await needsSignIn();

  return (
    <>
      <PartnerHeader summary={summary} />

      {/*
        One column on phones/tablets (in reading order of importance), main + side rail from lg.
        On small screens the two column wrappers use `display: contents` so `order` can interleave
        the rail cards (alerts first) between the main sections.
      */}
      <div className="flex flex-col gap-4 md:gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          <div className="order-1 lg:order-none">
            {churned ? (
              <Card className="p-4 sm:p-5" data-testid="churned-notice">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-neutral-soft text-fg-muted">
                    <Archive className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-semibold text-fg text-sm">Churned on contract end</h2>
                    <p className="mt-1 text-fg-muted text-sm">
                      The contract ended on {formatDate(p.renewalDate)} and was not renewed, so no
                      health score, alerts or suggestions are computed. History is kept below for
                      reference.
                    </p>
                  </div>
                </div>
              </Card>
            ) : (
              <HealthScoreCard health={summary.health} />
            )}
          </div>

          <section
            aria-labelledby="trends-heading"
            className="@container order-3 flex flex-col gap-3 lg:order-none"
          >
            <div className="flex items-baseline justify-between">
              <h2 id="trends-heading" className="font-semibold text-base text-fg tracking-tight">
                Trends
              </h2>
              <p className="text-fg-subtle text-xs">Last 12 months</p>
            </div>
            <PartnerCharts data={chartData} />
            <MonthlyTable rows={chartData.monthly} />
          </section>

          <div className="order-6 lg:order-none">
            <Card aria-labelledby="notes-heading" data-testid="partner-notes">
              <CardHeader
                id="notes-heading"
                title="Notes"
                description={`${notes.length} ${notes.length === 1 ? "touchpoint" : "touchpoints"} logged`}
              />
              <div className="px-4 pt-3 pb-1 sm:px-5">
                <AddNoteForm
                  partnerId={p.id}
                  needsSignIn={signInRequired}
                  inMemory={readEnv().dataSource === "fixture"}
                />
              </div>
              <div className="mt-3 border-line border-t px-4 sm:px-5">
                <NotesLog notes={notes} />
              </div>
            </Card>
          </div>
        </div>

        <aside
          aria-label="Partner signals"
          className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6"
        >
          {churned ? null : (
            <div className="order-2 lg:order-none">
              <ActiveAlerts alerts={summary.alerts} />
            </div>
          )}
          {churned ? null : (
            <div className="order-4 lg:order-none">
              <ExpansionSuggestions
                suggestions={summary.suggestions}
                suppressed={summary.health.band === "red"}
              />
            </div>
          )}
          <div className="order-5 lg:order-none">
            <EscalationTimeline escalations={escalations} />
          </div>
        </aside>
      </div>
    </>
  );
}
