import type { Locator } from "@playwright/test";
import {
  expect,
  h1,
  hydrated,
  PARTNERS,
  perProject,
  test,
  toasts,
  unique,
  waitForCharts,
} from "./fixtures";

const H = PARTNERS.harbourline;

test.describe("Account 360", () => {
  test("Harbourline overview: health, charts and alerts", async ({ page }) => {
    await page.goto(`/partners/${H.id}`);
    await expect(h1(page)).toHaveText(H.name);

    const health = page.getByTestId("health-score");
    await expect(health).toContainText("Health score 30 out of 100");
    await expect(health.locator('[data-testid^="health-component-"]')).toHaveCount(5);

    await waitForCharts(page, 4);

    const alerts = page.getByTestId("partner-alerts").getByTestId("alert-item");
    await expect(alerts).toHaveCount(3);
    // Each alert offers "Create task" until a follow-up exists.
    for (const alert of await alerts.all()) {
      await expect(
        alert.getByRole("button", { name: "Create task" }).or(alert.getByText("Task open")),
      ).toBeVisible();
    }
  });

  test("alert → Create task marks the alert as handled", async ({ page }, info) => {
    // Each project uses a different Harbourline alert so they don't race.
    const rule = perProject(info, "Spend drop", "No recent contact");
    await page.goto(`/partners/${H.id}`);
    const alert = page
      .getByTestId("partner-alerts")
      .getByTestId("alert-item")
      .filter({ hasText: rule });
    const create = alert.getByRole("button", { name: "Create task" });
    if (await create.isVisible()) {
      await (await hydrated(create)).click();
      await expect(toasts(page).filter({ hasText: "Task created" })).toBeVisible();
    }
    await expect(alert.getByText("Task open")).toBeVisible();
    await page.reload();
    await expect(
      page
        .getByTestId("partner-alerts")
        .getByTestId("alert-item")
        .filter({ hasText: rule })
        .getByText("Task open"),
    ).toBeVisible();
  });

  test("tabs are addressable with ?tab=", async ({ page }) => {
    const tabs: [string, RegExp, string][] = [
      ["activity", /^Activity/, "activity-timeline"],
      ["stakeholders", /^Stakeholders/, "stakeholder-gaps"],
      ["renewal", /^Renewal/, "renewal-playbook"],
      ["tasks", /^Tasks/, "task-row"],
    ];
    for (const [tab, name, testId] of tabs) {
      await test.step(tab, async () => {
        await page.goto(`/partners/${H.id}?tab=${tab}`);
        await expect(
          page.getByRole("navigation", { name: "Account sections" }).getByRole("link", { name }),
        ).toHaveAttribute("aria-current", "page");
        await expect(page.getByTestId(testId).first()).toBeVisible();
      });
    }
    // An unknown tab falls back to the overview.
    const response = await page.goto(`/partners/${H.id}?tab=nope`);
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId("health-score")).toBeVisible();
  });

  test("logged activity appears in the timeline", async ({ page }, info) => {
    const partner = perProject(info, PARTNERS.selkie, PARTNERS.verdeo);
    const subject = unique("QA meeting");
    await page.goto(`/partners/${partner.id}?tab=activity`);
    const form = page.getByTestId("activity-composer");
    await (await hydrated(form.getByRole("radio", { name: "Meeting" }))).click();
    await form.getByRole("textbox", { name: "Subject" }).fill(subject);
    await form
      .getByRole("textbox", { name: "Notes" })
      .fill("Walked through the roadmap; next step agreed.");
    await form.getByRole("button", { name: "Log meeting" }).click();
    await expect(toasts(page).first()).toBeVisible();
    await expect(page.getByTestId("activity-timeline")).toContainText(subject);
  });

  test("email composer suggests a template, fills the partner and logs on copy", async ({
    page,
    context,
    isMobile,
  }, info) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const partner = perProject(info, PARTNERS.tidewater, PARTNERS.saltmarsh);
    await page.goto(`/partners/${partner.id}?action=email`);
    const composer = page.getByTestId("email-composer");
    await expect(composer).toBeVisible();

    const select = composer.getByTestId("email-template");
    await expect(select.locator("option:checked")).toHaveText(/\(suggested\)$/);
    await expect(composer.getByText("Suggested for this account")).toBeVisible();

    const subject = await composer.getByRole("textbox", { name: "Subject" }).inputValue();
    expect(subject.length).toBeGreaterThan(0);

    if (isMobile) await composer.getByRole("radio", { name: "Preview" }).click();
    const preview = composer.getByRole("region", { name: "Preview" });
    await expect(preview).toContainText(partner.name);
    await expect(preview).not.toContainText("{{");

    await composer.getByRole("button", { name: "Copy & log" }).click();
    await expect(toasts(page).filter({ hasText: "Email copied" })).toBeVisible();
    await expect(composer).toBeHidden();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain(`Subject: ${subject}`);

    await page.goto(`/partners/${partner.id}?tab=activity`);
    await expect(page.getByTestId("activity-timeline")).toContainText(subject);
  });

  test("stakeholder gaps and sentiment change", async ({ page }, info) => {
    await page.goto(`/partners/${H.id}?tab=stakeholders`);
    await expect(page.getByTestId("stakeholder-gaps")).toContainText("No executive sponsor");

    const partner = perProject(info, PARTNERS.selkie, PARTNERS.verdeo);
    await page.goto(`/partners/${partner.id}?tab=stakeholders`);
    const card = page.getByTestId("contact-card").first();
    const badge = card.getByTestId("contact-sentiment");
    const before = (await badge.textContent())?.trim();
    const next = before === "Positive" ? "Neutral" : "Positive";
    await (await hydrated(card.getByRole("button", { name: /^Actions for / }))).click();
    await page.getByRole("menuitemradio", { name: next }).click();
    await expect(toasts(page).filter({ hasText: `marked ${next.toLowerCase()}` })).toBeVisible();
    await expect(badge).toHaveText(next);
    await page.reload();
    await expect(
      page.getByTestId("contact-card").first().getByTestId("contact-sentiment"),
    ).toHaveText(next);
  });

  test("renewal stage change and playbook checklist", async ({ page }, info) => {
    const partner = perProject(info, PARTNERS.quaystone, PARTNERS.coralis);
    await page.goto(`/partners/${partner.id}?tab=renewal`);
    const stages = page.getByRole("list", { name: "Renewal stage" });
    const current = await stages.getByRole("button", { name: /\(current stage\)$/ }).textContent();
    const target = current?.includes("Negotiation") ? "Verbal" : "Negotiation";
    await (await hydrated(stages.getByRole("button", { name: new RegExp(`^${target}`) }))).click();
    await expect(stages.getByRole("button", { name: `${target} (current stage)` })).toBeVisible();
    await page.reload();
    await expect(
      page
        .getByRole("list", { name: "Renewal stage" })
        .getByRole("button", { name: `${target} (current stage)` }),
    ).toBeVisible();

    // Playbook: create the task for the first open step if needed, then complete it.
    const steps = page.getByTestId("playbook-step");
    const actionable = (s: Locator) => s.getByRole("button", { name: /^(Create task|Complete)$/ });
    const step = steps
      .filter({ has: page.getByRole("button", { name: /^(Create task|Complete)$/ }) })
      .first();
    const key = (await step.locator("span.tabular").first().textContent())?.trim() ?? "";
    expect(key).toMatch(/^T-\d+$/);
    const row = steps.filter({ hasText: key });
    if (await row.getByRole("button", { name: "Create task" }).isVisible()) {
      await row.getByRole("button", { name: "Create task" }).click();
      await expect(toasts(page).filter({ hasText: "Playbook task created" })).toBeVisible();
      await page.reload();
    }
    await actionable(steps.filter({ hasText: key })).click();
    await expect(toasts(page).filter({ hasText: `${key} done` })).toBeVisible();
    await expect(steps.filter({ hasText: key })).toHaveAttribute("data-state", "done");
  });

  test("account brief renders", async ({ page }) => {
    await page.goto(`/partners/${H.id}/brief`);
    await expect(h1(page)).toHaveText(H.name);
    await expect(page.getByTestId("account-brief")).toBeVisible();
    await expect(page.getByTestId("brief-headline")).not.toBeEmpty();
    for (const heading of ["Highlights", "Risks", "Stakeholders", "Renewal", "Open follow-ups"]) {
      await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    }
    await expect(page.getByRole("button", { name: "Print / Save as PDF" })).toBeVisible();
  });

  test("churned partner shows a notice instead of health", async ({ page }) => {
    await page.goto(`/partners/${PARTNERS.ostara.id}`);
    await expect(h1(page)).toHaveText(PARTNERS.ostara.name);
    await expect(page.getByTestId("churned-notice")).toBeVisible();
    await expect(page.getByTestId("health-score")).toHaveCount(0);
  });

  for (const [label, path] of [
    ["unknown uuid", "/partners/00000000-0000-4000-8000-000000000000"],
    ["malformed id", "/partners/not-a-partner"],
    ["unknown uuid brief", "/partners/00000000-0000-4000-8000-000000000000/brief"],
  ] as const) {
    test(`${label} → 404`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.getByTestId("partner-not-found")).toBeVisible();
      await expect(h1(page)).toHaveCount(1);
    });
  }
});
