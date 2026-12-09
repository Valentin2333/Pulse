import { addDays } from "@/lib/as-of";
import type { IcsEvent } from "./types";

export const ICS_PRODID = "-//Pulse//Partner Health//EN";
/** Timed events get this duration; all-day events span one day. */
const TIMED_EVENT_MINUTES = 30;
const MAX_OCTETS = 75;

/** Escapes a TEXT value (RFC 5545 §3.3.11): backslash, semicolon, comma, newline. */
export function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

const encoder = new TextEncoder();

/** Folds a content line to ≤ 75 octets per line (continuations start with a space). */
export function foldIcsLine(line: string): string {
  if (encoder.encode(line).length <= MAX_OCTETS) return line;
  const out: string[] = [];
  let current = "";
  let octets = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    // Continuation lines carry a leading space, so they hold one octet less.
    const limit = out.length === 0 ? MAX_OCTETS : MAX_OCTETS - 1;
    if (octets + size > limit) {
      out.push(current);
      current = "";
      octets = 0;
    }
    current += ch;
    octets += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

function isDateOnly(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function icsDate(isoDate: string): string {
  return isoDate.replace(/-/g, "");
}

/** UTC date-time, e.g. "20261130T091500Z". Throws on an unparseable value. */
function icsDateTime(value: string): string {
  const ms = Date.parse(isDateOnly(value) ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(ms)) throw new Error(`Invalid calendar date: "${value}"`);
  return new Date(ms)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

function eventLines(event: IcsEvent, dtstamp: string): string[] {
  const lines = ["BEGIN:VEVENT", `UID:${event.uid}`, `DTSTAMP:${dtstamp}`];
  if (isDateOnly(event.start)) {
    lines.push(
      `DTSTART;VALUE=DATE:${icsDate(event.start)}`,
      `DTEND;VALUE=DATE:${icsDate(addDays(event.start, 1))}`,
      "TRANSP:TRANSPARENT",
    );
  } else {
    const start = icsDateTime(event.start);
    const end = icsDateTime(
      new Date(Date.parse(event.start) + TIMED_EVENT_MINUTES * 60_000).toISOString(),
    );
    lines.push(`DTSTART:${start}`, `DTEND:${end}`);
  }
  lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
  if (event.description) lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`);
  if (event.url) lines.push(`URL:${event.url}`);
  if (event.alarmMinutesBefore !== undefined) {
    const minutes = Math.round(event.alarmMinutesBefore);
    // Negative = after start, e.g. a 09:00 reminder on an all-day task.
    const trigger = minutes >= 0 ? `-PT${minutes}M` : `PT${-minutes}M`;
    lines.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(event.title)}`,
      `TRIGGER:${trigger}`,
      "END:VALARM",
    );
  }
  lines.push("END:VEVENT");
  return lines;
}

/** RFC 5545 calendar (VCALENDAR with VEVENTs, folded lines, escaped text, CRLF). */
export function buildIcs(calendarName: string, events: IcsEvent[], stamp: string): string {
  const dtstamp = icsDateTime(stamp);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${ICS_PRODID}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    ...events.flatMap((e) => eventLines(e, dtstamp)),
    "END:VCALENDAR",
  ];
  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}
