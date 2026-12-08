import path from "node:path";
import { expect, type Page, test } from "@playwright/test";

/*
 * Captures the README screenshots into docs/screenshots/.
 * Run with: npx playwright test -c e2e/screenshots.config.ts
 *
 * Desktop shots are viewport-sized (not fullPage) because the fixed desktop sidebar only
 * renders in the first viewport of a full-page capture; the partner page uses a tall viewport.
 */

const OUT = path.resolve(import.meta.dirname, "..", "docs", "screenshots");

type Theme = "light" | "dark";

interface Shot {
  file: string;
  /** A path, or a partner name to resolve to `/partners/<id>`. */
  target: { path: string } | { partner: string };
  theme: Theme;
  viewport: { width: number; height: number };
  mobile?: boolean;
}

const DESKTOP = { width: 1440, height: 900 };
const DESKTOP_TALL = { width: 1440, height: 1600 };
const PHONE = { width: 390, height: 844 };

const SHOTS: Shot[] = [
  { file: "portfolio-light.png", target: { path: "/" }, theme: "light", viewport: DESKTOP },
  { file: "portfolio-dark.png", target: { path: "/" }, theme: "dark", viewport: DESKTOP },
  {
    file: "partner-light.png",
    target: { partner: "Harbourline Money" },
    theme: "light",
    viewport: DESKTOP_TALL,
  },
  {
    file: "partner-dark.png",
    target: { partner: "Harbourline Money" },
    theme: "dark",
    viewport: DESKTOP_TALL,
  },
  { file: "renewals-light.png", target: { path: "/renewals" }, theme: "light", viewport: DESKTOP },
  { file: "alerts-dark.png", target: { path: "/alerts" }, theme: "dark", viewport: DESKTOP },
  {
    file: "mobile-portfolio.png",
    target: { path: "/" },
    theme: "light",
    viewport: PHONE,
    mobile: true,
  },
  {
    file: "mobile-partner.png",
    target: { partner: "Harbourline Money" },
    theme: "light",
    viewport: PHONE,
    mobile: true,
  },
];

async function resolvePath(page: Page, target: Shot["target"]): Promise<string> {
  if ("path" in target) return target.path;
  await page.goto(`/?churned=1&q=${encodeURIComponent(target.partner)}`);
  const id = await page
    .locator('[data-testid="partner-row"], [data-testid="partner-card"]')
    .filter({ visible: true })
    .filter({ hasText: target.partner })
    .first()
    .getAttribute("data-partner-id");
  if (id === null) throw new Error(`Partner not found: ${target.partner}`);
  return `/partners/${id}`;
}

async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  const charts = page.locator('[data-testid^="chart-"]');
  for (const chart of await charts.all()) {
    await expect(chart.locator("svg.recharts-surface")).toBeVisible();
  }
  await page.evaluate(() => document.fonts.ready);
}

for (const shot of SHOTS) {
  test.describe(shot.file, () => {
    test.use({
      viewport: shot.viewport,
      colorScheme: shot.theme,
      deviceScaleFactor: shot.mobile ? 2 : 1,
      isMobile: shot.mobile ?? false,
      hasTouch: shot.mobile ?? false,
    });

    test(`capture ${shot.file}`, async ({ page }) => {
      await page.addInitScript((theme) => {
        try {
          window.localStorage.setItem("pulse-theme", theme);
        } catch {
          // ignore
        }
      }, shot.theme);

      const target = await resolvePath(page, shot.target);
      await page.goto(target);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("html")).toHaveClass(
        shot.theme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/,
      );
      await settle(page);
      // Keep the caret / focus rings out of the picture.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

      await page.screenshot({
        path: path.join(OUT, shot.file),
        animations: "disabled",
        caret: "hide",
      });
    });
  });
}
