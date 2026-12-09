"use client";

import {
  ArrowRight,
  CalendarDays,
  Database,
  FileText,
  LifeBuoy,
  Plug,
  RefreshCw,
  Unplug,
  Users,
  Webhook,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";
import { route } from "@/components/shell/nav-config";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { connectorStatusLabel, connectorStatusTone } from "@/components/ui/labels";
import { toast } from "@/components/ui/toast";
import { setConnectorConnected, syncConnector } from "@/lib/actions/data";
import { AS_OF } from "@/lib/as-of";
import { formatDateTime, formatNumber, formatRelativeDate, formatTime } from "@/lib/format";
import type { Connector, ConnectorKind } from "@/lib/types";

const kindIcon: Record<ConnectorKind, ReactNode> = {
  crm: <Users />,
  warehouse: <Database />,
  support: <LifeBuoy />,
  billing: <FileText />,
  calendar: <CalendarDays />,
  api: <Webhook />,
};

/** What a simulated error would look like in a real integration (shown in "View details"). */
const errorDetail: Partial<Record<ConnectorKind, { summary: string; fix: string }>> = {
  support: {
    summary:
      "The support desk rejected the service account's token (HTTP 401) during the scheduled 22:14 UTC sync. Tickets and escalations opened since then are not in Pulse yet.",
    fix: "Re-authorise the service account in the support desk admin, then run Sync now. Pulse resumes from the last successful cursor, so nothing is duplicated.",
  },
};

function lastSyncText(iso: string): string {
  const rel = formatRelativeDate(iso, AS_OF);
  const day = rel.charAt(0).toUpperCase() + rel.slice(1);
  return `${day}, ${formatTime(iso, "UTC")}`;
}

export function ConnectorsGrid({ connectors }: { connectors: Connector[] }) {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Connectors">
      {[...connectors]
        .sort((a, b) => Number(b.status === "error") - Number(a.status === "error"))
        .map((c) => (
          <ConnectorCard key={c.id} connector={c} />
        ))}
    </ul>
  );
}

type PendingAction = "sync" | "toggle" | null;

