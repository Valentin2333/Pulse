import { readFile } from "node:fs/promises";
import { expect, h1, hydrated, PARTNERS, partnerItems, test } from "./fixtures";

test.describe("Partners portfolio", () => {
  test("shows KPIs for my book", async ({ page }) => {
    await page.goto("/partners");
    await expect(h1(page)).toHaveText("Partners");
    for (const id of ["kpi-spend", "kpi-cards", "kpi-retention", "kpi-acv", "kpi-attention"]) {
      await expect(page.getByTestId(id), id).toBeVisible();
    }
    await expect(page.getByTestId("kpi-acv")).toContainText("11 live accounts");
    await expect(partnerItems(page)).toHaveCount(11);
  });

  test("My book vs All accounts", async ({ page }) => {
    await page.goto("/partners");
    const scope = page.getByRole("navigation", { name: "Scope" });
    await expect(scope.getByRole("link", { name: /^My book/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // Plain links: work before hydration.
    await scope.getByRole("link", { name: /^All accounts/ }).click();
    await expect(page).toHaveURL(/scope=all/);
    await expect(partnerItems(page)).toHaveCount(57);
    await scope.getByRole("link", { name: /^My book/ }).click();
    await expect(partnerItems(page)).toHaveCount(11);
  });

  test("search, filter and sort live in the URL", async ({ page, isMobile }) => {
    await page.goto("/partners?scope=all");
    await (await hydrated(page.getByRole("searchbox", { name: "Search partners" }))).fill(
      "Harbour",
    );
    await expect(page).toHaveURL(/q=Harbour/);
    await expect(partnerItems(page)).toHaveCount(1);
    await expect(partnerItems(page)).toContainText("Harbourline Money");

    await page.goto("/partners?scope=all");
    await (await hydrated(page.getByRole("combobox", { name: "Health band" }))).selectOption("red");
    await expect(page).toHaveURL(/band=red/);
    const red = partnerItems(page);
    expect(await red.count()).toBeGreaterThan(0);
    for (const item of await red.all()) await expect(item).toContainText("At risk");

    if (isMobile) {
      await page.getByRole("combobox", { name: "Sort by" }).selectOption("acv");
    } else {
      await page.getByRole("columnheader", { name: "ACV" }).getByRole("link").click();
    }
    await expect(page).toHaveURL(/sort=acv/);

    // Reloading the URL restores the same state.
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Health band" })).toHaveValue("red");
    expect(await partnerItems(page).count()).toBe(await red.count());
  });

  test("invalid params fall back to defaults", async ({ page }) => {
    const response = await page.goto(
      "/partners?scope=everyone&band=purple&tier=x&sort=nope&dir=up&view=zzz&churned=maybe&owner=1",
    );
    expect(response?.status()).toBe(200);
    await expect(h1(page)).toHaveText("Partners");
    await expect(page.getByRole("combobox", { name: "Health band" })).toHaveValue("all");
    await expect(partnerItems(page)).toHaveCount(11);
  });

  test("show churned reveals churned accounts", async ({ page }) => {
    await page.goto(`/partners?q=${encodeURIComponent(PARTNERS.ostara.name)}`);
    await expect(partnerItems(page)).toHaveCount(0);
    await (await hydrated(page.getByRole("checkbox", { name: "Show churned" }))).check();
    await expect(page).toHaveURL(/churned=1/);
    await expect(partnerItems(page)).toHaveCount(1);
    await expect(partnerItems(page)).toContainText("Churned");
  });

  test("CSV export downloads the visible rows", async ({ page }) => {
    await page.goto("/partners");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      hydrated(page.getByRole("button", { name: "Export CSV" })).then((b) => b.click()),
    ]);
    expect(download.suggestedFilename()).toMatch(/^partners-mine-all-2026-11-30\.csv$/);
    const path = await download.path();
    const csv = await readFile(path, "utf8");
    const lines = csv.trim().split(/\r?\n/);
    expect(lines[0]?.toLowerCase()).toContain("partner");
    expect(lines).toHaveLength(12);
    expect(csv).toContain("Harbourline Money");
  });

  test("a row opens the partner page", async ({ page }) => {
    await page.goto("/partners");
    await partnerItems(page)
      .filter({ hasText: PARTNERS.harbourline.name })
      .getByRole("link", { name: PARTNERS.harbourline.name })
      .click();
    await expect(page).toHaveURL(new RegExp(`/partners/${PARTNERS.harbourline.id}`));
    await expect(h1(page)).toHaveText(PARTNERS.harbourline.name);
  });
});
