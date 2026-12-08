import { expect, PAGES, partnerId, test } from "./fixtures";

test.describe("app shell", () => {
  for (const path of PAGES) {
    test(`${path} shows the demo badge and loads without errors`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      const badge = page.getByTestId("demo-badge").filter({ visible: true });
      await expect(badge).toHaveCount(1);
      await expect(badge).toHaveText("Demo – simulated data");
    });
  }

  test("partner page shows the demo badge and loads without errors", async ({ page }) => {
    const id = await partnerId(page, "Harbourline Money");
    await page.goto(`/partners/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Harbourline Money");
    await expect(page.getByTestId("demo-badge").filter({ visible: true })).toHaveText(
      "Demo – simulated data",
    );
  });

  test("nav shows the active alert count", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("nav-alert-count").filter({ visible: true })).toContainText("5");
  });
});

test.describe("theme", () => {
  test.use({ colorScheme: "light" });

  test("switching to dark adds the dark class and persists after reload", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).not.toHaveClass(/\bdark\b/);

    if (isMobile) {
      // Compact cycle button: system → light → dark.
      const cycle = page.getByRole("button", { name: /^Theme:/ });
      await cycle.click();
      await expect(page.getByRole("button", { name: /^Theme: Light/ })).toBeVisible();
      await page.getByRole("button", { name: /^Theme: Light/ }).click();
      await expect(page.getByRole("button", { name: /^Theme: Dark/ })).toBeVisible();
    } else {
      const dark = page.getByRole("button", { name: "Dark" });
      await dark.click();
      await expect(dark).toHaveAttribute("aria-pressed", "true");
    }
    await expect(html).toHaveClass(/\bdark\b/);

    await page.reload();
    await expect(html).toHaveClass(/\bdark\b/);
  });
});
