import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { PARTNERS } from "./fixtures";

/*
 * Captures the README screenshots into docs/screenshots/.
 * Run with: npm run screenshots  (on a fresh server, so the seeded data is pristine).
 *
 * Desktop shots are viewport captures, not fullPage: the sticky sidebar and top bar only render
 * in the first viewport of a full-page capture. Long pages use a taller viewport instead.
 */

const OUT = path.resolve(import.meta.dirname, "..", "docs", "screenshots");
const CSV = path.join(import.meta.dirname, "fixtures", "tasks-import.csv");
const H = `/partners/${PARTNERS.harbourline.id}`;

type Theme = "light" | "dark";

interface Shot {
  file: string;
  path: string;
  theme: Theme;
  /** Viewport height; width is 1440 on desktop and 390 on phones. */
  height?: number;
  mobile?: boolean;
  /** Extra steps after the page has loaded (open a dialog, advance a wizard…). */
  prepare?: (page: Page) => Promise<void>;
}

const SHOTS: Shot[] = [
  { file: "my-day-light.png", path: "/", theme: "light", height: 1100 },
  { file: "my-day-dark.png", path: "/", theme: "dark", height: 1100 },
  { file: "partners-light.png", path: "/partners", theme: "light", height: 1100 },
  { file: "account-overview-light.png", path: H, theme: "light", height: 1700 },
  { file: "account-renewal-dark.png", path: `${H}?tab=renewal`, theme: "dark", height: 1400 },
  {
    file: "email-composer-light.png",
    path: `${H}?action=email`,
    theme: "light",
    prepare: async (page) => {
      await expect(page.getByTestId("email-composer")).toBeVisible();
    },
  },
  { file: "renewals-board-light.png", path: "/renewals", theme: "light", height: 1100 },
  { file: "tasks-light.png", path: "/tasks", theme: "light" },
  {
    file: "data-import-light.png",
    path: "/data",
    theme: "light",
    height: 1100,
    prepare: async (page) => {
      // Validation is a dry run: nothing is written, so the server stays pristine.
      const wizard = page.getByTestId("import-wizard");
      await wizard
        .locator("label")
        .filter({ has: page.getByRole("radio", { name: /^Tasks/ }) })
        .click();
      await wizard.getByRole("button", { name: "Continue" }).click();
      await wizard.locator('input[type="file"]').setInputFiles(CSV);
      await wizard.getByRole("button", { name: "Validate file" }).click();
      await expect(wizard.getByTestId("import-step-review")).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 0));
    },
  },
  { file: "templates-dark.png", path: "/templates", theme: "dark", height: 1100 },
  { file: "team-light.png", path: "/team", theme: "light", height: 1100 },
  { file: "design-system-light.png", path: "/design-system", theme: "light" },
  { file: "mobile-my-day.png", path: "/", theme: "light", mobile: true },
  { file: "mobile-account.png", path: H, theme: "light", mobile: true },
  {
    file: "mobile-renewals.png",
    path: "/renewals",
    theme: "light",
    mobile: true,
    prepare: async (page) => {
      // On phones the forecast card fills the first screen; show the board instead.
      await page.getByRole("navigation", { name: "Pipeline views" }).evaluate((el) => {
        el.scrollIntoView({ block: "start" });
        window.scrollBy(0, -72);
      });
      // Swipe the board to the first busy column (the board opens on "Not started").
      await page.getByTestId("renewal-board").evaluate((board) => {
        const column = board.querySelector<HTMLElement>('[data-stage="proposal"]');
        if (column) board.scrollLeft = column.offsetLeft - 16;
      });
    },
  },
];

async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  for (const chart of await page.locator('[data-testid^="chart-"]').all()) {
    if (await chart.isVisible()) {
      await expect(chart.locator("svg.recharts-surface").first()).toBeVisible();
    }
  }
  await page.evaluate(() => document.fonts.ready);
}

for (const shot of SHOTS) {
  test.describe(shot.file, () => {
    test.use({
      viewport: shot.mobile
        ? { width: 390, height: shot.height ?? 844 }
        : { width: 1440, height: shot.height ?? 900 },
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

      await page.goto(shot.path);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      await expect(page.locator("html")).toHaveClass(
        shot.theme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/,
      );
      await settle(page);
      if (shot.prepare) await shot.prepare(page);
      await settle(page);
      // Keep the caret / focus rings and toasts out of the picture.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 10_000 });

      await page.screenshot({
        path: path.join(OUT, shot.file),
        animations: "disabled",
        caret: "hide",
      });
    });
  });
}
