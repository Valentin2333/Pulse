import path from "node:path";
import { expect, h1, hydrated, MEMBERS, PARTNERS, test, toasts } from "./fixtures";

const CSV = path.join(import.meta.dirname, "fixtures", "tasks-import.csv");
const AUTH = { Authorization: "Bearer pulse_demo_key" };

test.describe("Data hub", () => {
  test("CSV import wizard: validate, review errors, import valid rows", async ({ page }) => {
    await page.goto("/data");
    await expect(h1(page)).toHaveText("Data hub");
    const wizard = page.getByTestId("import-wizard");

    // The radio is visually hidden inside a card-style label: click the card.
    const tasksRadio = await hydrated(wizard.getByRole("radio", { name: /^Tasks/ }));
    await wizard
      .locator("label")
      .filter({ has: page.getByRole("radio", { name: /^Tasks/ }) })
      .click();
    await expect(tasksRadio).toBeChecked();
    await wizard.getByRole("button", { name: "Continue" }).click();
    await expect(wizard.getByTestId("import-step-upload")).toBeVisible();

    await wizard.locator('input[type="file"]').setInputFiles(CSV);
    await wizard.getByRole("button", { name: "Validate file" }).click();

    const review = wizard.getByTestId("import-step-review");
    await expect(review).toBeVisible();
    await expect(review).toContainText("tasks-import.csv");
    const errors = review.getByTestId("import-errors");
    await expect(errors).toBeVisible();
    for (const field of ["partner", "due_date", "priority"])
      await expect(errors).toContainText(field);

    await review.getByRole("button", { name: "Import 2 rows" }).click();
    const done = wizard.getByTestId("import-step-import");
    await expect(done.getByRole("heading", { name: "Import complete" })).toBeVisible();

    await done.getByRole("link", { name: "View import history" }).click();
    await expect(page).toHaveURL(/tab=history/);
    await expect(
      page
        .getByTestId("import-history-row")
        .filter({ visible: true })
        .filter({ hasText: "tasks-import.csv" })
        .first(),
    ).toBeVisible();

    await page.goto(`/partners/${PARTNERS.verdeo.id}?tab=tasks`);
    await expect(page.getByText("QA import: send onboarding pack").first()).toBeVisible();
  });

  test("connectors can be synced", async ({ page }) => {
    await page.goto("/data?tab=connectors");
    const card = page
      .getByTestId("connector-card")
      .filter({ has: page.getByRole("button", { name: "Sync now" }) })
      .first();
    await expect(card).toBeVisible();
    await (await hydrated(card.getByRole("button", { name: "Sync now" }))).click();
    await expect(toasts(page).filter({ hasText: "records in total" })).toBeVisible();
    await expect(card.getByTestId("connector-status")).toHaveText("Connected");
  });

  test("API docs show the demo key", async ({ page }) => {
    await page.goto("/data?tab=api");
    const docs = page.getByTestId("api-docs");
    await expect(docs).toBeVisible();
    await expect(docs.getByText("Demo key active")).toBeVisible();
    await expect(docs.getByText("Bearer pulse_demo_key").first()).toBeVisible();
    await expect(docs.getByText("/api/v1/ingest/daily-metrics").first()).toBeVisible();
  });
});

