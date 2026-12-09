import type { z } from "zod";
import { addDays } from "@/lib/as-of";
import {
  contactRoles,
  DailyMetricSchema,
  fundingAssets,
  NewContactSchema,
  NewTaskSchema,
  sentiments,
  taskPriorities,
} from "@/lib/schemas";
import type {
  DailyMetric,
  ImportError,
  ImportKind,
  NewContact,
  NewTask,
  Partner,
  TeamMember,
} from "@/lib/types";
import type { ImportSpec, ImportValidation, ParsedCsv } from "./types";

/** Row-level errors are capped at this many per import. */
export const MAX_IMPORT_ERRORS = 200;

export const IMPORT_SPECS: Record<ImportKind, ImportSpec> = {
  daily_metrics: {
    kind: "daily_metrics",
    label: "Daily metrics",
    description:
      "One row per partner per day. Existing rows for the same partner and date are replaced.",
    columns: [
      {
        name: "partner",
        required: true,
        description: "Partner id or exact name",
        example: "Acme Pay",
      },
      { name: "date", required: true, description: "ISO date (YYYY-MM-DD)", example: "2026-11-29" },
      {
        name: "card_spend_usd",
        required: true,
        description: "Card spend in USD",
        example: "48250.75",
      },
      {
        name: "active_cards",
        required: true,
        description: "Cards with a transaction that day",
        example: "1820",
      },
      { name: "transactions", required: true, description: "Card transactions", example: "5230" },
      {
        name: "decline_rate",
        required: true,
        description: "Declined share of transactions, as 0.045 or 4.5%",
        example: "4.5%",
      },
      {
        name: "stablecoin_funding_usd",
        required: true,
        description: "Stablecoin funding received in USD",
        example: "50000",
      },
      {
        name: "funding_asset",
        required: true,
        description: `Funding stablecoin: ${fundingAssets.join(", ")}`,
        example: "USDC",
      },
      {
        name: "physical_card_spend_share",
        required: false,
        description: "Share of spend on physical cards, as 0.2 or 20% (default 0)",
        example: "0.2",
      },
    ],
  },
  contacts: {
    kind: "contacts",
    label: "Contacts",
    description: "Partner stakeholders. Each row adds a contact to the named partner.",
    columns: [
      {
        name: "partner",
        required: true,
        description: "Partner id or exact name",
        example: "Acme Pay",
      },
      { name: "name", required: true, description: "Full name", example: "Jordan Reyes" },
      { name: "title", required: true, description: "Job title", example: "Head of Payments" },
      { name: "email", required: true, description: "Work email", example: "jordan@acme.example" },
      {
        name: "role",
        required: true,
        description: `One of: ${contactRoles.join(", ")}`,
        example: "champion",
      },
      {
        name: "sentiment",
        required: false,
        description: `One of: ${sentiments.join(", ")} (default neutral)`,
        example: "positive",
      },
      {
        name: "is_primary",
        required: false,
        description: "true / false, yes / no, 1 / 0 (default false)",
        example: "true",
      },
    ],
  },
  tasks: {
    kind: "tasks",
    label: "Tasks",
    description: "Follow-ups and reminders. Owners default to you when owner_email is empty.",
    columns: [
      {
        name: "partner",
        required: false,
        description: "Partner id or exact name (empty = not tied to an account)",
        example: "Acme Pay",
      },
      { name: "title", required: true, description: "What needs doing", example: "Send QBR deck" },
      {
        name: "due_date",
        required: true,
        description: "ISO date (YYYY-MM-DD)",
        example: "2026-12-05",
      },
      {
        name: "priority",
        required: false,
        description: `One of: ${taskPriorities.join(", ")} (default med)`,
        example: "high",
      },
      {
        name: "owner_email",
        required: false,
        description: "Team member email or name (default: you)",
        example: "maya@pulse.example",
      },
      {
        name: "description",
        required: false,
        description: "Details",
        example: "Include Q4 numbers",
      },
      {
        name: "remind_at",
        required: false,
        description: "Reminder as ISO date or date-time (dates remind at 09:00 UTC)",
        example: "2026-12-04T09:00:00Z",
      },
    ],
  },
};

// ---- Parsing ----

function normaliseHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

