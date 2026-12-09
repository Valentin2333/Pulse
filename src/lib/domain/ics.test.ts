import { describe, expect, it } from "vitest";
import { buildIcs, escapeIcsText, foldIcsLine } from "./ics";

const STAMP = "2026-11-30T09:15:00.000Z";
const octets = (s: string) => new TextEncoder().encode(s).length;
const unfold = (ics: string) => ics.replace(/\r\n /g, "");

describe("escapeIcsText", () => {
  it("escapes backslash, semicolon, comma and newlines", () => {
    expect(escapeIcsText("a\\b;c,d\ne\r\nf")).toBe("a\\\\b\\;c\\,d\\ne\\nf");
  });
});

describe("foldIcsLine", () => {
  it("leaves lines of 75 octets alone", () => {
    const line = "x".repeat(75);
    expect(foldIcsLine(line)).toBe(line);
  });

  it("folds longer lines so every physical line is at most 75 octets", () => {
    const folded = foldIcsLine(`SUMMARY:${"y".repeat(200)}`);
    const lines = folded.split("\r\n");
    expect(lines.length).toBe(3);
    for (const l of lines) expect(octets(l)).toBeLessThanOrEqual(75);
    expect(lines.slice(1).every((l) => l.startsWith(" "))).toBe(true);
    expect(folded.replace(/\r\n /g, "")).toBe(`SUMMARY:${"y".repeat(200)}`);
  });

  it("never splits a multi-byte character", () => {
    const line = `SUMMARY:${"€".repeat(60)}`; // 3 octets each
    const lines = foldIcsLine(line).split("\r\n");
    for (const l of lines) {
      expect(octets(l)).toBeLessThanOrEqual(75);
      expect(l).not.toContain("�");
    }
    expect(lines.join("").replace(/ /g, "")).toBe(line.replace(/ /g, ""));
  });
});

describe("buildIcs", () => {
  it("builds an empty calendar with the required headers and CRLF endings", () => {
    const ics = buildIcs("Maya's tasks", [], STAMP);
    expect(ics).toBe(
      [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Pulse//Partner Health//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "X-WR-CALNAME:Maya's tasks",
        "END:VCALENDAR",
        "",
      ].join("\r\n"),
    );
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
  });

  it("writes all-day events with VALUE=DATE and an exclusive next-day end", () => {
    const ics = buildIcs(
      "Cal",
      [{ uid: "task-1@pulse", start: "2026-12-31", title: "Send proposal" }],
      STAMP,
    );
    expect(ics).toContain(
      [
        "BEGIN:VEVENT",
        "UID:task-1@pulse",
        "DTSTAMP:20261130T091500Z",
        "DTSTART;VALUE=DATE:20261231",
        "DTEND;VALUE=DATE:20270101",
      ].join("\r\n"),
    );
    expect(ics).toContain("SUMMARY:Send proposal\r\nEND:VEVENT");
  });

  it("writes timed events in UTC", () => {
    const ics = buildIcs(
      "Cal",
      [{ uid: "u", start: "2026-12-01T10:30:00+02:00", title: "QBR" }],
      STAMP,
    );
    expect(ics).toContain("DTSTART:20261201T083000Z\r\nDTEND:20261201T090000Z");
  });

  it("escapes text fields and keeps URLs verbatim", () => {
    const ics = buildIcs(
      "Renewals, EU; team",
      [
        {
          uid: "u",
          start: "2026-12-01",
          title: "Acme, Inc; renewal",
          description: "Line 1\nLine 2 \\ done",
          url: "https://pulse.example/partners/1?tab=renewal,tasks",
        },
      ],
      STAMP,
    );
    const text = unfold(ics);
    expect(text).toContain("X-WR-CALNAME:Renewals\\, EU\\; team");
    expect(text).toContain("SUMMARY:Acme\\, Inc\\; renewal");
    expect(text).toContain("DESCRIPTION:Line 1\\nLine 2 \\\\ done");
    expect(text).toContain("URL:https://pulse.example/partners/1?tab=renewal,tasks");
  });

  it("adds a display alarm with a negative minute trigger", () => {
    const ics = buildIcs(
      "Cal",
      [{ uid: "u", start: "2026-12-01", title: "T", alarmMinutesBefore: 60 }],
      STAMP,
    );
    expect(ics).toContain(
      "BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:T\r\nTRIGGER:-PT60M\r\nEND:VALARM\r\nEND:VEVENT",
    );
    expect(buildIcs("Cal", [{ uid: "u", start: "2026-12-01", title: "T" }], STAMP)).not.toContain(
      "VALARM",
    );
  });

  it("folds long descriptions and every line stays within 75 octets", () => {
    const ics = buildIcs(
      "Cal",
      [{ uid: "u", start: "2026-12-01", title: "T", description: "word ".repeat(80) }],
      STAMP,
    );
    for (const line of ics.split("\r\n")) expect(octets(line)).toBeLessThanOrEqual(75);
    expect(unfold(ics)).toContain(`DESCRIPTION:${"word ".repeat(80)}`);
  });

  it("accepts a date-only stamp and rejects invalid dates", () => {
    expect(buildIcs("Cal", [], "2026-11-30")).toBeTypeOf("string");
    expect(() => buildIcs("Cal", [{ uid: "u", start: "not-a-date", title: "T" }], STAMP)).toThrow(
      /Invalid/,
    );
  });
});

describe("buildIcs alarms after start", () => {
  it("uses a positive trigger for reminders later on an all-day event", () => {
    const ics = buildIcs(
      "Cal",
      [{ uid: "u", start: "2026-12-01", title: "T", alarmMinutesBefore: -540 }],
      STAMP,
    );
    expect(ics).toContain("TRIGGER:PT540M");
  });
});
