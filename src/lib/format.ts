/** Typographic minus sign (U+2212), used instead of the hyphen for negative numbers. */
export const MINUS = "−";

function withMinus(text: string): string {
  return text.replace(/^-/, MINUS).replace(/-(?=\$|\d)/, MINUS);
}

const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const fullCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const compactNumber = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Fixed 3-letter month names (Intl "en-GB" renders September as "Sept"). */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parts(iso: string): { day: number; month: string; year: number } {
  const d = toDate(iso);
  return { day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()] ?? "", year: d.getUTCFullYear() };
}

function toDate(iso: string): Date {
  return new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
}

/** $12.4M, $850K, $0 */
export function formatCurrencyCompact(value: number): string {
  return withMinus(compactCurrency.format(value));
}

/** $1,234,567 */
export function formatCurrency(value: number): string {
  return withMinus(fullCurrency.format(value));
}

/** 12,345 */
export function formatNumber(value: number): string {
  return withMinus(integer.format(value));
}

/** 12.3K */
export function formatNumberCompact(value: number): string {
  return withMinus(compactNumber.format(value));
}

/** Fraction to percent with 1 decimal: 0.1234 → "12.3%". */
export function formatPercent(fraction: number, digits = 1): string {
  return withMinus(`${(fraction * 100).toFixed(digits)}%`);
}

/** Signed percent: 0.05 → "+5.0%", −0.12 → "−12.0%", 0 → "0.0%". */
export function formatSignedPercent(fraction: number, digits = 1): string {
  const rounded = Number((fraction * 100).toFixed(digits));
  if (rounded === 0) return `${(0).toFixed(digits)}%`;
  const sign = rounded > 0 ? "+" : MINUS;
  return `${sign}${Math.abs(rounded).toFixed(digits)}%`;
}

/** "9 Jan 2027" */
export function formatDate(iso: string): string {
  const p = parts(iso);
  return `${p.day} ${p.month} ${p.year}`;
}

/** "9 Jan" */
export function formatDateShort(iso: string): string {
  const p = parts(iso);
  return `${p.day} ${p.month}`;
}

/** "Jan" */
export function formatMonth(iso: string): string {
  return parts(iso).month;
}

/** "Jan 2027" */
export function formatMonthYear(iso: string): string {
  const p = parts(iso);
  return `${p.month} ${p.year}`;
}

/** "in 40 days", "tomorrow", "today", "3 days ago". */
export function formatRelativeDays(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  if (days > 0) return `in ${days} days`;
  return `${Math.abs(days)} days ago`;
}

/** "1 day", "12 days" */
export function formatDayCount(days: number): string {
  return `${days} ${Math.abs(days) === 1 ? "day" : "days"}`;
}

/** Capitalises the first letter: "neobank" → "Neobank". */
export function capitalize(text: string): string {
  return text.length === 0 ? text : `${text[0]?.toUpperCase() ?? ""}${text.slice(1)}`;
}

/** "Maya Lindqvist" → "ML"; single names → first two letters. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return (words[0] ?? "").slice(0, 2).toUpperCase();
  return `${words[0]?.[0] ?? ""}${words[words.length - 1]?.[0] ?? ""}`.toUpperCase();
}

/** "09:05" (24h) for a timestamp, in the viewer's time zone unless `timeZone` is given. */
export function formatTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(new Date(iso));
}

/** "30 Nov 2026, 09:05" */
export function formatDateTime(iso: string, timeZone?: string): string {
  return `${formatDate(iso)}, ${formatTime(iso, timeZone)}`;
}

/** Whole calendar days from `from` to `to` (dates or timestamps; positive when `to` is later). */
function dayDiff(from: string, to: string): number {
  const a = Date.parse(`${from.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${to.slice(0, 10)}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/**
 * Relative to a reference date (the demo's AS_OF by default):
 * "today", "tomorrow", "yesterday", "in 5 days", "3 days ago"; beyond ±30 days → "9 Jan".
 */
export function formatRelativeDate(iso: string, reference: string, maxDays = 30): string {
  const days = dayDiff(reference, iso);
  if (Math.abs(days) > maxDays) {
    return iso.slice(0, 4) === reference.slice(0, 4) ? formatDateShort(iso) : formatDate(iso);
  }
  return formatRelativeDays(days);
}

/** "Overdue by 3 days" / "Due today" / "Due tomorrow" / "Due in 4 days". */
export function formatDue(dueDate: string, reference: string): string {
  const days = dayDiff(reference, dueDate);
  if (days < 0) return `Overdue by ${formatDayCount(-days)}`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${formatDayCount(days)}`;
}
