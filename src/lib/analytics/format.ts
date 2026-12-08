/** Display helpers for analytics strings. Uses the real minus sign "−" (U+2212). */

const MINUS = "−";

/** Signed percentage of a fraction: 0.124 → "+12.4%", −0.41 → "−41.0%", 0 → "0.0%". */
export function formatSignedPct(fraction: number, digits = 1): string {
  const text = (Math.abs(fraction) * 100).toFixed(digits);
  if (Number(text) === 0) return `${(0).toFixed(digits)}%`;
  return `${fraction < 0 ? MINUS : "+"}${text}%`;
}

/** Unsigned percentage of a fraction: 0.046 → "4.6%". */
export function formatPct(fraction: number, digits = 1): string {
  const text = `${(Math.abs(fraction) * 100).toFixed(digits)}%`;
  return fraction < 0 && Number.parseFloat(text) !== 0 ? `${MINUS}${text}` : text;
}

/** Absolute percentage without sign: −0.41 → "41.0%". */
export function formatAbsPct(fraction: number, digits = 1): string {
  return `${(Math.abs(fraction) * 100).toFixed(digits)}%`;
}

/** Compact USD: 1_234_567 → "$1.2M", 45_300 → "$45.3K", 900 → "$900". */
export function formatUsd(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? MINUS : "";
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  return `${sign}$${Math.round(abs)}`;
}

/** "1 day", "42 days". */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Rounds away floating-point noise so thresholds like −0.3 compare exactly. */
export function clean(value: number): number {
  return Math.round(value * 1e9) / 1e9;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2027-01-09" (or a timestamp) → "9 Jan 2027". */
export function formatDay(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1] ?? ""} ${year}`;
}
