"use client";

import { AlertTriangle, CheckCircle2, Download, FileWarning, Rows3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { cn } from "@/components/ui/cn";
import { SectionHeader } from "@/components/ui/section-header";
import { StatGrid, StatTile } from "@/components/ui/stat-tile";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ImportPreview } from "@/lib/actions/data";
import { MAX_IMPORT_ERRORS, toCsv } from "@/lib/domain/csv";
import type { ImportSpec } from "@/lib/domain/types";
import { formatNumber } from "@/lib/format";
import { downloadText } from "./download";

export function summarise(preview: ImportPreview) {
  const warnings = preview.errors.filter((e) => e.row === 0);
  const rowErrors = preview.errors.filter((e) => e.row > 0);
  const errorRows = new Set(rowErrors.map((e) => e.row));
  const rejected = Math.max(0, preview.totalRows - preview.validRows);
  return { warnings, rowErrors, errorRows, rejected };
}

export function errorReportCsv(preview: ImportPreview): string {
  return toCsv([
    ["row", "field", "message"],
    ...preview.errors.map((e) => [String(e.row), e.field ?? "", e.message]),
  ]);
}

/** Step 3: totals, column check, sample rows and row-level errors from the dry run. */
export function ImportReview({
  preview,
  spec,
  filename,
}: {
  preview: ImportPreview;
  spec: ImportSpec;
  filename: string;
}) {
  const { warnings, rowErrors, errorRows, rejected } = summarise(preview);
  const known = new Set(spec.columns.map((c) => c.name));
  const present = new Set(preview.headers);
  const unknownHeaders = preview.headers.filter((h) => h !== "" && !known.has(h));
  const missingRequired = spec.columns.filter((c) => c.required && !present.has(c.name));
  const capped = preview.errors.length >= MAX_IMPORT_ERRORS;
  const base = filename.replace(/\.csv$/i, "");

  return (
    <div className="flex flex-col gap-6">
      <StatGrid columns={4}>
        <StatTile
          label="Rows in file"
          value={formatNumber(preview.totalRows)}
          icon={<Rows3 />}
          hint="excluding the header"
        />
        <StatTile
          label="Ready to import"
          value={
            <span className={preview.validRows > 0 ? "text-positive-fg" : undefined}>
              {formatNumber(preview.validRows)}
            </span>
          }
          icon={<CheckCircle2 />}
          hint={
            preview.totalRows > 0
              ? `${Math.round((preview.validRows / preview.totalRows) * 100)}% of rows`
              : "no data rows"
          }
        />
        <StatTile
          label="Rows with errors"
          value={
            <span className={rejected > 0 ? "text-critical-fg" : undefined}>
              {formatNumber(rejected)}
            </span>
          }
          icon={<FileWarning />}
          hint={rejected > 0 ? "will be skipped" : "nothing to fix"}
        />
        <StatTile
          label="Column warnings"
          value={formatNumber(warnings.length)}
          icon={<AlertTriangle />}
          hint={warnings.length > 0 ? "columns ignored" : "all columns recognised"}
        />
      </StatGrid>

      <section aria-labelledby="import-columns">
        <SectionHeader
          id="import-columns"
          title="Columns"
          level={3}
          description="Headers are matched case-insensitively; spaces and dashes count as underscores."
        />
        <ul className="flex flex-wrap gap-1.5" aria-label="Columns found in the file">
          {spec.columns.map((c) => {
            const found = present.has(c.name);
            return (
              <li key={c.name}>
                <Badge
                  tone={found ? "positive" : c.required ? "critical" : "neutral"}
                  variant={found ? "soft" : "outline"}
                  className="font-mono"
                >
                  {c.name}
                  <span className="sr-only">
                    {found
                      ? " (found)"
                      : c.required
                        ? " (required, missing)"
                        : " (optional, not in file)"}
                  </span>
                </Badge>
              </li>
            );
          })}
          {unknownHeaders.map((h) => (
            <li key={`unknown-${h}`}>
              <Badge tone="warning" variant="soft" className="font-mono line-through">
                {h}
                <span className="sr-only"> (unknown column, ignored)</span>
              </Badge>
            </li>
          ))}
        </ul>
        {missingRequired.length > 0 ? (
          <Callout tone="critical" className="mt-3" title="Required columns are missing">
            Add {missingRequired.map((c) => c.name).join(", ")} to the header row, or download the
            template from step 1 to start from the right layout.
          </Callout>
        ) : null}
        {warnings.length > 0 ? (
          <Callout tone="warning" className="mt-3" title="Some columns will be ignored">
            <ul className="list-disc pl-4">
              {warnings.map((w) => (
                <li key={`${w.field}-${w.message}`}>{w.message}</li>
              ))}
            </ul>
          </Callout>
        ) : null}
      </section>

      {preview.sample.length > 0 ? (
        <section aria-labelledby="import-sample">
          <SectionHeader
            id="import-sample"
            title="Sample rows"
            level={3}
            description={`First ${preview.sample.length} of ${formatNumber(preview.totalRows)} rows as read from the file.`}
          />
          <Table maxHeight="22rem" aria-labelledby="import-sample">
            <TableHeader>
              <tr>
                <TableHead numeric className="w-12">
                  Row
                </TableHead>
                {preview.headers.map((h, i) => (
                  <TableHead
                    // biome-ignore lint/suspicious/noArrayIndexKey: headers may repeat; position is the identity.
                    key={`${h}-${i}`}
                    className={cn("font-mono", !known.has(h) && "text-warning-fg line-through")}
                  >
                    {h || "(blank)"}
                  </TableHead>
                ))}
              </tr>
            </TableHeader>
            <TableBody>
              {preview.sample.map((row, r) => {
                const rowNumber = r + 1;
                const bad = errorRows.has(rowNumber);
                return (
                  <TableRow
                    // biome-ignore lint/suspicious/noArrayIndexKey: rows have no id; order is fixed.
                    key={r}
                    className={cn(bad && "[&>td]:bg-critical-soft/50")}
                  >
                    <TableCell numeric muted className="h-10 py-1.5">
                      <span className="inline-flex items-center gap-1">
                        {bad ? (
                          <AlertTriangle className="size-3.5 text-critical-fg" aria-hidden="true" />
                        ) : null}
                        {rowNumber}
                        {bad ? <span className="sr-only"> (has errors)</span> : null}
                      </span>
                    </TableCell>
                    {preview.headers.map((h, c) => (
                      <TableCell
                        // biome-ignore lint/suspicious/noArrayIndexKey: cells are positional.
                        key={`${h}-${c}`}
                        className="h-10 max-w-56 truncate whitespace-nowrap py-1.5 text-small"
                        title={row[c]}
                      >
                        {row[c] === undefined || row[c] === "" ? (
                          <span className="text-fg-disabled">–</span>
                        ) : (
                          row[c]
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      ) : null}

      <section aria-labelledby="import-errors-title" data-testid="import-errors">
        <SectionHeader
          id="import-errors-title"
          title="Row errors"
          count={rowErrors.length}
          level={3}
          description={
            rowErrors.length === 0
              ? "Every row passed validation."
              : `${formatNumber(errorRows.size)} ${errorRows.size === 1 ? "row has" : "rows have"} problems. Fix them in your file and upload again, or import the valid rows now.`
          }
          actions={
            preview.errors.length > 0 ? (
              <Button
                size="sm"
                variant="secondary"
                leadingIcon={<Download />}
                onClick={() =>
                  downloadText(`${base || "import"}-errors.csv`, errorReportCsv(preview))
                }
              >
                <span className="max-sm:hidden">Download error report</span>
                <span className="sm:hidden">Errors CSV</span>
              </Button>
            ) : null
          }
        />
        {rowErrors.length === 0 ? (
          <Callout tone="positive" icon={<CheckCircle2 />}>
            No row-level errors found. All {formatNumber(preview.validRows)} rows can be imported.
          </Callout>
        ) : (
          <>
            <Table maxHeight="24rem" aria-labelledby="import-errors-title">
              <TableCaption>Validation errors by row</TableCaption>
              <TableHeader>
                <tr>
                  <TableHead numeric className="w-16">
                    Row
                  </TableHead>
                  <TableHead className="w-40">Field</TableHead>
                  <TableHead>Message</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {rowErrors.map((e, i) => (
                  <TableRow
                    // biome-ignore lint/suspicious/noArrayIndexKey: several errors can share row+field.
                    key={`${e.row}-${e.field}-${i}`}
                  >
                    <TableCell numeric className="h-10 py-1.5 font-medium">
                      {e.row}
                    </TableCell>
                    <TableCell className="h-10 py-1.5 font-mono text-small">
                      {e.field ?? <span className="text-fg-subtle">row</span>}
                    </TableCell>
                    <TableCell className="h-10 py-1.5 text-small">{e.message}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {capped ? (
              <p className="mt-2 text-caption text-fg-subtle">
                Showing the first {MAX_IMPORT_ERRORS} problems. Fix these and validate again to see
                the rest.
              </p>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
