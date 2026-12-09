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

/**
 * Known bug, reported to the design-system owner: the PageHeader demo on /design-system
 * renders a second <h1> ("Partners"). Remove the entry once fixed – the test then fails as a
 * reminder because it expects exactly the buggy count.
 */
const KNOWN_H1_COUNT: Record<string, number> = { "/design-system": 2 };

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/**
 * Serious violations that are reported as app bugs (see the QA report) but not fixed yet.
 * Each entry is matched narrowly (rule + the failing node) so anything new still fails the test.
 * Matches are attached to the test as "known a11y bug" annotations. Delete entries as they are fixed.
 */
const KNOWN_VIOLATIONS: { rule: string; node: RegExp; where: string }[] = [
  // WCAG 2.5.3 Label in Name: aria-label doesn't contain the visible text.
  {
    rule: "label-content-name-mismatch",
    node: /aria-label="Search partners, pag/,
    where: "shell/top-bar.tsx:37",
  },
  {
    rule: "label-content-name-mismatch",
    node: /aria-label="Acting as /,
    where: "shell/persona-switcher.tsx:56",
  },
  {
    rule: "label-content-name-mismatch",
    node: /data-testid="queue-complete"/,
    where: "today/priority-queue.tsx:335",
  },
  {
    rule: "label-content-name-mismatch",
    node: /data-testid="stage-/,
    where: "partner/renewal-tab.tsx:123",
  },
  // Text dimmed with opacity-70 drops below 4.5:1 (churned rows, unused merge fields).
  {
    rule: "color-contrast",
    node: /opacity-70/,
    where: "partner-table.tsx:141,211; template-detail.tsx:239",
  },
  // Merge-field chips inside those dimmed (opacity-70) rows on /templates.
  {
    rule: "color-contrast",
    node: /^<span title="[^"]+" class="mx-px inline-flex/,
    where: "templates/template-detail.tsx:239",
  },
  // Design-system demo of the solid Badge variant: white on bg-positive/info/critical/gray-9.
  { rule: "color-contrast", node: /border-transparent text-white/, where: "ui/badge.tsx:85" },
  // Design-system code samples scroll horizontally on phones but can't be focused.
  {
    rule: "scrollable-region-focusable",
    node: /^<pre class="scrollbar-none overflow-x-auto/,
    where: "design-system/_components/doc.tsx:56",
  },
];

test.describe("accessibility", () => {
  for (const target of TARGETS) {
    test(`${target.path}: axe, landmarks, h1, overflow`, async ({ page, isMobile }) => {
      const response = await page.goto(target.path);
      expect(response?.status()).toBe(target.status ?? 200);
      if (target.charts) await waitForCharts(page, 4);
      await page.waitForLoadState("networkidle");

      const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
      const known = new Set<string>();
      const serious = results.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          nodes: v.nodes
            .filter((n) => {
              const text = `${n.html} ${n.target.join(" ")}`;
              const match = KNOWN_VIOLATIONS.find((k) => k.rule === v.id && k.node.test(text));
              if (match) known.add(`${v.id} @ ${match.where}`);
              return match === undefined;
            })
            .slice(0, 5)
            .map((n) => `${n.target.join(" ")} ${n.html.slice(0, 120)}`),
        }))
        .filter((v) => v.nodes.length > 0);
      for (const description of known) {
        test.info().annotations.push({ type: "known a11y bug", description });
      }
      expect(serious, "serious / critical axe violations").toEqual([]);

      const knownH1 = KNOWN_H1_COUNT[target.path];
      if (knownH1 !== undefined) {
        test.info().annotations.push({ type: "known bug", description: "duplicate h1" });
      }
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(knownH1 ?? 1);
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
