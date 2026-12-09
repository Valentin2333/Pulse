import { CalendarDays, Clock, KeyRound, Webhook } from "lucide-react";
import type { ReactNode } from "react";
import { z } from "zod";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Callout } from "@/components/ui/callout";
import { Card, CardHeader, CardSection } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { memberRoleLabel } from "@/components/ui/labels";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AS_OF } from "@/lib/as-of";
import { DailyMetricSchema, fundingAssets } from "@/lib/schemas";
import type { TeamMember } from "@/lib/types";
import { CodeBlock, InlineCode } from "./code-block";
import { CopyButton } from "./copy-button";

const DEMO_KEY = "pulse_demo_key";

export interface ApiDocsProps {
  /** Origin the page was served from, e.g. "http://localhost:3000". */
  origin: string;
  /** The demo key is accepted (fixture mode without INGEST_API_KEY). */
  demoKeyActive: boolean;
  /** Supabase mode without INGEST_API_KEY: the API answers 503. */
  apiDisabled: boolean;
  /** Cron route is open (fixture mode without CRON_SECRET). */
  cronOpen: boolean;
  examplePartner: { id: string; name: string };
  team: TeamMember[];
  currentUserId: string;
}

/** Removes noisy regex patterns (format already says uuid / date). */
function stripPatterns(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripPatterns);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k]) => k !== "pattern")
        .map(([k, v]) => [k, stripPatterns(v)]),
    );
  }
  return value;
}

const requestSchema = JSON.stringify(
  stripPatterns(
    z.toJSONSchema(z.object({ rows: z.array(DailyMetricSchema).min(1).max(5000) }), {
      io: "input",
    }),
  ),
  null,
  2,
);

const FIELDS: { name: string; type: string; description: string }[] = [
  { name: "partnerId", type: "uuid", description: "Partner id (see GET /api/v1/partners)." },
  {
    name: "date",
    type: "date",
    description: "Calendar day, YYYY-MM-DD. Upsert key with partnerId.",
  },
  { name: "cardSpendUsd", type: "number ≥ 0", description: "Card spend that day in USD." },
  { name: "activeCards", type: "integer ≥ 0", description: "Cards with at least one transaction." },
  {
    name: "transactions",
    type: "integer ≥ 0",
    description: "Card transactions (approved + declined).",
  },
  {
    name: "declineRate",
    type: "number 0–1",
    description: "Declined share of transactions: 0.045 = 4.5%.",
  },
  {
    name: "stablecoinFundingUsd",
    type: "number ≥ 0",
    description: "Stablecoin funding received in USD.",
  },
  { name: "fundingAsset", type: "enum", description: `One of ${fundingAssets.join(", ")}.` },
  {
    name: "physicalCardSpendShare",
    type: "number 0–1",
    description: "Share of spend on physical cards: 0.2 = 20%.",
  },
];

const STATUS: { code: string; tone: "positive" | "warning" | "critical"; meaning: string }[] = [
  { code: "200", tone: "positive", meaning: "Rows upserted. Body: { accepted, importJobId }." },
  {
    code: "400",
    tone: "warning",
    meaning:
      "Invalid JSON or rows. Nothing is written; the request is still logged as a failed import job. Body: { error, issueCount, issues[] }.",
  },
  { code: "401", tone: "critical", meaning: "Missing, malformed or wrong bearer key." },
  { code: "413", tone: "warning", meaning: "More than 5,000 rows. Split the payload." },
  {
    code: "503",
    tone: "critical",
    meaning: "The API isn't configured on this deployment (no INGEST_API_KEY in Supabase mode).",
  },
];

const SECTIONS = [
  { id: "api-auth", label: "Authentication" },
  { id: "api-ingest", label: "Ingest daily metrics" },
  { id: "api-fields", label: "Field reference" },
  { id: "api-partners", label: "List partners" },
  { id: "api-calendar", label: "Calendar feed" },
  { id: "api-cron", label: "Renewal playbook cron" },
] as const;

function Method({ method }: { method: "GET" | "POST" }) {
  return (
    <Badge
      tone={method === "GET" ? "info" : "accent"}
      className="font-mono font-semibold"
      aria-label={`HTTP ${method}`}
    >
      {method}
    </Badge>
  );
}

