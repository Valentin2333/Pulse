import type { Page } from "@playwright/test";
import { expect, PAGES, partnerId, test, waitForCharts } from "./fixtures";

async function pathsToCheck(page: Page): Promise<string[]> {
  const harbourline = await partnerId(page, "Harbourline Money");
  const ostara = await partnerId(page, "Ostara Market");
  return [
    ...PAGES,
    "/?churned=1",
    `/partners/${harbourline}`,
    `/partners/${ostara}`,
    "/partners/00000000-0000-4000-8000-000000000000",
    "/does-not-exist",
  ];
}

test.describe("accessibility smoke", () => {
  test("one h1, a skip link and a main landmark on every page", async ({ page }) => {
    for (const path of await pathsToCheck(page)) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }), path).toHaveCount(1);
        const skip = page.getByRole("link", { name: "Skip to content" });
        await expect(skip, path).toHaveAttribute("href", "#main");
        await expect(page.getByRole("main"), path).toHaveCount(1);
        await expect(page.locator("main#main"), path).toHaveCount(1);
        await expect(page.locator("html"), path).toHaveAttribute("lang", "en");
      });
    }
  });

  test("skip link is the first focusable element and moves focus to main", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Keyboard flow is checked on desktop");
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  test("no horizontal overflow on phones", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Phone layout only");
    for (const path of await pathsToCheck(page)) {
      await test.step(path, async () => {
        await page.goto(path);
        if (path.startsWith("/partners/") && !path.includes("00000000")) {
          if (await page.getByTestId("chart-spend").count()) await waitForCharts(page);
        }
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth, `${path} scrollWidth`).toBeLessThanOrEqual(clientWidth);
      });
    }
  });
});
