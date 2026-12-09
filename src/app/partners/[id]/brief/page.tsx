import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PrintButton } from "@/components/partner/print-button";
import { route } from "@/components/shell/nav-config";
import { Avatar } from "@/components/ui/avatar";
import { Badge, HealthBadge, StatusBadge } from "@/components/ui/badge";
import {
  contactRoleLabel,
  forecastLabel,
  priorityLabel,
  sentimentLabel,
  sentimentTone,
  stageLabel,
  tierLabel,
  typeLabel,
} from "@/components/ui/labels";
import { AS_OF } from "@/lib/as-of";
import { buildAccountBrief, playbookProgress } from "@/lib/domain";
import {
  formatCurrencyCompact,
  formatDate,
  formatDue,
  formatRelativeDate,
  formatSignedPercent,
} from "@/lib/format";
import { getPartnerDetail } from "@/lib/portfolio";
import { PartnerIdParamSchema } from "@/lib/schemas";
import { getSession } from "@/lib/session";

type Props = { params: Promise<{ id: string }> };

async function load(params: Props["params"]) {
  const parsed = PartnerIdParamSchema.safeParse(await params);
  if (!parsed.success) return null;
  return getPartnerDetail(parsed.data.id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const detail = await load(params);
  return { title: detail ? `${detail.summary.partner.name} · Account brief` : "Partner not found" };
}

/**
 * A4 print rules. The shell already hides its chrome via [data-print-hidden]; this removes the
 * sidebar offset and page padding and forces light colours so dark mode prints cleanly.
 */
const PRINT_CSS = `
@page { size: A4; margin: 12mm; }
@media print {
  html, html.dark, body { background: #fff !important; color-scheme: light; --canvas: #fff; }
  html { font-size: 12px; }
  a[href="#main"] { display: none !important; }
  [data-shell] { --shell-sidebar: 0px !important; }
  [data-shell] > div { padding-left: 0 !important; }
  #main { padding: 0 !important; max-width: none !important; }
  .brief-sheet {
    color-scheme: light;
    --fg: #18181b; --fg-muted: #55555e; --fg-subtle: #6c6c76;
    --surface: #fff; --sunken: #f4f4f6; --canvas: #fff;
    --line: #e2e2e7; --line-subtle: #efeff2; --line-strong: #d3d3da;
    --positive: #0aac23; --positive-fg: #0d6b20; --positive-soft: #e9f7eb; --positive-line: #bfe3c6;
    --warning: #fbb315; --warning-fg: #8a5000; --warning-soft: #fef5df; --warning-line: #f2d9a0;
    --critical: #dc3c3d; --critical-fg: #b4232a; --critical-soft: #fdeeee; --critical-line: #f4c9c8;
    --info: #257de0; --info-fg: #1d5bb5; --info-soft: #ecf3fc; --info-line: #c6dbf5;
    --neutral: #8b8b95; --neutral-fg: #55555e; --neutral-soft: #f1f1f3; --neutral-line: #e2e2e7;
    --accent: #2a62df; --accent-fg: #1f56cc; --accent-soft: #edf2fd; --accent-line: #c9d8f7;
    --gray-4: #ebebee;
    border: 0 !important; box-shadow: none !important; padding: 0 !important; max-width: none !important;
    font-size: 9.5pt; gap: 14px !important;
  }
  .brief-sheet > div { gap: 18px !important; }
  .brief-sheet section, .brief-sheet li, .brief-sheet tr { break-inside: avoid; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
`;

function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <h2 className="eyebrow mb-2 border-line border-b pb-1.5">{title}</h2>
      {children}
    </section>
  );
}

