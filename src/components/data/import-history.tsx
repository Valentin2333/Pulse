"use client";

import { ChevronRight, Download, FileSpreadsheet, History, Webhook } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import { route } from "@/components/shell/nav-config";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toCsv } from "@/lib/domain/csv";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { ImportJob } from "@/lib/types";
import { downloadText } from "./download";
import { importKindLabel, importStatusLabel, importStatusTone } from "./labels";

export interface HistoryJob extends ImportJob {
  /** Display name of the person who ran it; null for API / system jobs. */
  byName: string | null;
}

function Source({ job }: { job: HistoryJob }) {
  const api = job.filename === "api";
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {api ? (
        <Webhook className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
      ) : (
        <FileSpreadsheet className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
      )}
      <span className={cn("truncate", api ? "font-medium" : "font-mono text-small")}>
        {api ? "Ingestion API" : job.filename}
      </span>
    </span>
  );
}

function By({ job }: { job: HistoryJob }) {
  return job.byName ?? <span className="text-fg-subtle">API key</span>;
}

function ErrorsList({ job }: { job: HistoryJob }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium text-fg text-small">
          {job.errors.length} {job.errors.length === 1 ? "problem" : "problems"} recorded
          {job.errors.length >= 50 ? " (first 50)" : ""}
        </p>
        <Button
          size="sm"
          variant="ghost"
          leadingIcon={<Download />}
          onClick={() =>
            downloadText(
              `${job.filename === "api" ? "api" : job.filename.replace(/\.csv$/i, "")}-errors.csv`,
              toCsv([
                ["row", "field", "message"],
                ...job.errors.map((e) => [String(e.row), e.field ?? "", e.message]),
              ]),
            )
          }
        >
          Error report
        </Button>
      </div>
      <ul className="flex max-h-64 flex-col overflow-y-auto rounded-lg border border-line bg-surface text-small [&>li+li]:border-line-subtle [&>li+li]:border-t">
        {job.errors.map((e, i) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: errors can repeat row+field.
            key={`${e.row}-${e.field}-${i}`}
            className="grid grid-cols-[3.5rem_minmax(0,8rem)_minmax(0,1fr)] gap-3 px-3 py-2 max-sm:grid-cols-[3rem_minmax(0,1fr)]"
          >
            <span className="tabular text-fg-subtle">
              {e.row === 0 ? "Header" : `Row ${e.row}`}
            </span>
            <span className="truncate font-mono text-fg-muted max-sm:hidden">{e.field ?? "–"}</span>
            <span className="text-fg">
              <span className="font-mono text-fg-muted sm:hidden">
                {e.field ? `${e.field}: ` : ""}
              </span>
              {e.message}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ImportHistory({ jobs }: { jobs: HistoryJob[] }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (jobs.length === 0) {
    return (
      <EmptyState
        icon={<History />}
        title="No imports yet"
        action={
          <Link href={route("/data?tab=import")} className={buttonClass({ variant: "primary" })}>
            Import a CSV
          </Link>
        }
      >
        CSV imports and ingestion API calls show up here with their row counts and errors.
      </EmptyState>
    );
  }

  return (
    <>
      <Table className="hidden md:block" aria-label="Import jobs">
        <TableCaption>Import jobs, newest first</TableCaption>
        <TableHeader>
          <tr>
            <TableHead className="w-10">
              <span className="sr-only">Details</span>
            </TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Kind</TableHead>
            <TableHead numeric>Accepted</TableHead>
            <TableHead numeric>Rejected</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden lg:table-cell">By</TableHead>
            <TableHead>When</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {jobs.map((job) => {
            const expanded = open.has(job.id);
            const hasErrors = job.errors.length > 0;
            const panelId = `job-${job.id}-errors`;
            return (
              <Fragment key={job.id}>
                <TableRow
                  data-testid="import-history-row"
                  className={cn(expanded && "[&>td]:border-b-0")}
                >
                  <TableCell className="w-10 pr-0">
                    {hasErrors ? (
                      <button
                        type="button"
                        onClick={() => toggle(job.id)}
                        aria-expanded={expanded}
                        aria-controls={panelId}
                        className="focus-ring -ml-1.5 flex size-7 items-center justify-center rounded-md text-fg-subtle hover:bg-hover hover:text-fg"
                      >
                        <ChevronRight
                          className={cn("size-4 transition-transform", expanded && "rotate-90")}
                          aria-hidden="true"
                        />
                        <span className="sr-only">
                          {expanded ? "Hide" : "Show"} {job.errors.length} errors for{" "}
                          {job.filename === "api" ? "API import" : job.filename}
                        </span>
                      </button>
                    ) : null}
                  </TableCell>
                  <TableCell className="max-w-64">
                    <Source job={job} />
                  </TableCell>
                  <TableCell muted>{importKindLabel[job.kind]}</TableCell>
                  <TableCell numeric>{formatNumber(job.acceptedRows)}</TableCell>
                  <TableCell numeric className={cn(job.rejectedRows > 0 && "text-critical-fg")}>
                    {formatNumber(job.rejectedRows)}
                  </TableCell>
                  <TableCell>
                    <Badge tone={importStatusTone[job.status]} dot>
                      {importStatusLabel[job.status]}
                    </Badge>
                  </TableCell>
                  <TableCell muted className="hidden lg:table-cell">
                    <By job={job} />
                  </TableCell>
                  <TableCell muted className="whitespace-nowrap text-small">
                    <time dateTime={job.createdAt}>{formatDateTime(job.createdAt, "UTC")}</time>
                  </TableCell>
                </TableRow>
                {hasErrors && expanded ? (
                  <tr id={panelId}>
                    <td
                      colSpan={8}
                      className="border-line-subtle border-b bg-sunken/50 px-5 pt-1 pb-4"
                    >
                      <ErrorsList job={job} />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>

      <ul
        className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xs md:hidden [&>li+li]:border-line-subtle [&>li+li]:border-t"
        aria-label="Import jobs"
      >
        {jobs.map((job) => {
          const expanded = open.has(job.id);
          const panelId = `job-${job.id}-errors-m`;
          return (
            <li key={job.id} data-testid="import-history-row" className="px-4 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-fg">
                    <Source job={job} />
                  </p>
                  <p className="mt-0.5 text-caption text-fg-subtle">
                    {importKindLabel[job.kind]} ·{" "}
                    <time dateTime={job.createdAt}>{formatDateTime(job.createdAt, "UTC")}</time>
                  </p>
                </div>
                <Badge tone={importStatusTone[job.status]} dot>
                  {importStatusLabel[job.status]}
                </Badge>
              </div>
              <dl className="mt-2.5 grid grid-cols-3 gap-x-4 text-small">
                <div>
                  <dt className="text-caption text-fg-subtle">Accepted</dt>
                  <dd className="tabular text-fg">{formatNumber(job.acceptedRows)}</dd>
                </div>
                <div>
                  <dt className="text-caption text-fg-subtle">Rejected</dt>
                  <dd
                    className={cn("tabular", job.rejectedRows > 0 ? "text-critical-fg" : "text-fg")}
                  >
                    {formatNumber(job.rejectedRows)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-caption text-fg-subtle">By</dt>
                  <dd className="truncate text-fg">
                    <By job={job} />
                  </dd>
                </div>
              </dl>
              {job.errors.length > 0 ? (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="-ml-2.5 mt-2"
                    onClick={() => toggle(job.id)}
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    leadingIcon={
                      <ChevronRight
                        className={cn("transition-transform", expanded && "rotate-90")}
                        aria-hidden="true"
                      />
                    }
                  >
                    {expanded ? "Hide" : "Show"} {job.errors.length} errors
                  </Button>
                  {expanded ? (
                    <div id={panelId} className="mt-2">
                      <ErrorsList job={job} />
                    </div>
                  ) : null}
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
