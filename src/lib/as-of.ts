/**
 * Every simulated record and every metric is anchored to this date instead of the clock,
 * so alerts, scores and screenshots are identical on every run.
 */
export const AS_OF = "2026-11-30";

const DAY_MS = 86_400_000;

function toUtc(isoDate: string): number {
  return Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`);
}

/** Adds `days` (may be negative) to an ISO date and returns an ISO date. */
export function addDays(isoDate: string, days: number): string {
  return new Date(toUtc(isoDate) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (positive when `to` is later). Accepts dates or timestamps. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/** First day of the month of `isoDate`, e.g. "2026-11-01". */
export function monthStart(isoDate: string): string {
  return `${isoDate.slice(0, 7)}-01`;
}

/** Adds `months` to a month start date, e.g. addMonths("2026-11-01", -12) === "2025-11-01". */
export function addMonths(monthStartDate: string, months: number): string {
  const year = Number(monthStartDate.slice(0, 4));
  const month = Number(monthStartDate.slice(5, 7)) - 1 + months;
  const d = new Date(Date.UTC(year, month, 1));
  return d.toISOString().slice(0, 10);
}

/** Inclusive list of ISO dates from `from` to `to`. */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/**
 * "Now" in the demo: AS_OF's date with the current time of day, so records created in the app
 * land on the same day as the simulated data instead of after it.
 */
export function nowIso(clock: Date = new Date()): string {
  return `${AS_OF}T${clock.toISOString().slice(11)}`;
}
