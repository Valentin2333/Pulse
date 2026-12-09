import type {
  DailyMetric,
  ImportKind,
  NewContact,
  NewTask,
  Partner,
  TeamMember,
} from "@/lib/types";
import type { ImportSpec, ImportValidation, ParsedCsv } from "./types";

export const IMPORT_SPECS: Record<ImportKind, ImportSpec> = {} as Record<ImportKind, ImportSpec>;

/** RFC 4180 parser: quotes, escaped quotes, CRLF/LF, BOM, trailing newline. Skips blank lines. */
export function parseCsv(_text: string): ParsedCsv {
  throw new Error("not implemented");
}

/** Example CSV (header + 3 rows) for a kind, for the "download template" button. */
export function sampleCsv(_kind: ImportKind, _partners: Partner[]): string {
  throw new Error("not implemented");
}

export interface ImportContext {
  partners: Partner[];
  team: TeamMember[];
  /** Imported task owner when the row doesn't name one. */
  defaultOwnerId: string;
}

/**
 * Validates parsed rows for an import kind. Partners may be referenced by id or exact name
 * (case-insensitive); owners by email or name. Unknown/missing columns, bad numbers, dates and
 * enum values become row-level errors; valid rows are returned typed and zod-validated.
 */
export function validateImport(
  _kind: "daily_metrics",
  _csv: ParsedCsv,
  _ctx: ImportContext,
): ImportValidation<DailyMetric>;
export function validateImport(
  _kind: "contacts",
  _csv: ParsedCsv,
  _ctx: ImportContext,
): ImportValidation<NewContact>;
export function validateImport(
  _kind: "tasks",
  _csv: ParsedCsv,
  _ctx: ImportContext,
): ImportValidation<NewTask>;
export function validateImport(
  _kind: ImportKind,
  _csv: ParsedCsv,
  _ctx: ImportContext,
): ImportValidation<DailyMetric | NewContact | NewTask> {
  throw new Error("not implemented");
}
