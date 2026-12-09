import { test as base, expect, type Locator, type Page, type TestInfo } from "@playwright/test";

/** Console messages that are expected and not an app bug. */
const IGNORED_CONSOLE = [
  // Chrome logs the 404 document response of not-found pages as a console error.
  /Failed to load resource: the server responded with a status of 404/,
];

/**
 * Every test fails if the page logs a console error or throws an uncaught exception
 * (hydration mismatches, React errors, failed client fetches, ...).
 */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() !== "error") return;
        const text = msg.text();
        if (IGNORED_CONSOLE.some((re) => re.test(text))) return;
        errors.push(`console.error: ${text}`);
      });
      page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
      await use(errors);
      expect(errors, "console errors / uncaught exceptions").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/*
 * Ids come from the deterministic seed (src/seed, DEFAULT_SEED 20261130), so they are stable
 * across server restarts in fixture mode.
 */
export const MEMBERS = {
  maya: "3410b132-9767-4da9-986d-d06ecdf0c79c",
  daniel: "ac4c8399-8d01-49cd-9b88-e9c78d86f9d8",
  priya: "3a1fbad2-8d72-4b34-88d9-9eb9969c7c88",
  tomas: "6bc29d9e-ed49-4d41-806f-ba11732eedfe",
  grace: "19dd74f0-0f73-4b7e-bdca-b15c7414df1c",
  sofia: "cfebf223-58f2-466a-9a89-e678b798ee0c",
} as const;

export interface Partner {
  id: string;
  name: string;
}

export const PARTNERS = {
  harbourline: { id: "30d74849-a6cf-4f26-8159-ebdd61ac4eca", name: "Harbourline Money" },
  ostara: { id: "3f2ffd9c-2ae8-417f-9937-e3a344ccf67a", name: "Ostara Market" },
  gildmoor: { id: "44901afc-0596-490e-9fce-65462c1ad3a5", name: "Gildmoor Market" },
  tidewater: { id: "c7c23c94-0c0e-4b8d-8e8a-42c646d3bcd5", name: "Tidewater Neo" },
  saltmarsh: { id: "dbc6de10-1a4a-4238-9f9c-9d95cddfbc19", name: "Saltmarsh Finance" },
  quaystone: { id: "d1c9acdc-4ba8-4963-ac9e-80a3c9c74831", name: "Quaystone Finance" },
  coralis: { id: "6395052b-c2e4-43cb-97f3-02b24d19d559", name: "Coralis Market" },
  selkie: { id: "bad90e58-b41b-4d00-87bf-717303ef581f", name: "Selkie Money" },
  verdeo: { id: "5dcc69f3-ce03-4683-8a62-58e5571c5f75", name: "Verdeo Wallet" },
  fjellmark: { id: "1ce45dec-1673-4ba0-9425-ab61766e1744", name: "Fjellmark Pay" },
} satisfies Record<string, Partner>;

export type PartnerKey = keyof typeof PARTNERS;

/** Every top-level page with its nav label and h1. */
export const PAGES = [
  { path: "/", label: "My Day", h1: /^Good morning, / },
  { path: "/tasks", label: "Tasks", h1: /^Tasks$/ },
  { path: "/alerts", label: "Alerts", h1: /^Alerts$/ },
  { path: "/partners", label: "Partners", h1: /^Partners$/ },
  { path: "/renewals", label: "Renewals", h1: /^Renewals$/ },
  { path: "/team", label: "Team", h1: /^Team$/ },
  { path: "/data", label: "Data hub", h1: /^Data hub$/ },
  { path: "/templates", label: "Templates", h1: /^Email templates$/ },
  { path: "/design-system", label: "Design system", h1: /^Pulse design system$/ },
] as const;

/**
 * Both projects (desktop + mobile) and every worker share one in-memory server. Tests that write
 * pick a different partner per project so they never race on the same record.
 */
export function perProject<T>(info: TestInfo, desktop: T, mobile: T): T {
  return info.project.name === "mobile" ? mobile : desktop;
}

