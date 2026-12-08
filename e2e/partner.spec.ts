import { expect, partnerId, test, waitForCharts } from "./fixtures";

test.describe("partner page – Harbourline Money", () => {
  test.beforeEach(async ({ page }) => {
    const id = await partnerId(page, "Harbourline Money");
    await page.goto(`/partners/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Harbourline Money");
  });

  test("health score 30 with a 5-part breakdown", async ({ page }) => {
    const card = page.getByTestId("health-score");
    await expect(card).toContainText("Health score 30 out of 100");
    await expect(card.getByTestId("health-band")).toHaveText("At risk");
    await expect(card.locator('[data-testid^="health-component-"]')).toHaveCount(5);
    for (const key of ["spendTrend", "cardTrend", "declineRate", "highSevEscalations", "renewal"]) {
      await expect(card.getByTestId(`health-component-${key}`)).toBeVisible();
    }
    await expect(page.getByTestId("health-badge").filter({ visible: true }).first()).toContainText(
      "30",
    );
  });

  test("charts render", async ({ page }) => {
    await waitForCharts(page);
    for (const id of ["chart-spend", "chart-active-cards", "chart-decline-rate", "chart-funding"]) {
      await expect(page.getByTestId(id).getByRole("img")).toHaveAttribute("aria-label", /\S/);
    }
  });

  test("shows its 3 active alerts", async ({ page }) => {
    const alerts = page.getByTestId("partner-alerts").getByTestId("alert-item");
    await expect(alerts).toHaveCount(3);
    const rules = await alerts.evaluateAll((els) => els.map((el) => el.getAttribute("data-rule")));
    expect(rules.sort()).toEqual(["NO_RECENT_CONTACT", "RENEWAL_WITH_ESCALATIONS", "SPEND_DROP"]);
  });

  test("shows the escalation timeline and notes log", async ({ page }) => {
    const escalations = page.getByTestId("partner-escalations").getByTestId("escalation-item");
    await expect(escalations.first()).toBeVisible();
    await expect(escalations.and(page.locator('[data-open="true"]')).first()).toBeVisible();
    await expect(page.getByTestId("note-item").first()).toBeVisible();
    await expect(page.getByTestId("add-note-form")).toBeVisible();
  });

  test("suggestions are paused while in the red band", async ({ page }) => {
    await expect(page.getByTestId("partner-suggestions")).toContainText(
      "Suggestions are paused while the partner is in the red health band.",
    );
  });
});

test.describe("partner page – other partners", () => {
  test("fast grower shows 3 expansion suggestions", async ({ page }) => {
    const id = await partnerId(page, "Verdeo Wallet");
    await page.goto(`/partners/${id}`);
    await expect(page.getByTestId("partner-suggestions").locator("li")).toHaveCount(3);
  });

  test("decline-spike partner shows a DECLINE_RATE alert", async ({ page }) => {
    const id = await partnerId(page, "Brightpath Bank");
    await page.goto(`/partners/${id}`);
    await expect(
      page.getByTestId("partner-alerts").locator('[data-rule="DECLINE_RATE"]'),
    ).toHaveCount(1);
    await expect(page.getByTestId("chart-decline-rate")).toContainText("above threshold");
  });

  test("churned partner shows the churned notice instead of a health score", async ({ page }) => {
    const id = await partnerId(page, "Ostara Market");
    await page.goto(`/partners/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ostara Market");
    await expect(page.getByTestId("churned-notice")).toBeVisible();
    await expect(page.getByTestId("health-score")).toHaveCount(0);
    await expect(page.getByTestId("partner-alerts")).toHaveCount(0);
  });
});

test.describe("add note", () => {
  /*
   * Adding a note changes server state (fixture notes live in memory for the server process),
   * and a note on Harbourline would clear its NO_RECENT_CONTACT alert and break the
   * "5 alerts" assertions for the rest of the run. So notes go to a partner whose alerts
   * don't depend on contact (Verdeo Wallet has none), with a unique body per run.
   */
  test("validates the body and prepends a valid note to the log", async ({ page }, testInfo) => {
    const id = await partnerId(page, "Verdeo Wallet");
    await page.goto(`/partners/${id}`);
    await expect(
      page.getByTestId("partner-alerts").locator('[data-rule="NO_RECENT_CONTACT"]'),
    ).toHaveCount(0);

    const form = page.getByTestId("add-note-form");
    const body = form.getByLabel("Note", { exact: true });
    const submit = form.getByRole("button", { name: "Add note" });

    await body.fill("ab");
    await submit.click();
    await expect(form.getByText("Note must be at least 3 characters")).toBeVisible();
    await expect(body).toHaveAttribute("aria-invalid", "true");
    await expect(body).toHaveValue("ab");

    const text = `E2E note ${testInfo.project.name} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await form.getByText("QBR", { exact: true }).click();
    await body.fill(text);
    await submit.click();
    await expect(page.getByTestId("add-note-success")).toHaveText("Note added.");
    await expect(body).toHaveValue("");

    const notes = page.getByTestId("note-item");
    await expect(notes.filter({ hasText: text })).toHaveCount(1);
    await expect(notes.filter({ hasText: text })).toContainText("QBR");
    // Newest first. Another project may add its own note concurrently, so the top note is
    // either ours or another e2e note.
    await expect(notes.first()).toContainText("E2E note");
  });
});

/** Unknown ids are rejected in `partners/[id]/layout.tsx`, above the loading boundary. */
function expectNotFoundStatus(status: number | undefined) {
  expect(status).toBe(404);
}

test.describe("partner not found", () => {
  test("unknown uuid shows the partner not-found page", async ({ page }) => {
    const response = await page.goto("/partners/00000000-0000-4000-8000-000000000000");
    await expect(page.getByTestId("partner-not-found")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Partner not found");
    expectNotFoundStatus(response?.status());
  });

  test("malformed id shows the partner not-found page", async ({ page }) => {
    const response = await page.goto("/partners/not-a-uuid");
    await expect(page.getByTestId("partner-not-found")).toBeVisible();
    expectNotFoundStatus(response?.status());
  });

  test("unknown route shows the app 404", async ({ page }) => {
    const response = await page.goto("/does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  });
});