function Endpoint({ method, path }: { method: "GET" | "POST"; path: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-sunken px-3 py-2">
      <Method method={method} />
      <code className="min-w-0 flex-1 truncate font-mono text-fg text-small">{path}</code>
      <CopyButton
        text={path}
        label={`Copy path ${path}`}
        what="Path copied"
        iconOnly
        size="sm"
        className="size-7"
      />
    </div>
  );
}

function DocSection({
  id,
  title,
  icon,
  description,
  children,
}: {
  id: string;
  title: string;
  icon: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card as="section" aria-labelledby={`${id}-title`} id={id} className="scroll-mt-24">
      <CardHeader id={`${id}-title`} title={title} icon={icon} description={description} divider />
      <CardSection className="flex flex-col gap-4 text-body text-fg-muted">{children}</CardSection>
    </Card>
  );
}

function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("max-w-3xl text-pretty text-small leading-6", className)}>{children}</p>;
}

export function ApiDocs({
  origin,
  demoKeyActive,
  apiDisabled,
  cronOpen,
  examplePartner,
  team,
  currentUserId,
}: ApiDocsProps) {
  const key = demoKeyActive ? DEMO_KEY : "$PULSE_API_KEY";
  const exampleDate = AS_OF;
  const exampleRows = {
    rows: [
      {
        partnerId: examplePartner.id,
        date: exampleDate,
        cardSpendUsd: 48250.75,
        activeCards: 1820,
        transactions: 5230,
        declineRate: 0.045,
        stablecoinFundingUsd: 50000,
        fundingAsset: "USDC",
        physicalCardSpendShare: 0.2,
      },
    ],
  };
  const ingestCurl = `curl -X POST "${origin}/api/v1/ingest/daily-metrics" \\
  -H "Authorization: Bearer ${key}" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(exampleRows, null, 2)}'`;
  const partnersCurl = `curl "${origin}/api/v1/partners" \\
  -H "Authorization: Bearer ${key}"`;
  const cronCurl = cronOpen
    ? `curl "${origin}/api/cron/renewal-playbook"`
    : `curl "${origin}/api/cron/renewal-playbook" \\
  -H "Authorization: Bearer $CRON_SECRET"`;

  const okResponse = JSON.stringify(
    { accepted: 1, importJobId: "6f1c2a9e-8d3b-4c1f-9a7e-2b5d4e6f8a10", demoKey: demoKeyActive },
    null,
    2,
  );
  const badResponse = JSON.stringify(
    {
      error: "Validation failed. Nothing was written.",
      issueCount: 1,
      issues: [{ path: "rows.0.declineRate", message: "Too big: expected number to be <=1" }],
    },
    null,
    2,
  );
  const partnersResponse = JSON.stringify(
    {
      asOf: AS_OF,
      count: 60,
      partners: [
        {
          id: examplePartner.id,
          name: examplePartner.name,
          type: "neobank",
          region: "EU",
          tier: "strategic",
          plan: "enterprise",
          status: "live",
          annualContractValue: 360000,
          owner: { id: "…", name: "Maya Lindqvist" },
          renewalDate: "2027-01-09",
          daysToRenewal: 40,
          renewal: { stage: "discovery", forecast: "best_case" },
          health: { score: 72, band: "amber" },
          risk: "medium",
          spend30d: 1612000,
          spendChange: -0.124,
          activeAlerts: ["SPEND_DROP"],
          openEscalations: 1,
        },
      ],
    },
    null,
    2,
  );
  const cronResponse = JSON.stringify(
    {
      asOf: AS_OF,
      created: 2,
      tasks: [
        {
          id: "…",
          partnerId: examplePartner.id,
          title: "Renewal kickoff: internal account review",
          dueDate: AS_OF,
        },
      ],
    },
    null,
    2,
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[12rem_minmax(0,1fr)]" data-testid="api-docs">
      <nav aria-label="API documentation sections" className="min-w-0">
        <ul className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 xl:sticky xl:top-[calc(var(--topbar-height)+1.5rem)] xl:mx-0 xl:flex-col xl:gap-0.5 xl:overflow-visible xl:px-0">
          {SECTIONS.map((s) => (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                className="focus-ring flex h-8 items-center whitespace-nowrap rounded-full border border-line bg-surface px-3 font-medium text-fg-muted text-small transition-colors hover:border-line-strong hover:text-fg xl:rounded-md xl:border-transparent xl:bg-transparent xl:px-2.5 xl:hover:bg-hover"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex min-w-0 flex-col gap-5">
        <DocSection
          id="api-auth"
          title="Authentication"
          icon={<KeyRound />}
          description="Bearer key on every /api/v1 request"
        >
          <Prose>
            Send the key in the <InlineCode>Authorization</InlineCode> header as{" "}
            <InlineCode>Bearer &lt;key&gt;</InlineCode>. Deployments set it with the{" "}
            <InlineCode>INGEST_API_KEY</InlineCode> environment variable; keys are compared in
            constant time and never logged.
          </Prose>
          {apiDisabled ? (
            <Callout tone="warning" title="The API is off on this deployment">
              Supabase mode needs <InlineCode>INGEST_API_KEY</InlineCode>. Until it is set, every
              call answers 503.
            </Callout>
          ) : demoKeyActive ? (
            <Callout
              tone="info"
              title="Demo key active"
              action={<CopyButton text={DEMO_KEY} label="Copy key" what="Demo key copied" />}
            >
              This demo runs on in-memory data without an <InlineCode>INGEST_API_KEY</InlineCode>,
              so the documented key <InlineCode>{DEMO_KEY}</InlineCode> is accepted. It is never
              accepted in Supabase mode or once a real key is configured.
            </Callout>
          ) : (
            <Callout tone="neutral" title="Ask your workspace admin for the key">
              The examples use <InlineCode>$PULSE_API_KEY</InlineCode>: export it in your shell
              first.
            </Callout>
          )}
          <CodeBlock title="Header" language="http" code={`Authorization: Bearer ${key}`} />
        </DocSection>

        <DocSection
          id="api-ingest"
          title="Ingest daily metrics"
          icon={<Webhook />}
          description="Push one row per partner per day from your warehouse or pipeline"
        >
          <Endpoint method="POST" path="/api/v1/ingest/daily-metrics" />
          <Prose>
            Body: <InlineCode>{'{ "rows": DailyMetric[] }'}</InlineCode>, 1 to 5,000 rows. Rows are
            upserted by <InlineCode>partnerId</InlineCode> + <InlineCode>date</InlineCode>, so
            re-sending a day replaces it. Validation is all-or-nothing: if any row is invalid,
            nothing is written. Every validated call is recorded in{" "}
            <a href="/data?tab=history" className="font-medium text-accent-fg hover:underline">
              import history
            </a>{" "}
            and updates the Ingestion API connector.
          </Prose>
          <CodeBlock
            title="Example request"
            language="bash"
            code={ingestCurl}
            copyLabel="Copy curl command"
            copied="curl command copied"
          />
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <CodeBlock title="200 OK" language="json" code={okResponse} />
            <CodeBlock title="400 Bad Request" language="json" code={badResponse} />
          </div>

          <div>
            <h3 className="mb-2 font-medium text-fg text-small">Status codes</h3>
            <ul className="flex flex-col overflow-hidden rounded-lg border border-line [&>li+li]:border-line-subtle [&>li+li]:border-t">
              {STATUS.map((s) => (
                <li key={s.code} className="flex items-start gap-3 bg-surface px-3 py-2.5">
                  <Badge tone={s.tone} className="tabular font-mono font-semibold">
                    {s.code}
                  </Badge>
                  <span className="text-fg-muted text-small">{s.meaning}</span>
                </li>
              ))}
            </ul>
          </div>

          <details className="group rounded-lg border border-line bg-surface">
            <summary className="focus-ring-inset flex h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3.5 font-medium text-fg text-small [&::-webkit-details-marker]:hidden">
              Request JSON Schema
              <span className="text-caption text-fg-subtle group-open:hidden">Show</span>
              <span className="hidden text-caption text-fg-subtle group-open:inline">Hide</span>
            </summary>
            <div className="border-line border-t p-3">
              <CodeBlock title="DailyMetric request" language="json schema" code={requestSchema} />
            </div>
          </details>
        </DocSection>

        <DocSection
          id="api-fields"
          title="Field reference"
          icon={<Webhook />}
          description="DailyMetric: every field is required"
        >
          <Table className="hidden md:block" aria-label="DailyMetric fields">
            <TableHeader>
              <tr>
                <TableHead>Field</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {FIELDS.map((f) => (
                <TableRow key={f.name}>
                  <TableCell className="h-11 py-2 font-medium font-mono text-small">
                    {f.name}
                  </TableCell>
                  <TableCell muted className="h-11 whitespace-nowrap py-2 font-mono text-small">
                    {f.type}
                  </TableCell>
                  <TableCell muted className="h-11 py-2 text-small">
                    {f.description}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <dl className="flex flex-col overflow-hidden rounded-lg border border-line md:hidden [&>div+div]:border-line-subtle [&>div+div]:border-t">
            {FIELDS.map((f) => (
              <div key={f.name} className="bg-surface px-3.5 py-2.5">
                <dt className="flex items-center justify-between gap-2">
                  <span className="font-medium font-mono text-fg text-small">{f.name}</span>
                  <span className="font-mono text-caption text-fg-subtle">{f.type}</span>
                </dt>
                <dd className="mt-0.5 text-fg-muted text-small">{f.description}</dd>
              </div>
            ))}
          </dl>
        </DocSection>

        <DocSection
          id="api-partners"
          title="List partners"
          icon={<Webhook />}
          description="Read the portfolio with health, risk and renewal, as of the demo date"
        >
          <Endpoint method="GET" path="/api/v1/partners" />
          <Prose>
            Same bearer key as ingestion. Returns every partner with owner, health score and band,
            risk level, renewal stage and forecast, 30-day spend and active alert rules. Use the{" "}
            <InlineCode>id</InlineCode> values as <InlineCode>partnerId</InlineCode> when ingesting.
          </Prose>
          <CodeBlock
            title="Example request"
            language="bash"
            code={partnersCurl}
            copyLabel="Copy curl command"
            copied="curl command copied"
          />
          <CodeBlock
            maxHeight
            title="200 OK (one partner shown)"
            language="json"
            code={partnersResponse}
          />
        </DocSection>

        <DocSection
          id="api-calendar"
          title="Calendar feed"
          icon={<CalendarDays />}
          description="Subscribe in any calendar app that supports iCalendar URLs"
        >
          <Prose>
            Each team member has a read-only <InlineCode>.ics</InlineCode> feed with their open
            tasks (all-day on the due date) and the renewal dates of their accounts (all accounts
            for the team lead). Tasks with a reminder get an alarm at the reminder time; renewals
            get an alarm 7 days ahead. The URL contains an unguessable id and needs no key, so
            calendar apps can poll it.
          </Prose>
          <ul className="flex flex-col overflow-hidden rounded-lg border border-line [&>li+li]:border-line-subtle [&>li+li]:border-t">
            {team.map((m) => {
              const url = `${origin}/api/calendar/${m.id}.ics`;
              const webcal = url.replace(/^https?:/, "webcal:");
              return (
                <li
                  key={m.id}
                  className="flex flex-col gap-2 bg-surface px-3.5 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <Avatar name={m.name} size="sm" />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-medium text-fg text-small">
                        {m.name}
                        {m.id === currentUserId ? (
                          <Badge tone="accent" size="sm">
                            You
                          </Badge>
                        ) : null}
                      </p>
                      <p className="truncate font-mono text-caption text-fg-subtle" title={url}>
                        {memberRoleLabel[m.role]} · /api/calendar/{m.id.slice(0, 8)}….ics
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 max-sm:pl-9">
                    <a
                      href={webcal}
                      className="focus-ring inline-flex h-8 items-center rounded-md px-2.5 font-medium text-accent-fg text-small hover:bg-hover pointer-coarse:h-10"
                    >
                      Subscribe
                    </a>
                    <CopyButton
                      text={url}
                      label="Copy URL"
                      what={`Calendar URL for ${m.name} copied`}
                      variant="secondary"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </DocSection>

        <DocSection
          id="api-cron"
          title="Renewal playbook cron"
          icon={<Clock />}
          description="Daily at 06:00 UTC on Vercel Cron"
        >
          <Endpoint method="GET" path="/api/cron/renewal-playbook" />
          <Prose>
            Creates the renewal playbook tasks that are due (T-120, T-90, T-60, T-30 and T-14 days
            before each renewal) for every partner that hasn't churned. It is idempotent: each
            milestone is created at most once per partner and renewal date, so running it twice is
            safe. Auth is <InlineCode>Authorization: Bearer $CRON_SECRET</InlineCode>, which Vercel
            Cron sends automatically.
          </Prose>
          {cronOpen ? (
            <Callout tone="info">
              <InlineCode>CRON_SECRET</InlineCode> isn't set, so in this in-memory demo the route is
              open. In Supabase mode it refuses to run without the secret.
            </Callout>
          ) : null}
          <CodeBlock title="Run it manually" language="bash" code={cronCurl} />
          <CodeBlock title="200 OK" language="json" code={cronResponse} />
        </DocSection>
      </div>
    </div>
  );
}
