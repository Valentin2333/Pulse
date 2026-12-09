import type { IcsEvent } from "./types";

/** RFC 5545 calendar (VCALENDAR with VEVENTs, folded lines, escaped text, CRLF). */
export function buildIcs(_calendarName: string, _events: IcsEvent[], _stamp: string): string {
  throw new Error("not implemented");
}
