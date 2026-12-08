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
