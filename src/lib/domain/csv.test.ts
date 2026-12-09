import { describe, expect, it } from "vitest";
import {
  IMPORT_SPECS,
  type ImportContext,
  parseCsv,
  sampleCsv,
  toCsv,
  validateImport,
} from "./csv";
import { makeMember, makePartner, OWNER_ID, OWNER2_ID, PID, PID2 } from "./test-helpers";

const partners = [
  makePartner({ id: PID, name: "Acme Pay" }),
  makePartner({ id: PID2, name: "Beta Wallet" }),
];
const team = [
  makeMember(),
  makeMember({ id: OWNER2_ID, name: "Sam Okafor", email: "sam.okafor@pulse.example" }),
];
const ctx: ImportContext = { partners, team, defaultOwnerId: OWNER_ID };

describe("parseCsv", () => {
  it("parses headers and rows, normalising header case and whitespace", () => {
    expect(parseCsv(" Partner , Card Spend USD,date\nAcme,1,2026-11-29\n")).toEqual({
      headers: ["partner", "card_spend_usd", "date"],
      rows: [["Acme", "1", "2026-11-29"]],
    });
  });

  it("handles quotes, escaped quotes, commas and newlines inside quotes", () => {
    const csv = 'a,b,c\r\n"x, y","say ""hi""","line1\r\nline2"\r\n';
    expect(parseCsv(csv).rows).toEqual([["x, y", 'say "hi"', "line1\r\nline2"]]);
  });

  it("strips a BOM, accepts LF/CRLF/CR, skips blank lines and keeps empty fields", () => {
    const csv = "﻿a,b\r\n\r\n1,\n\n,2\r3,4";
    expect(parseCsv(csv)).toEqual({
      headers: ["a", "b"],
      rows: [
        ["1", ""],
        ["", "2"],
        ["3", "4"],
      ],
    });
  });

  it("keeps a trailing empty field and a quoted empty field", () => {
    expect(parseCsv('a,b,c\n1,"",\n').rows).toEqual([["1", "", ""]]);
  });

  it("returns no rows for a header-only file", () => {
    expect(parseCsv("a,b\n")).toEqual({ headers: ["a", "b"], rows: [] });
  });

  it("throws a clear error for an empty file", () => {
    expect(() => parseCsv("")).toThrow(/empty/);
    expect(() => parseCsv("﻿\r\n\n  \n")).toThrow(/empty/);
  });

  it("throws a clear error for an unterminated quote, naming the line", () => {
    expect(() => parseCsv('a,b\n1,2\n3,"oops\n4,5\n')).toThrow(
      /Unterminated quoted field starting on line 3/,
    );
  });

  it("round-trips through toCsv", () => {
    const rows = [
      ["h1", "h2"],
      ['a,"b"', "c\nd"],
    ];
    const csv = toCsv(rows);
    expect(csv).toBe('h1,h2\r\n"a,""b""","c\nd"\r\n');
    const parsed = parseCsv(csv);
    expect([parsed.headers, ...parsed.rows]).toEqual(rows);
  });
});

describe("IMPORT_SPECS and sampleCsv", () => {
  it("defines the expected columns per kind", () => {
    expect(IMPORT_SPECS.daily_metrics.columns.map((c) => c.name)).toEqual([
      "partner",
      "date",
      "card_spend_usd",
      "active_cards",
      "transactions",
      "decline_rate",
      "stablecoin_funding_usd",
      "funding_asset",
      "physical_card_spend_share",
    ]);
    expect(IMPORT_SPECS.contacts.columns.filter((c) => !c.required).map((c) => c.name)).toEqual([
      "sentiment",
      "is_primary",
    ]);
    expect(IMPORT_SPECS.tasks.columns.filter((c) => c.required).map((c) => c.name)).toEqual([
      "title",
      "due_date",
    ]);
  });

  it.each(["daily_metrics", "contacts", "tasks"] as const)(
    "%s sample has a header and 3 rows that validate cleanly",
    (kind) => {
      const parsed = parseCsv(sampleCsv(kind, partners));
      expect(parsed.rows).toHaveLength(3);
      const v = validateImport(kind, parsed, ctx);
      expect(v.errors).toEqual([]);
      expect(v.valid).toHaveLength(3);
    },
  );

  it("falls back to a placeholder partner name when there are no partners", () => {
    expect(sampleCsv("contacts", [])).toContain("Acme Pay");
  });
});

