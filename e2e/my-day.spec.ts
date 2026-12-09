import type { Page } from "@playwright/test";
import { expect, h1, hydrated, MEMBERS, taskItems, test, toasts, unique } from "./fixtures";

/** Adds a task due today through the Quick add card and waits for it in the queue. */
async function quickAdd(page: Page, title: string) {
  const card = page.getByTestId("quick-add");
  await (await hydrated(card.getByTestId("quick-add-title"))).fill(title);
  await card.getByRole("button", { name: "Today" }).click();
  await card.getByTestId("quick-add-submit").click();
  await expect(toasts(page).filter({ hasText: "Task added" }).first()).toBeVisible();
  // Earlier tests add tasks too, so the Today group may be collapsed behind "Show N more".
  const today = page.getByTestId("queue-group-today");
  await expect(today).toBeVisible();
  const more = today.getByTestId("queue-show-more");
  const item = page.getByTestId("queue-item").filter({ hasText: title });
  await expect(async () => {
    if (await more.isVisible()) await more.click();
    await expect(item).toHaveCount(1, { timeout: 1_000 });
  }).toPass();
  return item;
}

test.describe("My Day", () => {
  test("greets the persona and shows the as-of date", async ({ page }) => {
    await page.goto("/");
    await expect(h1(page)).toHaveText("Good morning, Maya");
    await expect(page.getByTestId("today-date")).toHaveText("Monday, 30 November 2026");
    await expect(page.getByTestId("today-summary")).toContainText(/\d+ overdue/);
  });

  test("priority queue is non-empty and every item says why", async ({ page }) => {
    await page.goto("/");
    const items = page.getByTestId("queue-item");
    expect(await items.count()).toBeGreaterThan(3);
    for (const reason of await page.getByTestId("queue-reason").all()) {
      await expect(reason).not.toBeEmpty();
    }
    await expect(page.getByTestId("queue-group-now")).toBeVisible();
    // Harbourline's overdue T-60 milestone is the top item in the seeded data.
    await expect(page.getByRole("region", { name: "Needs action now" })).toContainText(
      "Harbourline Money",
    );
  });

  test("quick add, complete with undo", async ({ page }) => {
    const title = unique("QA quick add");
    await page.goto("/");
    const item = await quickAdd(page, title);

    await item.getByTestId("queue-complete").click();
    await expect(item).toHaveCount(0);
    const toast = toasts(page).filter({ hasText: "Task completed" });
    await expect(toast).toBeVisible();

    await toast.getByRole("button", { name: "Undo" }).click();
    await expect(toasts(page).filter({ hasText: "Task reopened" })).toBeVisible();
    await expect(page.getByTestId("queue-item").filter({ hasText: title })).toHaveCount(1);
  });

  test("snooze hides a task until later", async ({ page }) => {
    const title = unique("QA snooze");
    await page.goto("/");
    const item = await quickAdd(page, title);

    await item.getByTestId("queue-snooze").click();
    const menu = page.getByTestId("snooze-menu");
    await expect(menu).toBeVisible();
    await menu.getByRole("menuitem").first().click();
    await expect(toasts(page).filter({ hasText: /^Snoozed until/ })).toBeVisible();
    await expect(page.getByTestId("queue-item").filter({ hasText: title })).toHaveCount(0);

    await page.goto(`/tasks?view=snoozed&q=${encodeURIComponent(title)}`);
    await expect(taskItems(page).filter({ hasText: title })).toHaveCount(1);
  });

  test("calendar subscribe link points at the persona's feed", async ({ page }) => {
    await page.goto("/");
    const card = page.getByTestId("calendar-subscribe");
    await expect(card.getByTestId("calendar-url")).toContainText(
      `/api/calendar/${MEMBERS.maya}.ics`,
    );
    await expect(card.getByRole("link", { name: "Download .ics" })).toHaveAttribute(
      "href",
      `/api/calendar/${MEMBERS.maya}.ics`,
    );
  });
});
