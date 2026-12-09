import {
  expect,
  h1,
  hydrated,
  MEMBERS,
  PARTNERS,
  partnerItems,
  perProject,
  test,
  toasts,
} from "./fixtures";

test.describe("Renewals", () => {
  test("forecast summary and board columns", async ({ page }) => {
    await page.goto("/renewals");
    await expect(h1(page)).toHaveText("Renewals");
    const forecast = page.getByTestId("forecast-summary");
    await expect(forecast).toBeVisible();
    for (const label of ["Renewing", "Expected ACV", "Commit", "Best case", "At risk"]) {
      await expect(forecast.getByText(label, { exact: true })).toBeVisible();
    }
    const columns = page.getByTestId("renewal-board").getByTestId("renewal-column");
    const stages = await columns.evaluateAll((els) => els.map((e) => e.getAttribute("data-stage")));
    expect(stages).toEqual([
      "not_started",
      "discovery",
      "proposal",
      "negotiation",
      "verbal",
      "closed",
    ]);
    expect(await page.getByTestId("renewal-card").count()).toBeGreaterThan(0);
  });

  test("move a renewal to another stage from the card menu", async ({ page }, info) => {
    const partner = perProject(info, PARTNERS.fjellmark, PARTNERS.selkie);
    await page.goto("/renewals?scope=all");
    const card = page.getByTestId("renewal-card").filter({ hasText: partner.name });
    await expect(card).toHaveCount(1);
    const column = page.getByTestId("renewal-column").filter({ has: card });
    const from = await column.getAttribute("data-stage");
    const [target, label] =
      from === "verbal" ? ["negotiation", "Negotiation"] : ["verbal", "Verbal"];

    await (
      await hydrated(card.getByRole("button", { name: `Update renewal: ${partner.name}` }))
    ).click();
    await page.getByRole("menuitemradio", { name: label }).click();
    await expect(toasts(page).filter({ hasText: `Moved to ${label}` })).toBeVisible();
    const targetColumn = page.locator(`[data-testid="renewal-column"][data-stage="${target}"]`);
    await expect(
      targetColumn.getByTestId("renewal-card").filter({ hasText: partner.name }),
    ).toHaveCount(1);

    await page.reload();
    await expect(
      targetColumn.getByTestId("renewal-card").filter({ hasText: partner.name }),
    ).toHaveCount(1);
  });

  test("timeline and table views", async ({ page }) => {
    await page.goto("/renewals");
    const views = page.getByRole("navigation", { name: "Pipeline views" });
    await views.getByRole("link", { name: "Timeline" }).click();
    await expect(page).toHaveURL(/view=timeline/);
    expect(await page.getByTestId("renewal-bucket").count()).toBeGreaterThan(0);

    await views.getByRole("link", { name: "Table" }).click();
    await expect(page).toHaveURL(/view=table/);
    const rows = page.getByTestId("renewal-row").filter({ visible: true });
    expect(await rows.count()).toBeGreaterThan(0);
    await expect(rows.filter({ hasText: PARTNERS.harbourline.name })).toHaveCount(1);
  });
});

test.describe("Alerts", () => {
  test("filter by severity and rule via the URL", async ({ page }) => {
    await page.goto("/alerts?scope=all&severity=high");
    await expect(h1(page)).toHaveText("Alerts");
    await expect(page.getByRole("combobox", { name: "Severity" })).toHaveValue("high");
    const items = page.getByTestId("alert-item");
    expect(await items.count()).toBeGreaterThan(0);
    for (const item of await items.all()) {
      await expect(item.getByTestId("severity-badge")).toHaveText("High");
    }

    await page.goto("/alerts?scope=all&rule=SPEND_DROP");
    await expect(page.getByRole("combobox", { name: "Rule" })).toHaveValue("SPEND_DROP");
    expect(await items.count()).toBeGreaterThan(0);
    for (const item of await items.all()) await expect(item).toContainText("Spend drop");

    await (await hydrated(page.getByRole("combobox", { name: "Rule" }))).selectOption(
      "NO_RECENT_CONTACT",
    );
    await expect(page).toHaveURL(/rule=NO_RECENT_CONTACT/);

    // Invalid params fall back to "all".
    const response = await page.goto("/alerts?rule=NOPE&severity=urgent&scope=x");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("combobox", { name: "Rule" })).toHaveValue("all");
  });

  test("create task from an alert disables the button", async ({ page }, info) => {
    await page.goto("/alerts?scope=all");
    await expect(page.getByTestId("alert-item").first()).toBeVisible();
    const open = page.getByTestId("alert-item").filter({
      has: page.getByRole("button", { name: "Create task" }),
    });
    expect(await open.count()).toBeGreaterThan(0);
    // Projects take opposite ends of the list so they never click the same alert.
    const item = perProject(info, open.first(), open.last());
    const heading = (await item.getByRole("heading", { level: 3 }).textContent()) ?? "";
    await (await hydrated(item.getByTestId("alert-create-task"))).click();

    const done = page
      .getByTestId("alert-item")
      .filter({ has: page.getByRole("heading", { level: 3, name: heading }) })
      .getByTestId("alert-create-task");
    await expect(done).toHaveText("Task created");
    await expect(done).toBeDisabled();
    await page.reload();
    await expect(done).toBeDisabled();
  });
});

test.describe("Team", () => {
  test("workload rows for every account manager", async ({ page }) => {
    await page.goto("/team");
    await expect(h1(page)).toHaveText("Team");
    const rows = page.getByTestId("workload-row").filter({ visible: true });
    await expect(rows).toHaveCount(5);
    for (const name of [
      "Maya Lindqvist",
      "Daniel Okafor",
      "Priya Raman",
      "Tomás Ibarra",
      "Grace Tan",
    ]) {
      await expect(rows.filter({ hasText: name })).toHaveCount(1);
    }
    await expect(page.getByTestId("kpi-team-book")).toContainText("57 live accounts");
  });

  test("an account manager links to their filtered book", async ({ page }) => {
    await page.goto("/team");
    await page
      .getByTestId("workload-row")
      .filter({ visible: true })
      .getByRole("link", { name: "Daniel Okafor" })
      .click();
    await expect(page).toHaveURL(new RegExp(`/partners\\?owner=${MEMBERS.daniel}`));
    await expect(page.getByRole("combobox", { name: "Owner" })).toHaveValue(MEMBERS.daniel);
    await expect(partnerItems(page)).toHaveCount(10);
  });
});