test.describe("API", () => {
  const row = {
    partnerId: PARTNERS.gildmoor.id,
    date: "2026-01-15",
    cardSpendUsd: 1234.5,
    activeCards: 12,
    transactions: 40,
    declineRate: 0.02,
    stablecoinFundingUsd: 0,
    fundingAsset: "USDC",
    physicalCardSpendShare: 0,
  };

  test("ingest daily metrics: 200 with the demo key, 401 with a wrong key, 400 on a bad body", async ({
    request,
  }) => {
    const ok = await request.post("/api/v1/ingest/daily-metrics", {
      headers: AUTH,
      data: { rows: [row] },
    });
    expect(ok.status()).toBe(200);
    expect(await ok.json()).toMatchObject({ accepted: 1, demoKey: true });

    const wrong = await request.post("/api/v1/ingest/daily-metrics", {
      headers: { Authorization: "Bearer not-the-key" },
      data: { rows: [row] },
    });
    expect(wrong.status()).toBe(401);

    const missing = await request.post("/api/v1/ingest/daily-metrics", { data: { rows: [row] } });
    expect(missing.status()).toBe(401);

    const invalid = await request.post("/api/v1/ingest/daily-metrics", {
      headers: AUTH,
      data: { rows: [{ ...row, declineRate: 4.5, date: "15/01/2026" }] },
    });
    expect(invalid.status()).toBe(400);
    const body = await invalid.json();
    expect(body.issues.map((i: { path: string }) => i.path)).toEqual(
      expect.arrayContaining(["rows.0.declineRate", "rows.0.date"]),
    );

    const notJson = await request.post("/api/v1/ingest/daily-metrics", {
      headers: { ...AUTH, "Content-Type": "application/json" },
      data: "{not json",
    });
    expect(notJson.status()).toBe(400);

    const unknown = await request.post("/api/v1/ingest/daily-metrics", {
      headers: AUTH,
      data: { rows: [{ ...row, partnerId: "00000000-0000-4000-8000-000000000000" }] },
    });
    expect(unknown.status()).toBe(400);
  });

  test("GET /api/v1/partners", async ({ request }) => {
    const res = await request.get("/api/v1/partners", { headers: AUTH });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.count).toBe(60);
    const harbourline = body.partners.find((p: { id: string }) => p.id === PARTNERS.harbourline.id);
    expect(harbourline).toMatchObject({ name: "Harbourline Money", health: { score: 30 } });

    expect((await request.get("/api/v1/partners")).status()).toBe(401);
  });

  test("calendar feed is a valid iCalendar file", async ({ request }) => {
    const res = await request.get(`/api/calendar/${MEMBERS.maya}.ics`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/calendar");
    const ics = await res.text();
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics.trim().endsWith("END:VCALENDAR")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)?.length ?? 0).toBeGreaterThan(0);

    expect((await request.get("/api/calendar/not-a-uuid.ics")).status()).toBe(400);
    expect(
      (await request.get("/api/calendar/00000000-0000-4000-8000-000000000000.ics")).status(),
    ).toBe(404);
  });

  test("renewal playbook cron runs in fixture mode", async ({ request }) => {
    const res = await request.get("/api/cron/renewal-playbook");
    expect(res.status()).toBe(200);
    expect(await res.json()).toBeInstanceOf(Object);
  });
});

test.describe("Templates", () => {
  test("library lists templates and previews with a chosen partner", async ({ page }) => {
    await page.goto("/templates");
    await expect(h1(page)).toHaveText("Email templates");
    await expect(page.getByTestId("template-item")).toHaveCount(7);

    await page.getByRole("link", { name: /^Renewal proposal/ }).click();
    await expect(page).toHaveURL(/t=renewal_proposal/);
    await expect(page.getByRole("heading", { level: 2, name: "Renewal proposal" })).toBeVisible();

    await (await hydrated(page.getByRole("combobox", { name: "Preview with account" }))).click();
    await page.getByPlaceholder("Search accounts or owners…").fill("Harbourline");
    await page.getByRole("option", { name: /Harbourline Money/ }).click();
    await expect(page).toHaveURL(new RegExp(`partner=${PARTNERS.harbourline.id}`));
    await expect(page.getByTestId("template-preview-subject")).toContainText("Harbourline Money");
    await expect(page.getByTestId("template-preview")).toContainText("Anjali");
  });
});

test.describe("Design system", () => {
  test("style guide renders", async ({ page }) => {
    await page.goto("/design-system");
    await expect(
      page.getByRole("heading", { level: 1, name: "Pulse design system" }),
    ).toBeVisible();
    for (const section of ["Principles", "Colour"]) {
      await expect(page.getByRole("heading", { level: 2, name: section })).toBeVisible();
    }
  });
});