const metricsHeader =
  "partner,date,card_spend_usd,active_cards,transactions,decline_rate,stablecoin_funding_usd,funding_asset,physical_card_spend_share";

describe("validateImport: daily_metrics", () => {
  it("resolves partners by id or name (case-insensitive) and parses percents and money", () => {
    const csv = parseCsv(
      [
        metricsHeader,
        `acme pay,2026-11-29,"$48,250.75",1820,5230,4.5%,50000,usdc,20%`,
        `${PID2},2026-11-29,100,1,1,0.045,0,EURC,`,
      ].join("\n"),
    );
    const v = validateImport("daily_metrics", csv, ctx);
    expect(v.errors).toEqual([]);
    expect(v.totalRows).toBe(2);
    expect(v.valid[0]).toEqual({
      partnerId: PID,
      date: "2026-11-29",
      cardSpendUsd: 48250.75,
      activeCards: 1820,
      transactions: 5230,
      declineRate: 0.045,
      stablecoinFundingUsd: 50000,
      fundingAsset: "USDC",
      physicalCardSpendShare: 0.2,
    });
    expect(v.valid[1]?.partnerId).toBe(PID2);
    expect(v.valid[1]?.physicalCardSpendShare).toBe(0);
  });

  it("reports row-level errors with field names", () => {
    const csv = parseCsv(
      [
        metricsHeader,
        "Nobody,2026-11-29,1,1,1,0.01,1,USDC,0",
        "Acme Pay,2026-13-45,abc,1.5,1,150%,1,DAI,0",
        "Acme Pay,2026-11-28,-5,1,1,0.01,1,USDC,0",
      ].join("\n"),
    );
    const v = validateImport("daily_metrics", csv, ctx);
    expect(v.valid).toEqual([]);
    const fields = (row: number) =>
      v.errors
        .filter((e) => e.row === row)
        .map((e) => e.field)
        .sort();
    expect(fields(1)).toEqual(["partner"]);
    expect(v.errors.find((e) => e.row === 1)?.message).toContain('Unknown partner "Nobody"');
    expect(fields(2)).toEqual([
      "active_cards",
      "card_spend_usd",
      "date",
      "decline_rate",
      "funding_asset",
    ]);
    expect(fields(3)).toEqual(["card_spend_usd"]);
  });

  it("reports missing required values", () => {
    const csv = parseCsv(`${metricsHeader}\nAcme Pay,,1,1,1,0.01,1,USDC,0`);
    expect(validateImport("daily_metrics", csv, ctx).errors).toEqual([
      { row: 1, field: "date", message: "Required" },
    ]);
  });

  it("reports duplicate (partner, date) rows within one file", () => {
    const row = "Acme Pay,2026-11-29,1,1,1,0.01,1,USDC,0";
    const csv = parseCsv(
      [
        metricsHeader,
        row,
        `${PID},2026-11-29,2,2,2,0.01,1,USDC,0`,
        row.replace("Acme Pay", "Beta Wallet"),
      ].join("\n"),
    );
    const v = validateImport("daily_metrics", csv, ctx);
    expect(v.valid).toHaveLength(2);
    expect(v.errors).toEqual([
      { row: 2, field: "date", message: "Duplicate of row 1 (same partner and date)" },
    ]);
  });

  it("fails the file when a required column is missing and flags unknown columns", () => {
    const missing = validateImport(
      "daily_metrics",
      parseCsv("partner,date\nAcme Pay,2026-11-29"),
      ctx,
    );
    expect(missing.valid).toEqual([]);
    expect(missing.totalRows).toBe(1);
    expect(missing.errors.every((e) => e.row === 0)).toBe(true);
    expect(missing.errors.map((e) => e.field)).toContain("card_spend_usd");

    const extra = validateImport(
      "daily_metrics",
      parseCsv(`${metricsHeader},notes\nAcme Pay,2026-11-29,1,1,1,0.01,1,USDC,0,hi`),
      ctx,
    );
    expect(extra.valid).toHaveLength(1);
    expect(extra.errors).toEqual([
      { row: 0, field: "notes", message: 'Unknown column "notes" was ignored' },
    ]);
  });

  it("rejects rows with more values than headers", () => {
    const v = validateImport(
      "daily_metrics",
      parseCsv(`${metricsHeader}\nAcme Pay,2026-11-29,1,1,1,0.01,1,USDC,0,extra`),
      ctx,
    );
    expect(v.errors[0]).toMatchObject({ row: 1, field: null });
  });

  it("caps errors at 200", () => {
    const rows = Array.from({ length: 150 }, () => "Nobody,bad,x,1,1,0.01,1,USDC,0");
    const v = validateImport("daily_metrics", parseCsv([metricsHeader, ...rows].join("\n")), ctx);
    expect(v.totalRows).toBe(150);
    expect(v.errors).toHaveLength(200);
  });
});

