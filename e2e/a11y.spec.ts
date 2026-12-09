import AxeBuilder from "@axe-core/playwright";
import { expect, expectNoHorizontalOverflow, PARTNERS, test, waitForCharts } from "./fixtures";

const H = `/partners/${PARTNERS.harbourline.id}`;

/** Every page and important state. `charts` = wait for the 4 Recharts charts first. */
const TARGETS: { path: string; charts?: boolean; status?: number }[] = [
  { path: "/" },
  { path: "/tasks" },
  { path: "/tasks?view=done" },
  { path: "/alerts" },
  { path: "/partners" },
  { path: "/partners?scope=all&churned=1" },
  { path: H, charts: true },
  { path: `${H}?tab=activity` },
  { path: `${H}?tab=stakeholders` },
  { path: `${H}?tab=renewal` },
  { path: `${H}?tab=tasks` },
  { path: `${H}/brief` },
  { path: `/partners/${PARTNERS.ostara.id}` },
  { path: "/renewals" },
  { path: "/renewals?view=timeline" },
  { path: "/renewals?view=table" },
  { path: "/team" },
  { path: "/data" },
  { path: "/data?tab=connectors" },
  { path: "/data?tab=api" },
  { path: "/data?tab=history" },
  { path: "/templates" },
  { path: "/design-system" },
  { path: "/partners/00000000-0000-4000-8000-000000000000", status: 404 },
  { path: "/does-not-exist", status: 404 },
];

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test.describe("accessibility", () => {
  for (const target of TARGETS) {
    test(`${target.path}: axe, landmarks, h1, overflow`, async ({ page, isMobile }) => {
      const response = await page.goto(target.path);
      expect(response?.status()).toBe(target.status ?? 200);
      if (target.charts) await waitForCharts(page, 4);
      await page.waitForLoadState("networkidle");

      const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
      const serious = results.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          nodes: v.nodes.slice(0, 5).map((n) => `${n.target.join(" ")} ${n.html.slice(0, 120)}`),
        }));
      expect(serious, "serious / critical axe violations").toEqual([]);

      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
        "href",
        "#main",
      );
      await expect(page.locator("main#main")).toHaveCount(1);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");

      if (isMobile) await expectNoHorizontalOverflow(page, target.path);
    });
  }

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
});
