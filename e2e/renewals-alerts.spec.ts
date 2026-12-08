import { expect, test } from "./fixtures";

test.describe("renewals", () => {
  test("shows 4 buckets, excludes churned partners, puts Harbourline in 31–60", async ({
    page,
  }) => {
    await page.goto("/renewals");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Renewals");

    const buckets = page.getByTestId("renewal-bucket");
    await expect(buckets).toHaveCount(4);
    const ids = await buckets.evaluateAll((els) => els.map((el) => el.getAttribute("data-bucket")));
    expect(ids).toEqual(["0-30", "31-60", "61-90", "91-120"]);
    for (const label of ["0–30 days", "31–60 days", "61–90 days", "91–120 days"]) {
      await expect(page.getByRole("heading", { level: 2, name: label })).toBeVisible();
    }

    await expect(page.getByTestId("renewal-card").filter({ hasText: "Ostara Market" })).toHaveCount(
      0,
    );
    const harbourline = page
      .locator('[data-testid="renewal-bucket"][data-bucket="31-60"]')
      .getByTestId("renewal-card")
      .filter({ hasText: "Harbourline Money" });
    await expect(harbourline).toHaveCount(1);
    await expect(harbourline.getByTestId("health-badge")).toContainText("At risk");
  });

  test("renewal card links to the partner page", async ({ page }) => {
    await page.goto("/renewals");
    await page.getByRole("link", { name: "Harbourline Money" }).click();
    await expect(page).toHaveURL(/\/partners\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Harbourline Money");
  });
});

test.describe("alerts", () => {
  test("lists 5 alerts, each linking to a partner page", async ({ page }) => {
    await page.goto("/alerts");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Alerts");
    const items = page.getByTestId("alert-item");
    await expect(items).toHaveCount(5);
    for (const item of await items.all()) {
      await expect(item.getByRole("link")).toHaveAttribute("href", /^\/partners\/[0-9a-f-]{36}$/);
    }
    await expect(items.filter({ hasText: "Harbourline Money" })).toHaveCount(3);
    await expect(items.filter({ hasText: "Brightpath Bank" })).toHaveCount(1);
  });

  test("severity filter narrows results and updates the URL", async ({ page }) => {
    await page.goto("/alerts");
    const filters = page.getByRole("navigation", { name: "Filter alerts" });
    await filters.getByRole("link", { name: /^High/ }).click();
    await expect(page).toHaveURL(/\/alerts\?severity=high$/);
    const items = page.getByTestId("alert-item");
    await expect(items.first()).toBeVisible();
    const severities = await items.evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-severity")),
    );
    expect(severities.length).toBeLessThan(5);
    expect(new Set(severities)).toEqual(new Set(["high"]));
    await expect(filters.getByRole("link", { name: /^High/ })).toHaveAttribute(
      "aria-current",
      "true",
    );

    await filters.getByRole("link", { name: /^Low/ }).click();
    await expect(page).toHaveURL(/\/alerts\?severity=low$/);
    await expect(items.filter({ hasText: "No recent contact" }).first()).toBeVisible();
    await expect(page.locator('[data-testid="alert-item"]:not([data-severity="low"])')).toHaveCount(
      0,
    );
  });

  test("clicking an alert opens the partner page", async ({ page }) => {
    await page.goto("/alerts");
    await page.getByTestId("alert-item").filter({ hasText: "Brightpath Bank" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Brightpath Bank");
  });

  test("invalid filter params fall back to all alerts", async ({ page }) => {
    await page.goto("/alerts?severity=critical&rule=NOPE");
    await expect(page.getByTestId("alert-item")).toHaveCount(5);
  });
});