describe("validateImport: contacts", () => {
  const header = "partner,name,title,email,role,sentiment,is_primary";

  it("applies defaults and parses booleans", () => {
    const csv = parseCsv(
      `${header}\nAcme Pay,Jordan Reyes,CFO,jordan@acme.example,Decision_Maker,,yes\nBeta Wallet,Ana Silva,CTO,ana@beta.example,technical,negative,`,
    );
    const v = validateImport("contacts", csv, ctx);
    expect(v.errors).toEqual([]);
    expect(v.valid).toEqual([
      {
        partnerId: PID,
        name: "Jordan Reyes",
        title: "CFO",
        email: "jordan@acme.example",
        role: "decision_maker",
        sentiment: "neutral",
        isPrimary: true,
      },
      {
        partnerId: PID2,
        name: "Ana Silva",
        title: "CTO",
        email: "ana@beta.example",
        role: "technical",
        sentiment: "negative",
        isPrimary: false,
      },
    ]);
  });

  it("reports bad emails, roles, sentiments and booleans by field", () => {
    const csv = parseCsv(`${header}\nAcme Pay,J,CFO,not-an-email,boss,grumpy,maybe`);
    const v = validateImport("contacts", csv, ctx);
    expect(v.valid).toEqual([]);
    expect(v.errors.map((e) => e.field).sort()).toEqual([
      "email",
      "is_primary",
      "name",
      "role",
      "sentiment",
    ]);
  });
});

describe("validateImport: tasks", () => {
  const header = "partner,title,due_date,priority,owner_email,description,remind_at";

  it("resolves owners by email or name, defaults the owner and allows no partner", () => {
    const csv = parseCsv(
      [
        header,
        "Acme Pay,Send QBR deck,2026-12-05,HIGH,SAM.OKAFOR@pulse.example,Include Q4,2026-12-04",
        ",Prepare forecast,2026-12-12,,,,2026-12-11T08:00:00Z",
        "Beta Wallet,Call CFO,2026-12-06,medium,Sam Okafor,,",
      ].join("\n"),
    );
    const v = validateImport("tasks", csv, ctx);
    expect(v.errors).toEqual([]);
    expect(v.valid[0]).toMatchObject({
      partnerId: PID,
      ownerId: OWNER2_ID,
      priority: "high",
      description: "Include Q4",
      remindAt: "2026-12-04T09:00:00.000Z",
      source: "import",
    });
    expect(v.valid[1]).toMatchObject({
      partnerId: null,
      ownerId: OWNER_ID,
      priority: "med",
      description: null,
      remindAt: "2026-12-11T08:00:00Z",
    });
    expect(v.valid[2]).toMatchObject({ ownerId: OWNER2_ID, priority: "med" });
  });

  it("reports unknown partners, owners, bad dates and priorities", () => {
    const csv = parseCsv(`${header}\nNobody,Do it,31/12/2026,urgent,ghost@x.example,,tomorrow`);
    const v = validateImport("tasks", csv, ctx);
    expect(v.valid).toEqual([]);
    expect(v.errors.map((e) => e.field).sort()).toEqual([
      "due_date",
      "owner_email",
      "partner",
      "priority",
      "remind_at",
    ]);
  });

  it("works with only the required columns", () => {
    const v = validateImport("tasks", parseCsv("Title,Due Date\nCall back,2026-12-01"), ctx);
    expect(v.errors).toEqual([]);
    expect(v.valid[0]).toMatchObject({ title: "Call back", partnerId: null, ownerId: OWNER_ID });
  });
});
