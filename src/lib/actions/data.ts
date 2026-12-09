"use server";

import { z } from "zod";
import { nowIso } from "@/lib/as-of";
import { getRepository } from "@/lib/data";
import { parseCsv, validateImport } from "@/lib/domain";
import { importKinds } from "@/lib/schemas";
import type { Connector, ImportError, ImportJob, ImportKind } from "@/lib/types";
import { requireWriter } from "./guard";
import { type ActionResult, failure, invalid } from "./result";
import { revalidateWorkspace } from "./revalidate";

const MAX_BYTES = 2_000_000;

const ImportInput = z.object({
  kind: z.enum(importKinds),
  filename: z.string().trim().min(1).max(255),
  csv: z.string().max(MAX_BYTES, "File is larger than 2 MB"),
  /** When true, only validate and return the preview (no writes). */
  dryRun: z.boolean().default(true),
});

export interface ImportPreview {
  kind: ImportKind;
  totalRows: number;
  validRows: number;
  errors: ImportError[];
  headers: string[];
  /** First 10 raw rows for the preview table. */
  sample: string[][];
  /** Present after a committed import. */
  job?: ImportJob;
}

/** Validate a CSV (dry run) or import its valid rows and record an import job. */
export async function runImport(input: unknown): Promise<ActionResult<ImportPreview>> {
  const parsed = ImportInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const user = await requireWriter();
  const repo = await getRepository();
  let csv: ReturnType<typeof parseCsv>;
  try {
    csv = parseCsv(parsed.data.csv);
  } catch (e) {
    return failure(e instanceof Error ? e.message : "Could not read the CSV file.");
  }
  const [partners, team] = await Promise.all([repo.listPartners(), repo.listTeam()]);
  const ctx = { partners, team, defaultOwnerId: user.id };
  const { kind } = parsed.data;

  const preview = (validRows: number, errors: ImportError[], totalRows: number): ImportPreview => ({
    kind,
    totalRows,
    validRows,
    errors,
    headers: csv.headers,
    sample: csv.rows.slice(0, 10),
  });

  try {
    let accepted = 0;
    let result: ImportPreview;
    if (kind === "daily_metrics") {
      const v = validateImport(kind, csv, ctx);
      result = preview(v.valid.length, v.errors, v.totalRows);
      if (!parsed.data.dryRun) accepted = await repo.upsertDailyMetrics(v.valid);
    } else if (kind === "contacts") {
      const v = validateImport(kind, csv, ctx);
      result = preview(v.valid.length, v.errors, v.totalRows);
      if (!parsed.data.dryRun)
        for (const c of v.valid) accepted += (await repo.addContact(c)) ? 1 : 0;
    } else {
      const v = validateImport(kind, csv, ctx);
      result = preview(v.valid.length, v.errors, v.totalRows);
      if (!parsed.data.dryRun) {
        for (const t of v.valid)
          accepted += (await repo.addTask({ ...t, source: "import" })) ? 1 : 0;
      }
    }
    if (parsed.data.dryRun) return { ok: true, data: result };

    const rejected = result.totalRows - accepted;
    const job = await repo.addImportJob({
      kind,
      filename: parsed.data.filename,
      totalRows: result.totalRows,
      acceptedRows: accepted,
      rejectedRows: rejected,
      status: accepted === 0 ? "failed" : rejected > 0 ? "partial" : "completed",
      errors: result.errors.slice(0, 50),
      createdBy: user.id,
    });
    revalidateWorkspace();
    return {
      ok: true,
      data: { ...result, job },
      message: `Imported ${accepted} of ${result.totalRows} rows`,
    };
  } catch {
    return failure("The import failed. No further rows were written.");
  }
}

/** Simulated connector sync: stamps lastSyncAt and adds a plausible record count. */
export async function syncConnector(id: unknown): Promise<ActionResult<Connector>> {
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return invalid(parsed.error);
  await requireWriter();
  const repo = await getRepository();
  const connector = (await repo.listConnectors()).find((c) => c.id === parsed.data);
  if (connector === undefined) return failure("Unknown connector.");
  if (connector.status === "disconnected") return failure("Connect it first.");
  const updated = await repo.updateConnector(connector.id, {
    status: "connected",
    lastSyncAt: nowIso(),
    recordsSynced: connector.recordsSynced + 50 + (connector.recordsSynced % 173),
  });
  revalidateWorkspace();
  return { ok: true, data: updated, message: `${connector.name} synced` };
}

/** Toggle a simulated connector between connected and disconnected. */
export async function setConnectorConnected(input: unknown): Promise<ActionResult<Connector>> {
  const parsed = z.object({ id: z.uuid(), connected: z.boolean() }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await requireWriter();
  const updated = await (await getRepository()).updateConnector(parsed.data.id, {
    status: parsed.data.connected ? "connected" : "disconnected",
    lastSyncAt: parsed.data.connected ? nowIso() : null,
  });
  revalidateWorkspace();
  return { ok: true, data: updated };
}