function Bullets({
  items,
  empty,
  tone,
}: {
  items: string[];
  empty: string;
  tone: "positive" | "critical";
}) {
  if (items.length === 0) return <p className="text-fg-subtle text-small">{empty}</p>;
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2 text-fg text-small leading-snug">
          <span
            aria-hidden="true"
            className={`mt-1.5 size-1.5 shrink-0 rounded-full ${tone === "positive" ? "bg-positive" : "bg-critical"}`}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

export default async function BriefPage({ params }: Props) {
  const [detail, session] = await Promise.all([load(params), getSession()]);
  if (detail === null) notFound();
  const { summary, contacts, tasks } = detail;
  const { partner: p, renewal, owner, health } = summary;
  const churned = p.status === "churned";
  const brief = buildAccountBrief({ detail, contacts, renewal, tasks, today: AS_OF });
  const playbook = renewal ? playbookProgress(renewal, tasks, AS_OF, p.contractStart) : [];
  const needed = playbook.filter((s) => s.state !== "not_needed");
  const doneSteps = needed.filter((s) => s.state === "done").length;
  const openTasks = tasks
    .filter((t) => t.status === "open")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);
  const keyContacts = [...contacts]
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))
    .slice(0, 6);

  return (
    <>
      <style>{PRINT_CSS}</style>
      <div
        className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3"
        data-print-hidden
      >
        <Link
          href={route(`/partners/${p.id}`)}
          className="focus-ring -ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 font-medium text-fg-muted text-small hover:text-fg"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Back to {p.name}
        </Link>
        <PrintButton />
      </div>

      <article
        className="brief-sheet mx-auto flex max-w-[210mm] flex-col gap-6 rounded-xl border border-line bg-surface p-5 text-fg shadow-sm sm:p-10"
        data-testid="account-brief"
        aria-labelledby="brief-title"
      >
        <header className="flex flex-col gap-4 border-line border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <Avatar name={p.name} size="lg" />
            <div className="min-w-0">
              <p className="eyebrow">Account brief · as of {formatDate(AS_OF)}</p>
              <h1 id="brief-title" className="mt-1 text-fg text-h1">
                {p.name}
              </h1>
              <p className="mt-1 text-fg-muted text-small">
                {tierLabel[p.tier]} · {typeLabel[p.type]} · HQ {p.region} · Markets{" "}
                {p.markets.join(", ")}
              </p>
              <p className="mt-0.5 text-fg-muted text-small">
                Account manager {owner?.name ?? "unassigned"} · Customer since{" "}
                {formatDate(p.contractStart)}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status={p.status} />
            {churned ? null : <HealthBadge score={health.score} band={health.band} size="lg" />}
          </div>
        </header>

        <p
          className="text-pretty text-body text-fg leading-relaxed sm:text-[0.9375rem]"
          data-testid="brief-headline"
        >
          {brief.headline}
        </p>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
          {brief.kpis.map((k) => (
            <div key={k.label} className="bg-surface px-3.5 py-3">
              <dt className="text-caption text-fg-subtle">{k.label}</dt>
              <dd className="tabular mt-0.5 font-semibold text-fg text-h3">{k.value}</dd>
              {k.change ? (
                <dd className="text-caption text-fg-muted capitalize">{k.change}</dd>
              ) : null}
            </div>
          ))}
        </dl>

        <div className="grid gap-6 sm:grid-cols-2">
          <Section title="Highlights">
            <Bullets
              items={brief.highlights}
              empty="No notable highlights this period."
              tone="positive"
            />
          </Section>
          <Section title="Risks">
            <Bullets items={brief.risks} empty="No open risks." tone="critical" />
          </Section>
        </div>

        <Section title="Suggested agenda">
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-fg text-small leading-snug marker:text-fg-subtle">
            {brief.agenda.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ol>
        </Section>

        <div className="grid gap-6 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Section title="Stakeholders">
            {keyContacts.length === 0 ? (
              <p className="text-fg-subtle text-small">No contacts mapped.</p>
            ) : (
              <table className="w-full text-small">
                <caption className="sr-only">Key contacts</caption>
                <thead className="text-left text-caption text-fg-subtle">
                  <tr>
                    <th scope="col" className="pb-1 font-medium">
                      Name
                    </th>
                    <th scope="col" className="pb-1 font-medium">
                      Role
                    </th>
                    <th scope="col" className="pb-1 font-medium">
                      Sentiment
                    </th>
                    <th scope="col" className="pb-1 text-right font-medium">
                      Last contact
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {keyContacts.map((c) => (
                    <tr key={c.id}>
                      <td className="py-1.5 pr-2">
                        <span className="font-medium text-fg">{c.name}</span>
                        {c.isPrimary ? <span className="text-fg-subtle"> · primary</span> : null}
                        <span className="block text-caption text-fg-subtle">{c.title}</span>
                      </td>
                      <td className="py-1.5 pr-2 text-fg-muted">{contactRoleLabel[c.role]}</td>
                      <td className="py-1.5 pr-2">
                        <Badge tone={sentimentTone[c.sentiment]} dot size="sm">
                          {sentimentLabel[c.sentiment]}
                        </Badge>
                      </td>
                      <td className="tabular py-1.5 text-right text-fg-muted">
                        {c.lastContactedAt ? formatRelativeDate(c.lastContactedAt, AS_OF) : "never"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          <Section title="Renewal">
            {renewal === null ? (
              <p className="text-fg-subtle text-small">No renewal on record.</p>
            ) : (
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-small">
                <dt className="text-fg-subtle">Date</dt>
                <dd className="text-fg">{formatDate(renewal.renewalDate)}</dd>
                <dt className="text-fg-subtle">Stage</dt>
                <dd className="text-fg">
                  {stageLabel[renewal.stage]} · {forecastLabel[renewal.forecast]}
                </dd>
                <dt className="text-fg-subtle">ACV</dt>
                <dd className="tabular text-fg">
                  {formatCurrencyCompact(renewal.currentAcv)}
                  {renewal.proposedAcv !== null ? (
                    <>
                      {" → "}
                      {formatCurrencyCompact(renewal.proposedAcv)} proposed (
                      {formatSignedPercent(
                        (renewal.proposedAcv - renewal.currentAcv) /
                          Math.max(renewal.currentAcv, 1),
                      )}
                      )
                    </>
                  ) : null}
                </dd>
                <dt className="text-fg-subtle">Next step</dt>
                <dd className="text-fg">{renewal.nextStep ?? "Not set"}</dd>
                {needed.length > 0 ? (
                  <>
                    <dt className="text-fg-subtle">Playbook</dt>
                    <dd className="text-fg">
                      {doneSteps} of {needed.length} steps done
                    </dd>
                  </>
                ) : null}
              </dl>
            )}
          </Section>
        </div>

        <Section title="Open follow-ups">
          {openTasks.length === 0 ? (
            <p className="text-fg-subtle text-small">No open tasks.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {openTasks.map((t) => (
                <li key={t.id} className="flex items-baseline justify-between gap-4 text-small">
                  <span className="min-w-0 text-fg">{t.title}</span>
                  <span
                    className={`tabular shrink-0 ${t.dueDate < AS_OF ? "font-medium text-critical-fg" : "text-fg-muted"}`}
                  >
                    {formatDue(t.dueDate, AS_OF)} · {priorityLabel[t.priority]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <footer className="border-line border-t pt-3 text-caption text-fg-subtle">
          Prepared by {session.user.name} with Pulse · Generated from account data as of{" "}
          {formatDate(AS_OF)} · Demo, simulated data
        </footer>
      </article>
    </>
  );
}