/** RFC 4180 parser: quotes, escaped quotes, CRLF/LF, BOM, trailing newline. Skips blank lines. */
export function parseCsv(text: string): ParsedCsv {
  const input = text.startsWith("﻿") ? text.slice(1) : text;
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let inQuotes = false;
  let quoteStartLine = 0;
  let line = 1;
  let i = 0;
  const endRecord = () => {
    record.push(field);
    field = "";
    if (!(record.length === 1 && record[0]?.trim() === "")) records.push(record);
    record = [];
  };
  while (i < input.length) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      if (ch === "\n") line += 1;
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"' && field.trim() === "") {
      // Opening quote; tolerate whitespace before it.
      field = "";
      inQuotes = true;
      quoteStartLine = line;
    } else if (ch === ",") {
      record.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && input[i + 1] === "\n") i += 1;
      endRecord();
      line += 1;
    } else {
      field += ch;
    }
    i += 1;
  }
  if (inQuotes) {
    throw new Error(`Unterminated quoted field starting on line ${quoteStartLine}.`);
  }
  if (field !== "" || record.length > 0) endRecord();

  const [header, ...rows] = records;
  if (header === undefined || header.every((h) => h.trim() === "")) {
    throw new Error("The file is empty. Add a header row and at least one data row.");
  }
  return { headers: header.map(normaliseHeader), rows };
}

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Serialises rows to CSV (CRLF line endings, quoting only where needed). */
export function toCsv(rows: string[][]): string {
  return `${rows.map((r) => r.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

/** Example CSV (header + 3 rows) for a kind, for the "download template" button. */
export function sampleCsv(kind: ImportKind, partners: Partner[]): string {
  const live = partners.filter((p) => p.status !== "churned");
  const names = [0, 1, 2].map((i) => live[i % Math.max(live.length, 1)]?.name ?? "Acme Pay");
  const header = IMPORT_SPECS[kind].columns.map((c) => c.name);
  const date = "2026-11-29";
  const rows: Record<ImportKind, string[][]> = {
    daily_metrics: [
      [names[0] ?? "", date, "48250.75", "1820", "5230", "4.5%", "50000", "USDC", "0.2"],
      [names[1] ?? "", date, "12900", "640", "1475", "0.031", "15000", "EURC", ""],
      [
        names[2] ?? "",
        addDays(date, -1),
        "230400.10",
        "9100",
        "26800",
        "2.2%",
        "250000",
        "USDT",
        "35%",
      ],
    ],
    contacts: [
      [
        names[0] ?? "",
        "Jordan Reyes",
        "Head of Payments",
        "jordan.reyes@example.com",
        "champion",
        "positive",
        "true",
      ],
      [
        names[1] ?? "",
        "Priya Natarajan",
        "CFO",
        "priya.natarajan@example.com",
        "decision_maker",
        "neutral",
        "false",
      ],
      [
        names[2] ?? "",
        "Tomás Ibarra",
        "VP Engineering",
        "tomas.ibarra@example.com",
        "technical",
        "",
        "",
      ],
    ],
    tasks: [
      [
        names[0] ?? "",
        "Send QBR deck",
        "2026-12-05",
        "high",
        "",
        "Include Q4 spend and decline trends",
        "2026-12-04",
      ],
      [names[1] ?? "", "Confirm renewal signatory", "2026-12-10", "med", "", "", ""],
      [
        "",
        "Prepare team forecast",
        "2026-12-12",
        "low",
        "",
        "Internal, not tied to an account",
        "",
      ],
    ],
  };
  return toCsv([header, ...rows[kind]]);
}

// ---- Validation ----

export interface ImportContext {
  partners: Partner[];
  team: TeamMember[];
  /** Imported task owner when the row doesn't name one. */
  defaultOwnerId: string;
}

type Row = Record<string, string>;

class RowErrors {
  readonly list: ImportError[] = [];
  add(row: number, field: string | null, message: string): void {
    if (this.list.length < MAX_IMPORT_ERRORS) this.list.push({ row, field, message });
  }
}

/** Parses "1,234.5", "$1,234", "4.5%" (as a fraction when `percent`). */
function parseNumber(raw: string, percent = false): number | null {
  const text = raw.trim().replace(/[$,\s]/g, "");
  if (text === "") return null;
  const isPct = text.endsWith("%");
  const n = Number(isPct ? text.slice(0, -1) : text);
  if (!Number.isFinite(n)) return null;
  if (isPct) return percent ? n / 100 : null;
  return n;
}

function parseBool(raw: string): boolean | null {
  const v = raw.trim().toLowerCase();
  if (v === "") return false;
  if (["true", "yes", "y", "1"].includes(v)) return true;
  if (["false", "no", "n", "0"].includes(v)) return false;
  return null;
}

function partnerResolver(partners: Partner[]): (ref: string) => Partner | undefined {
  const byId = new Map(partners.map((p) => [p.id.toLowerCase(), p]));
  const byName = new Map(partners.map((p) => [p.name.trim().toLowerCase(), p]));
  return (ref) => {
    const key = ref.trim().toLowerCase();
    return byId.get(key) ?? byName.get(key);
  };
}

function memberResolver(team: TeamMember[]): (ref: string) => TeamMember | undefined {
  return (ref) => {
    const key = ref.trim().toLowerCase();
    return team.find((m) => m.email.toLowerCase() === key || m.name.toLowerCase() === key);
  };
}

const METRIC_FIELDS: Record<string, string> = {
  partnerId: "partner",
  date: "date",
  cardSpendUsd: "card_spend_usd",
  activeCards: "active_cards",
  transactions: "transactions",
  declineRate: "decline_rate",
  stablecoinFundingUsd: "stablecoin_funding_usd",
  fundingAsset: "funding_asset",
  physicalCardSpendShare: "physical_card_spend_share",
};

const CONTACT_FIELDS: Record<string, string> = {
  partnerId: "partner",
  name: "name",
  title: "title",
  email: "email",
  role: "role",
  sentiment: "sentiment",
  isPrimary: "is_primary",
};

const TASK_FIELDS: Record<string, string> = {
  partnerId: "partner",
  ownerId: "owner_email",
  title: "title",
  description: "description",
  dueDate: "due_date",
  remindAt: "remind_at",
  priority: "priority",
};

const PLACEHOLDER_ID = "00000000-0000-4000-8000-000000000000";

/** Adds zod issues for fields that don't already have an error on this row. */
function addSchemaIssues(
  errors: RowErrors,
  row: number,
  before: number,
  error: z.ZodError,
  fieldNames: Record<string, string>,
): void {
  const reported = new Set(errors.list.slice(before).map((e) => e.field));
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    const field = fieldNames[key] ?? (key || null);
    if (!reported.has(field)) {
      errors.add(row, field, issue.message);
      reported.add(field);
    }
  }
}

function validateMetricRow(
  row: Row,
  n: number,
  errors: RowErrors,
  seen: Map<string, number>,
  findPartner: (ref: string) => Partner | undefined,
): DailyMetric | null {
  const before = errors.list.length;
  const partner = findPartner(row.partner ?? "");
  if (partner === undefined) errors.add(n, "partner", `Unknown partner "${row.partner ?? ""}"`);
  const num = (field: string, percent = false): number | undefined => {
    const raw = row[field] ?? "";
    if (raw.trim() === "") return percent && field === "physical_card_spend_share" ? 0 : undefined;
    const value = parseNumber(raw, percent);
    if (value === null) errors.add(n, field, `"${raw}" is not a number`);
    return value ?? undefined;
  };
  const parsed = DailyMetricSchema.safeParse({
    partnerId: partner?.id ?? PLACEHOLDER_ID,
    date: row.date?.trim(),
    cardSpendUsd: num("card_spend_usd"),
    activeCards: num("active_cards"),
    transactions: num("transactions"),
    declineRate: num("decline_rate", true),
    stablecoinFundingUsd: num("stablecoin_funding_usd"),
    fundingAsset: row.funding_asset?.trim().toUpperCase(),
    physicalCardSpendShare: num("physical_card_spend_share", true),
  });
  if (!parsed.success) addSchemaIssues(errors, n, before, parsed.error, METRIC_FIELDS);
  if (!parsed.success || errors.list.length > before) return null;
  const key = `${parsed.data.partnerId}|${parsed.data.date}`;
  const first = seen.get(key);
  if (first !== undefined) {
    errors.add(n, "date", `Duplicate of row ${first} (same partner and date)`);
    return null;
  }
  seen.set(key, n);
  return parsed.data;
}

function validateContactRow(
  row: Row,
  n: number,
  errors: RowErrors,
  findPartner: (ref: string) => Partner | undefined,
): NewContact | null {
  const before = errors.list.length;
  let ok = true;
  const partner = findPartner(row.partner ?? "");
  if (partner === undefined) {
    errors.add(n, "partner", row.partner ? `Unknown partner "${row.partner}"` : "Required");
    ok = false;
  }
  const isPrimary = parseBool(row.is_primary ?? "");
  if (isPrimary === null) {
    errors.add(n, "is_primary", `"${row.is_primary}" is not true or false`);
    ok = false;
  }
  const sentiment = row.sentiment?.trim().toLowerCase();
  const parsed = NewContactSchema.safeParse({
    partnerId: partner?.id ?? PLACEHOLDER_ID,
    name: row.name ?? "",
    title: row.title ?? "",
    email: row.email?.trim() ?? "",
    role: row.role?.trim().toLowerCase(),
    sentiment: sentiment === "" ? undefined : sentiment,
    isPrimary: isPrimary ?? false,
  });
  if (!parsed.success) {
    addSchemaIssues(errors, n, before, parsed.error, CONTACT_FIELDS);
    return null;
  }
  return ok ? parsed.data : null;
}

function validateTaskRow(
  row: Row,
  n: number,
  ctx: ImportContext,
  errors: RowErrors,
  findPartner: (ref: string) => Partner | undefined,
  findMember: (ref: string) => TeamMember | undefined,
): NewTask | null {
  const before = errors.list.length;
  let ok = true;
  let partnerId: string | null = null;
  if (row.partner?.trim()) {
    const partner = findPartner(row.partner);
    if (partner === undefined) {
      errors.add(n, "partner", `Unknown partner "${row.partner}"`);
      ok = false;
    } else partnerId = partner.id;
  }
  let ownerId = ctx.defaultOwnerId;
  if (row.owner_email?.trim()) {
    const member = findMember(row.owner_email);
    if (member === undefined) {
      errors.add(n, "owner_email", `No team member with email or name "${row.owner_email}"`);
      ok = false;
    } else ownerId = member.id;
  }
  const remindRaw = row.remind_at?.trim() ?? "";
  let remindAt: string | null = null;
  if (remindRaw !== "") {
    remindAt = /^\d{4}-\d{2}-\d{2}$/.test(remindRaw) ? `${remindRaw}T09:00:00.000Z` : remindRaw;
  }
  const priority = row.priority?.trim().toLowerCase();
  const parsed = NewTaskSchema.safeParse({
    partnerId,
    ownerId,
    title: row.title ?? "",
    description: row.description ?? "",
    dueDate: row.due_date?.trim(),
    remindAt,
    priority: priority === "" ? undefined : priority === "medium" ? "med" : priority,
    source: "import",
  });
  if (!parsed.success) {
    addSchemaIssues(errors, n, before, parsed.error, TASK_FIELDS);
    return null;
  }
  return ok ? parsed.data : null;
}

/**
 * Validates parsed rows for an import kind. Partners may be referenced by id or exact name
 * (case-insensitive); owners by email or name. Unknown/missing columns, bad numbers, dates and
 * enum values become row-level errors; valid rows are returned typed and zod-validated.
 * Missing required columns fail every row with one file-level error (row 0).
 */
export function validateImport(
  kind: "daily_metrics",
  csv: ParsedCsv,
  ctx: ImportContext,
): ImportValidation<DailyMetric>;
export function validateImport(
  kind: "contacts",
  csv: ParsedCsv,
  ctx: ImportContext,
): ImportValidation<NewContact>;
export function validateImport(
  kind: "tasks",
  csv: ParsedCsv,
  ctx: ImportContext,
): ImportValidation<NewTask>;
export function validateImport(
  kind: ImportKind,
  csv: ParsedCsv,
  ctx: ImportContext,
): ImportValidation<DailyMetric | NewContact | NewTask>;
export function validateImport(
  kind: ImportKind,
  csv: ParsedCsv,
  ctx: ImportContext,
): ImportValidation<DailyMetric | NewContact | NewTask> {
  const spec = IMPORT_SPECS[kind];
  const errors = new RowErrors();
  const headers = csv.headers.map(normaliseHeader);
  const known = new Set(spec.columns.map((c) => c.name));
  const missingColumns = spec.columns.filter((c) => c.required && !headers.includes(c.name));
  const result = {
    kind,
    totalRows: csv.rows.length,
    valid: [] as (DailyMetric | NewContact | NewTask)[],
  };
  if (missingColumns.length > 0) {
    for (const c of missingColumns) errors.add(0, c.name, `Missing required column "${c.name}"`);
    return { ...result, errors: errors.list };
  }
  for (const h of headers) {
    if (h !== "" && !known.has(h)) errors.add(0, h, `Unknown column "${h}" was ignored`);
  }

  const findPartner = partnerResolver(ctx.partners);
  const findMember = memberResolver(ctx.team);
  const seen = new Map<string, number>();
  csv.rows.forEach((cells, index) => {
    const n = index + 1;
    if (cells.length > headers.length && cells.slice(headers.length).some((c) => c.trim() !== "")) {
      errors.add(n, null, `Row has ${cells.length} values but the header has ${headers.length}`);
      return;
    }
    const row: Row = {};
    headers.forEach((h, i) => {
      row[h] = cells[i] ?? "";
    });
    for (const c of spec.columns) {
      if (c.required && (row[c.name] ?? "").trim() === "") {
        errors.add(n, c.name, "Required");
      }
    }
    if (spec.columns.some((c) => c.required && (row[c.name] ?? "").trim() === "")) return;
    const value =
      kind === "daily_metrics"
        ? validateMetricRow(row, n, errors, seen, findPartner)
        : kind === "contacts"
          ? validateContactRow(row, n, errors, findPartner)
          : validateTaskRow(row, n, ctx, errors, findPartner, findMember);
    if (value !== null) result.valid.push(value);
  });
  return { ...result, errors: errors.list };
}