/** A string no other test (or earlier run against the same server) has used. */
export function unique(prefix: string): string {
  return `${prefix} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Partner rows (md+) or partner cards (phones) – whichever layout is visible. */
export function partnerItems(page: Page): Locator {
  return page
    .locator('[data-testid="partner-row"], [data-testid="partner-card"]')
    .filter({ visible: true });
}

/** Task table rows (md+) or task cards (phones). */
export function taskItems(page: Page): Locator {
  return page
    .locator('[data-testid="task-row"], [data-testid="task-card"]')
    .filter({ visible: true });
}

/** Sonner toasts. */
export function toasts(page: Page): Locator {
  return page.locator("[data-sonner-toast]");
}

export function h1(page: Page): Locator {
  return page.getByRole("heading", { level: 1 });
}

/** Opens the phone "More" sheet (no-op target on desktop). */
export async function openMore(page: Page): Promise<Locator> {
  const more = page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "More" });
  await (await hydrated(more)).click();
  const sheet = page.getByRole("dialog", { name: "More" });
  await expect(sheet).toBeVisible();
  return sheet;
}

/** Closes the phone "More" sheet if it is open. */
export async function closeMore(page: Page, isMobile: boolean): Promise<void> {
  if (!isMobile) return;
  const sheet = page.getByRole("dialog", { name: "More" });
  if (await sheet.isVisible()) {
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
  }
}

/** Clicks a main navigation entry: sidebar on desktop, tab bar or "More" sheet on phones. */
export async function navigate(page: Page, label: string, isMobile: boolean): Promise<void> {
  const name = new RegExp(`^${label}\\b`);
  if (!isMobile) {
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();
    return;
  }
  const tab = page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name })
    .filter({ visible: true });
  if ((await tab.count()) > 0) {
    await tab.click();
    return;
  }
  const sheet = await openMore(page);
  await sheet.getByRole("link", { name }).click();
}

/** Where the persona switcher and theme toggle live: sidebar (desktop) or "More" sheet. */
export async function shellControls(page: Page, isMobile: boolean): Promise<Locator> {
  if (isMobile) return openMore(page);
  return page.getByRole("complementary").first();
}

/** Switches persona through the UI and waits for the confirmation toast. */
export async function switchPersona(page: Page, name: string, isMobile: boolean): Promise<void> {
  const scope = await shellControls(page, isMobile);
  await (await hydrated(scope.getByRole("button", { name: /, switch persona$/ }))).click();
  await page.getByRole("menuitem", { name: new RegExp(name) }).click();
  await expect(toasts(page).filter({ hasText: `You are now ${name}` })).toBeVisible();
  // While the menu animates out it hides the rest of the page (incl. the "More" sheet) from the
  // accessibility tree; wait for it so closeMore sees the sheet.
  await expect(page.getByRole("menu")).toHaveCount(0);
  await closeMore(page, isMobile);
}

/** Waits until every Recharts chart on the page has drawn its SVG surface. */
export async function waitForCharts(page: Page, count = 4): Promise<void> {
  const charts = page.locator('[data-testid^="chart-"]:not([data-testid="chart-table"])');
  await expect(charts).toHaveCount(count);
  for (const chart of await charts.all()) {
    await expect(chart.locator("svg.recharts-surface").first()).toBeVisible();
  }
}

/**
 * Resolves once React has hydrated the element (it carries React's props), so the first click or
 * change right after a navigation isn't lost. Returns the locator for chaining.
 */
export async function hydrated(locator: Locator): Promise<Locator> {
  await expect
    .poll(() =>
      locator.evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactProps$"))),
    )
    .toBe(true);
  return locator;
}

/** Fails when the document is wider than the viewport. */
export async function expectNoHorizontalOverflow(page: Page, label: string): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, `${label}: scrollWidth ${scrollWidth} > clientWidth ${clientWidth}`).toBe(
    clientWidth,
  );
}