function ConnectorCard({ connector: c }: { connector: Connector }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [action, setAction] = useState<PendingAction>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const connected = c.status !== "disconnected";
  const isApi = c.kind === "api";
  const busy = pending && action !== null;
  const headingId = `connector-${c.id}`;

  const sync = () => {
    setAction("sync");
    startTransition(async () => {
      const res = await syncConnector(c.id);
      if (res.ok) {
        toast.success(res.message ?? `${c.name} synced`, {
          description: `${formatNumber(res.data.recordsSynced)} records in total`,
        });
        setDetailsOpen(false);
        router.refresh();
      } else {
        toast.error(`Couldn't sync ${c.name}`, { description: res.error });
      }
      setAction(null);
    });
  };

  const toggle = (next: boolean) => {
    setAction("toggle");
    startTransition(async () => {
      const res = await setConnectorConnected({ id: c.id, connected: next });
      if (res.ok) {
        toast.success(next ? `${c.name} connected` : `${c.name} disconnected`);
        setConfirmOpen(false);
        router.refresh();
      } else {
        toast.error(`Couldn't update ${c.name}`, { description: res.error });
      }
      setAction(null);
    });
  };

  const detail = errorDetail[c.kind] ?? {
    summary: "The last scheduled sync failed before any records were written.",
    fix: "Check the integration's credentials, then run Sync now.",
  };

  return (
    <Card
      as="li"
      data-testid="connector-card"
      aria-labelledby={headingId}
      className={cn(c.status === "error" && "border-critical-line")}
    >
      <div className="flex items-start gap-3 px-4 pt-4 sm:px-5">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg border [&_svg]:size-5",
            connected
              ? "border-line bg-sunken text-fg-muted"
              : "border-line bg-sunken text-fg-subtle",
          )}
          aria-hidden="true"
        >
          {kindIcon[c.kind]}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 id={headingId} className="text-fg text-h3">
              {c.name}
            </h3>
            {c.simulated ? (
              <Badge
                tone="neutral"
                variant="outline"
                size="sm"
                title="Sync is simulated in this demo"
              >
                Simulated
              </Badge>
            ) : (
              <Badge tone="accent" size="sm" title="Works for real in this demo">
                Live
              </Badge>
            )}
          </div>
          <p className="mt-1 text-pretty text-fg-muted text-small">{c.description}</p>
        </div>
      </div>

      <dl className="mx-4 mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-5 gap-y-3 rounded-lg border border-line-subtle bg-sunken/60 px-3 py-2.5 sm:mx-5">
        <div className="min-w-0">
          <dt className="text-caption text-fg-subtle">Status</dt>
          <dd className="mt-1">
            <Badge tone={connectorStatusTone[c.status]} dot data-testid="connector-status">
              {busy && action === "sync" ? "Syncing" : connectorStatusLabel[c.status]}
            </Badge>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-caption text-fg-subtle">Last sync</dt>
          <dd className="mt-1 truncate text-fg text-small">
            {c.lastSyncAt === null ? (
              <span className="text-fg-subtle">Never</span>
            ) : (
              <time dateTime={c.lastSyncAt} title={formatDateTime(c.lastSyncAt, "UTC")}>
                {lastSyncText(c.lastSyncAt)}
              </time>
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-caption text-fg-subtle">Records</dt>
          <dd className="tabular mt-1 text-fg text-small">{formatNumber(c.recordsSynced)}</dd>
        </div>
      </dl>

      {c.status === "error" ? (
        <div className="px-4 pt-3 sm:px-5">
          <Callout tone="critical" title="Last sync failed">
            <p>Token rejected by the source. Data may be stale.</p>
            <Button
              size="sm"
              variant="link"
              className="mt-1 text-critical-fg"
              onClick={() => setDetailsOpen(true)}
            >
              View details
            </Button>
          </Callout>
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center justify-end gap-2 px-4 pt-4 pb-4 sm:px-5">
        {isApi ? (
          <Link
            href={route("/data?tab=api")}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            API docs
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        ) : connected ? (
          <>
            <Button
              size="sm"
              variant="ghost"
              leadingIcon={<Unplug />}
              onClick={() => setConfirmOpen(true)}
              disabled={busy}
            >
              Disconnect
            </Button>
            <Button
              size="sm"
              variant="secondary"
              leadingIcon={
                <RefreshCw className={cn(busy && action === "sync" && "animate-spin")} />
              }
              onClick={sync}
              disabled={busy}
              aria-busy={busy && action === "sync" ? true : undefined}
            >
              {busy && action === "sync" ? "Syncing…" : "Sync now"}
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="primary"
            leadingIcon={<Plug />}
            onClick={() => setConfirmOpen(true)}
            disabled={busy}
          >
            Connect
          </Button>
        )}
      </div>

      <Dialog open={confirmOpen} onOpenChange={(o) => !busy && setConfirmOpen(o)}>
        <DialogContent
          size="sm"
          title={connected ? `Disconnect ${c.name}?` : `Connect ${c.name}?`}
          description={
            connected
              ? "Scheduled syncs stop and Pulse keeps the records it already has. You can reconnect at any time."
              : "Pulse will start a first sync now and then sync on a schedule."
          }
        >
          {c.simulated ? (
            <DialogBody>
              <p className="text-fg-muted text-small">
                This connector is simulated in the demo: no external system is contacted.
              </p>
            </DialogBody>
          ) : null}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant={connected ? "danger" : "primary"}
              loading={busy && action === "toggle"}
              onClick={() => toggle(!connected)}
            >
              {connected ? "Disconnect" : "Connect"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={detailsOpen} onOpenChange={(o) => !busy && setDetailsOpen(o)}>
        <DialogContent size="md" title={`${c.name}: sync error`} description={detail.summary}>
          <DialogBody className="flex flex-col gap-3 pb-4">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-small">
              <dt className="text-fg-subtle">Last successful sync</dt>
              <dd className="text-fg">
                {c.lastSyncAt === null ? "Never" : formatDateTime(c.lastSyncAt, "UTC")}
              </dd>
              <dt className="text-fg-subtle">Records so far</dt>
              <dd className="tabular text-fg">{formatNumber(c.recordsSynced)}</dd>
            </dl>
            <Callout tone="info" title="How to fix it">
              {detail.fix}
            </Callout>
            {c.simulated ? (
              <p className="text-caption text-fg-subtle">
                Simulated in this demo: Sync now clears the error.
              </p>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDetailsOpen(false)} disabled={busy}>
              Close
            </Button>
            <Button
              variant="primary"
              leadingIcon={<RefreshCw />}
              loading={busy && action === "sync"}
              onClick={sync}
            >
              Retry sync
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
