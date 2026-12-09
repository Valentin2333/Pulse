"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Contact,
  Download,
  History,
  LineChart,
  RotateCcw,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, type RefObject, useEffect, useRef, useState, useTransition } from "react";
import { z } from "zod";
import { route } from "@/components/shell/nav-config";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { SectionHeader } from "@/components/ui/section-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { type ImportPreview, runImport } from "@/lib/actions/data";
import type { ImportSpec } from "@/lib/domain/types";
import { formatNumber } from "@/lib/format";
import { importKinds } from "@/lib/schemas";
import type { ImportKind } from "@/lib/types";
import { downloadText } from "./download";
import { CsvFileSchema, FileDropzone, type LoadedFile, MAX_CSV_BYTES } from "./file-dropzone";
import { ImportReview, summarise } from "./import-review";
import { Stepper } from "./import-stepper";
import { importStatusLabel, importStatusTone } from "./labels";

const STEPS = [
  { key: "type", label: "Choose type" },
  { key: "upload", label: "Upload" },
  { key: "review", label: "Review" },
  { key: "import", label: "Import" },
] as const;

const kindIcon: Record<ImportKind, ReactNode> = {
  daily_metrics: <LineChart />,
  contacts: <Contact />,
  tasks: <CalendarCheck2 />,
};

const nextStop: Record<ImportKind, { href: string; label: string }> = {
  daily_metrics: { href: "/partners", label: "Open the portfolio" },
  contacts: { href: "/partners", label: "Open the portfolio" },
  tasks: { href: "/tasks", label: "Open tasks" },
};

/** What is sent to the server action, checked before sending. */
const SubmitSchema = z.object({
  kind: z.enum(importKinds),
  filename: CsvFileSchema.shape.name,
  csv: z.string().max(MAX_CSV_BYTES, "The file is larger than 2 MB"),
});

