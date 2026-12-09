import { BookOpen, History, Plug, Upload } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { z } from "zod";
import { authEnv } from "@/app/api/_lib/auth";
import { ApiDocs } from "@/components/data/api-docs";
import { ConnectorsExplainer } from "@/components/data/connectors-explainer";
import { ConnectorsGrid } from "@/components/data/connectors-grid";
import { type HistoryJob, ImportHistory } from "@/components/data/import-history";
import { ImportWizard } from "@/components/data/import-wizard";
import { DATA_TABS, type DataTab } from "@/components/data/labels";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { LinkTabs } from "@/components/ui/tabs";
import { getRepository } from "@/lib/data";
import { IMPORT_SPECS, sampleCsv } from "@/lib/domain/csv";
import { readEnv } from "@/lib/env";
import { importKinds } from "@/lib/schemas";
import { getSession } from "@/lib/session";
import type { ImportKind } from "@/lib/types";

export const metadata: Metadata = { title: "Data hub" };

const ParamsSchema = z.object({ tab: z.enum(DATA_TABS).catch("import") });

const HostSchema = z.string().regex(/^[a-z0-9.-]+(:\d{1,5})?$/i);
const ProtoSchema = z.enum(["http", "https"]);

/** The origin the page was requested on, for copy-paste-ready curl examples. */
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = HostSchema.safeParse(h.get("x-forwarded-host") ?? h.get("host"));
  if (!host.success) return "http://localhost:3000";
  const proto = ProtoSchema.safeParse(h.get("x-forwarded-proto")?.split(",")[0]?.trim());
  const fallback = /^(localhost|127\.0\.0\.1)(:|$)/.test(host.data) ? "http" : "https";
  return `${proto.success ? proto.data : fallback}://${host.data}`;
}

const TAB_LABEL: Record<DataTab, string> = {
  import: "Import",
  connectors: "Connectors",
  api: "API",
  history: "History",
};

const TAB_ICON: Record<DataTab, ReactNode> = {
  import: <Upload />,
  connectors: <Plug />,
  api: <BookOpen />,
  history: <History />,
};

export default async function DataHubPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const { tab } = ParamsSchema.parse({ tab: first(raw.tab) });

  const env = readEnv();
  const fixture = env.dataSource === "fixture";
  const repo = await getRepository();
  const [session, connectors, jobs] = await Promise.all([
    getSession(),
    repo.listConnectors(),
    repo.listImportJobs(),
  ]);
  const erroring = connectors.filter((c) => c.status === "error").length;

  let body: ReactNode;
  if (tab === "import") {
    const partners = await repo.listPartners();
    const samples = Object.fromEntries(
      importKinds.map((k) => [k, sampleCsv(k, partners)]),
    ) as Record<ImportKind, string>;
    body = <ImportWizard specs={IMPORT_SPECS} samples={samples} />;
  } else if (tab === "connectors") {
    body = (
      <>
        <ConnectorsExplainer />
        <ConnectorsGrid connectors={connectors} />
      </>
    );
  } else if (tab === "api") {
    const [origin, partners] = await Promise.all([requestOrigin(), repo.listPartners()]);
    const auth = authEnv(env.dataSource);
    const example =
      partners.find((p) => p.status === "live" && p.ownerId === session.user.id) ??
      partners.find((p) => p.status === "live") ??
      partners[0];
    body = (
      <ApiDocs
        origin={origin}
        demoKeyActive={fixture && auth.ingestApiKey === undefined}
        apiDisabled={!fixture && auth.ingestApiKey === undefined}
        cronOpen={fixture && auth.cronSecret === undefined}
        examplePartner={
          example === undefined
            ? { id: "00000000-0000-4000-8000-000000000000", name: "Example partner" }
            : { id: example.id, name: example.name }
        }
        team={session.team}
        currentUserId={session.user.id}
      />
    );
  } else {
    const names = new Map(session.team.map((m) => [m.id, m.name]));
    const rows: HistoryJob[] = jobs.map((j) => ({
      ...j,
      byName: j.createdBy === null ? null : (names.get(j.createdBy) ?? "Former team member"),
    }));
    body = <ImportHistory jobs={rows} />;
  }

  return (
    <>
      <PageHeader
        title="Data hub"
        description="Bring data into Pulse: import CSV files with row-level validation, push metrics through the API, and check connector syncs and import history."
      />

      {fixture ? (
        <Callout tone="info" className="mb-5" title="Demo mode: imports live in memory">
          Anything you import or sync is kept until the server restarts. Connect Supabase to persist
          imports.
        </Callout>
      ) : null}

      <LinkTabs
        aria-label="Data hub sections"
        active={tab}
        className="mb-6"
        items={DATA_TABS.map((t) => ({
          value: t,
          label:
            t === "connectors" && erroring > 0 ? (
              <>
                {TAB_LABEL[t]}
                <span className="size-1.5 rounded-full bg-critical" aria-hidden="true" />
                <span className="sr-only">
                  ({erroring} {erroring === 1 ? "needs" : "need"} attention)
                </span>
              </>
            ) : (
              TAB_LABEL[t]
            ),
          href: t === "import" ? "/data" : `/data?tab=${t}`,
          icon: TAB_ICON[t],
          count: t === "history" ? jobs.length : undefined,
        }))}
      />

      {body}
    </>
  );
}
