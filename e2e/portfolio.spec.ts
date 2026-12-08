import { expect, partnerItems, test } from "./fixtures";

test.describe("portfolio", () => {
  test("shows 4 KPI tiles with values", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Portfolio");
    for (const id of ["kpi-spend", "kpi-active-cards", "kpi-nrr", "kpi-at-risk"]) {
      const tile = page.getByTestId(id);
      await expect(tile).toBeVisible();
      await expect(tile.locator("p").first()).toHaveText(/\d/);
    }
    await expect(page.getByTestId("kpi-nrr")).toContainText("113.0%");
    await expect(page.getByTestId("kpi-nrr")).toContainText("GRR 90.5%");
    await expect(page.getByTestId("kpi-at-risk")).toContainText("5 active alerts");
  });

  test("lists 11 non-churned partners", async ({ page }) => {
    await page.goto("/");
    await expect(partnerItems(page)).toHaveCount(11);
    await expect(partnerItems(page).filter({ hasText: "Ostara Market" })).toHaveCount(0);
  });

  test("search narrows the list and updates the URL", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("searchbox", { name: "Search" }).fill("verdeo");
    await expect(page).toHaveURL(/[?&]q=verdeo\b/);
    await expect(partnerItems(page)).toHaveCount(1);
    await expect(partnerItems(page)).toContainText("Verdeo Wallet");
  });

  test("health filter 'At risk' shows Harbourline", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("combobox", { name: "Health", exact: true }).selectOption("red");
    await expect(page).toHaveURL(/[?&]band=red\b/);
    const items = partnerItems(page);
    await expect(items.filter({ hasText: "Harbourline Money" })).toHaveCount(1);
    const count = await items.count();
    expect(count).toBeLessThan(11);
    for (const badge of await items.getByTestId("health-badge").all()) {
      await expect(badge).toContainText("At risk");
    }
  });

  test("sorting by column header updates aria-sort", async ({ page, isMobile }) => {
    test.skip(isMobile, "Column headers are only shown from md up; phones use the sort select");
    await page.goto("/");
    const partner = page.getByRole("columnheader", { name: /^Partner/ });
    const health = page.getByRole("columnheader", { name: /^Health/ });
    await expect(health).toHaveAttribute("aria-sort", "ascending");
    await expect(partner).toHaveAttribute("aria-sort", "none");

    await partner.getByRole("link").click();
    await expect(page).toHaveURL(/[?&]sort=name\b/);
    await expect(partner).toHaveAttribute("aria-sort", "ascending");
    await expect(health).toHaveAttribute("aria-sort", "none");
    await expect(partnerItems(page).first()).toContainText("Arbor Neobank");

    await partner.getByRole("link").click();
    await expect(partner).toHaveAttribute("aria-sort", "descending");
    await expect(page).toHaveURL(/[?&]dir=desc\b/);
  });

  test("sort select reorders the cards on phones", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Phone-only control");
    await page.goto("/");
    await page.getByLabel("Sort", { exact: true }).selectOption("name");
    await expect(page).toHaveURL(/[?&]sort=name\b/);
    await expect(partnerItems(page).first()).toContainText("Arbor Neobank");
  });

  test("'Show churned' reveals Ostara Market", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("checkbox", { name: "Show churned" });
    // Controlled by the URL: the box only turns checked once navigation lands, so click (not check).
    await toggle.click();
    await expect(page).toHaveURL(/[?&]churned=1\b/);
    await expect(toggle).toBeChecked();
    await expect(partnerItems(page)).toHaveCount(12);
    const ostara = partnerItems(page).filter({ hasText: "Ostara Market" });
    await expect(ostara).toHaveCount(1);
    await expect(ostara.getByTestId("health-badge")).toHaveText("Churned");
  });

  test("clicking a partner opens its page", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("link", { name: "Harbourline Money", exact: true })
      .filter({ visible: true })
      .click();
    await expect(page).toHaveURL(/\/partners\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Harbourline Money");
  });

  test("invalid search params fall back to defaults", async ({ page }) => {
    const response = await page.goto("/?band=purple&sort=nope&dir=sideways&churned=maybe&type=x");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Portfolio");
    await expect(partnerItems(page)).toHaveCount(11);
  });

  test("a search with no matches shows the empty state", async ({ page }) => {
    await page.goto("/?q=zzzz-no-such-partner");
    await expect(page.getByText("No partners match these filters")).toBeVisible();
    await expect(partnerItems(page)).toHaveCount(0);
  });
});