export function ImportWizard({
  specs,
  samples,
}: {
  specs: Record<ImportKind, ImportSpec>;
  /** Template CSV per kind (header + 3 example rows with real partner names). */
  samples: Record<ImportKind, string>;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<ImportKind>("daily_metrics");
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  const spec = specs[kind];

  // Move focus to the new step's heading so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    headingRef.current?.focus();
  });

  const go = (next: number) => {
    setError(null);
    setStep(next);
  };

  const chooseKind = (next: ImportKind) => {
    setKind(next);
    setPreview(null);
  };

  const send = (dryRun: boolean) => {
    if (file === null) return;
    const input = SubmitSchema.safeParse({ kind, filename: file.name, csv: file.text });
    if (!input.success) {
      setError(input.error.issues[0]?.message ?? "This file can't be imported");
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await runImport({ ...input.data, dryRun });
      if (!res.ok) {
        const detail = res.fieldErrors ? Object.values(res.fieldErrors).flat()[0] : undefined;
        setError(detail ?? res.error);
        toast.error(dryRun ? "Validation failed" : "Import failed", { description: res.error });
        return;
      }
      if (dryRun) {
        setPreview(res.data);
        setStep(2);
        return;
      }
      setResult(res.data);
      setStep(3);
      const job = res.data.job;
      if (job === undefined || job.acceptedRows > 0) {
        toast.success(res.message ?? "Import complete");
      } else {
        toast.error("No rows were imported", { description: "Every row had errors." });
      }
      router.refresh();
    });
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    setStep(0);
  };

  const loadTemplate = () => {
    const text = samples[kind];
    setPreview(null);
    setFile({ name: `pulse-${kind.replace("_", "-")}-template.csv`, size: text.length, text });
  };

  return (
    <Card className="overflow-visible" data-testid="import-wizard" aria-label="CSV import">
      <div className="border-line border-b px-4 py-4 sm:px-5">
        <Stepper
          steps={[...STEPS]}
          current={step}
          onSelect={pending ? undefined : go}
          canSelect={() => step < 3}
        />
      </div>

      <div className="px-4 py-5 sm:px-5 sm:py-6">
        {step === 0 ? (
          <StepPanel
            id="type"
            headingRef={headingRef}
            title="What are you importing?"
            description="Pick the kind of data in your file. Each type has its own columns; download the template to start from the right layout."
          >
            <fieldset className="m-0 grid gap-2.5 border-0 p-0 md:grid-cols-3">
              <legend className="sr-only">Import type</legend>
              {importKinds.map((k) => {
                const s = specs[k];
                const checked = k === kind;
                return (
                  <label
                    key={k}
                    className={cn(
                      "relative flex cursor-pointer items-start gap-3 rounded-lg border bg-surface p-3.5 transition-[border-color,box-shadow,background-color] duration-150 has-focus-visible:outline-2 has-focus-visible:outline-ring has-focus-visible:outline-offset-2",
                      checked
                        ? "border-accent bg-accent-soft/50 shadow-[0_0_0_1px_var(--accent)]"
                        : "border-line hover:border-line-strong",
                    )}
                  >
                    <input
                      type="radio"
                      name="import-kind"
                      value={k}
                      checked={checked}
                      onChange={() => chooseKind(k)}
                      className="sr-only"
                    />
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg border [&_svg]:size-4.5",
                        checked
                          ? "border-accent-line bg-surface text-accent-fg"
                          : "border-line bg-sunken text-fg-subtle",
                      )}
                      aria-hidden="true"
                    >
                      {kindIcon[k]}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium text-fg">{s.label}</span>
                      <span className="mt-0.5 block text-fg-muted text-small">{s.description}</span>
                    </span>
                    <span
                      className={cn(
                        "absolute top-3 right-3 flex size-4 items-center justify-center rounded-full border",
                        checked ? "border-accent bg-accent" : "border-line-strong bg-surface",
                      )}
                      aria-hidden="true"
                    >
                      {checked ? <span className="size-1.5 rounded-full bg-white" /> : null}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <div className="mt-6">
              <SectionHeader
                title={`${spec.label} columns`}
                level={3}
                description="Column order doesn't matter. Extra columns are ignored with a warning."
                actions={
                  <Button
                    size="sm"
                    variant="secondary"
                    leadingIcon={<Download />}
                    onClick={() => {
                      downloadText(`pulse-${kind.replace("_", "-")}-template.csv`, samples[kind]);
                      toast.success("Template downloaded");
                    }}
                  >
                    <span className="max-sm:hidden">Download template</span>
                    <span className="sm:hidden">Template</span>
                  </Button>
                }
              />
              <ColumnSpec spec={spec} />
            </div>

            <StepActions>
              <Button variant="primary" trailingIcon={<ArrowRight />} onClick={() => go(1)}>
                Continue
              </Button>
            </StepActions>
          </StepPanel>
        ) : null}

        {step === 1 ? (
          <StepPanel
            id="upload"
            headingRef={headingRef}
            title={`Upload your ${spec.label.toLowerCase()} file`}
            description="Nothing is written yet: the next step validates every row and shows you the result first."
          >
            <FileDropzone
              file={file}
              disabled={pending}
              onFile={(f) => {
                setFile(f);
                setPreview(null);
                setError(null);
              }}
              onClear={() => {
                setFile(null);
                setPreview(null);
              }}
            />
            {file === null ? (
              <p className="mt-3 text-fg-subtle text-small">
                No file handy?{" "}
                <button
                  type="button"
                  onClick={loadTemplate}
                  className="focus-ring rounded-sm font-medium text-accent-fg hover:underline"
                >
                  Use the {spec.label.toLowerCase()} template
                </button>{" "}
                as a test file.
              </p>
            ) : null}
            <ErrorCallout error={error} />
            <StepActions>
              <Button variant="ghost" leadingIcon={<ArrowLeft />} onClick={() => go(0)}>
                Back
              </Button>
              <Button
                variant="primary"
                trailingIcon={pending ? undefined : <ArrowRight />}
                disabled={file === null}
                loading={pending}
                onClick={() => send(true)}
              >
                {pending ? "Validating…" : "Validate file"}
              </Button>
            </StepActions>
          </StepPanel>
        ) : null}

        {step === 2 && preview !== null && file !== null ? (
          <StepPanel
            id="review"
            headingRef={headingRef}
            title="Review before importing"
            description={
              <>
                <span className="font-medium text-fg">{file.name}</span> as{" "}
                {spec.label.toLowerCase()}. Valid rows will be imported; rows with errors are
                skipped.
              </>
            }
          >
            <ImportReview preview={preview} spec={spec} filename={file.name} />
            <ErrorCallout error={error} />
            <StepActions
              note={
                preview.validRows === 0
                  ? "Nothing to import: fix the errors and upload the file again."
                  : summarise(preview).rejected > 0
                    ? `${formatNumber(summarise(preview).rejected)} rows with errors will be skipped.`
                    : undefined
              }
            >
              <Button
                variant="ghost"
                leadingIcon={<ArrowLeft />}
                onClick={() => go(1)}
                disabled={pending}
              >
                <span className="max-sm:hidden">Upload a different file</span>
                <span className="sm:hidden">Back</span>
              </Button>
              <Button
                variant="primary"
                leadingIcon={<Upload />}
                disabled={preview.validRows === 0}
                loading={pending}
                onClick={() => send(false)}
              >
                {pending
                  ? "Importing…"
                  : `Import ${formatNumber(preview.validRows)} ${preview.validRows === 1 ? "row" : "rows"}`}
              </Button>
            </StepActions>
          </StepPanel>
        ) : null}

        {step === 3 && result !== null ? (
          <StepPanel
            id="import"
            headingRef={headingRef}
            title={
              result.job && result.job.acceptedRows === 0
                ? "Nothing was imported"
                : "Import complete"
            }
          >
            <ImportDone result={result} filename={file?.name ?? "import.csv"} kind={kind} />
            <StepActions>
              <Button variant="ghost" leadingIcon={<RotateCcw />} onClick={reset}>
                Import another file
              </Button>
              <Link
                href={route("/data?tab=history")}
                className={buttonClass({ variant: "secondary" })}
              >
                <History className="size-4" aria-hidden="true" />
                View import history
              </Link>
              <Link
                href={route(nextStop[kind].href)}
                className={buttonClass({ variant: "primary" })}
              >
                {nextStop[kind].label}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </StepActions>
          </StepPanel>
        ) : null}
      </div>
    </Card>
  );
}

function StepPanel({
  id,
  title,
  description,
  headingRef,
  children,
}: {
  id: (typeof STEPS)[number]["key"];
  title: string;
  description?: ReactNode;
  headingRef: RefObject<HTMLHeadingElement | null>;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`import-step-${id}-title`} data-testid={`import-step-${id}`}>
      <div className="mb-5">
        <h2
          id={`import-step-${id}-title`}
          ref={headingRef}
          tabIndex={-1}
          className="text-fg text-h2 outline-none"
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-1 max-w-2xl text-pretty text-fg-muted text-small">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function StepActions({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <div className="mt-6 flex flex-col gap-3 border-line border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-fg-subtle text-small" aria-live="polite">
        {note}
      </p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center [&>*]:max-sm:w-full">
        {children}
      </div>
    </div>
  );
}

function ErrorCallout({ error }: { error: string | null }) {
  if (error === null) return null;
  return (
    <Callout tone="critical" role="alert" className="mt-4" title="Something went wrong">
      {error}
    </Callout>
  );
}

function ColumnSpec({ spec }: { spec: ImportSpec }) {
  return (
    <>
      <Table className="hidden md:block" aria-label={`${spec.label} column specification`}>
        <TableHeader>
          <tr>
            <TableHead>Column</TableHead>
            <TableHead>Required</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Example</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {spec.columns.map((c) => (
            <TableRow key={c.name}>
              <TableCell className="h-11 whitespace-nowrap py-2 font-medium font-mono text-small">
                {c.name}
              </TableCell>
              <TableCell className="h-11 py-2">
                {c.required ? (
                  <Badge tone="accent" size="sm">
                    Required
                  </Badge>
                ) : (
                  <span className="text-fg-subtle text-small">Optional</span>
                )}
              </TableCell>
              <TableCell muted className="h-11 py-2 text-small">
                {c.description}
              </TableCell>
              <TableCell className="h-11 whitespace-nowrap py-2 font-mono text-fg-muted text-small">
                {c.example}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ul
        className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface md:hidden [&>li+li]:border-line-subtle [&>li+li]:border-t"
        aria-label={`${spec.label} column specification`}
      >
        {spec.columns.map((c) => (
          <li key={c.name} className="px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium font-mono text-fg text-small">{c.name}</span>
              {c.required ? (
                <Badge tone="accent" size="sm">
                  Required
                </Badge>
              ) : (
                <span className="text-caption text-fg-subtle">Optional</span>
              )}
            </div>
            <p className="mt-1 text-fg-muted text-small">{c.description}</p>
            <p className="mt-0.5 text-caption text-fg-subtle">
              e.g. <span className="font-mono">{c.example}</span>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

function ImportDone({
  result,
  filename,
  kind,
}: {
  result: ImportPreview;
  filename: string;
  kind: ImportKind;
}) {
  const job = result.job;
  const accepted = job?.acceptedRows ?? result.validRows;
  const rejected = job?.rejectedRows ?? result.totalRows - result.validRows;
  const status = job?.status ?? "completed";
  const ok = accepted > 0;
  return (
    <div className="flex flex-col gap-4">
      <div
        role="status"
        className={cn(
          "flex flex-col items-start gap-4 rounded-xl border p-5 sm:flex-row sm:items-center",
          ok
            ? "border-positive-line bg-positive-soft/60"
            : "border-critical-line bg-critical-soft/60",
        )}
      >
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-full",
            ok ? "bg-positive text-white" : "bg-critical-solid text-white",
          )}
          aria-hidden="true"
        >
          <CheckCircle2 className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-fg text-h3">
            {formatNumber(accepted)} of {formatNumber(result.totalRows)} rows imported
          </p>
          <p className="mt-0.5 text-fg-muted text-small">
            From <span className="font-medium text-fg">{filename}</span>
            {rejected > 0 ? ` · ${formatNumber(rejected)} skipped because of errors` : ""}
            {kind === "daily_metrics" ? " · existing days for the same partner were replaced" : ""}
          </p>
        </div>
        <Badge tone={importStatusTone[status]} dot>
          {importStatusLabel[status]}
        </Badge>
      </div>
      {rejected > 0 ? (
        <p className="text-fg-muted text-small">
          The skipped rows and their errors are saved with this job in the import history.
        </p>
      ) : null}
    </div>
  );
}
