import type { Page } from "@playwright/test";
import { expect, h1, hydrated, taskItems, test, toasts, unique } from "./fixtures";

/** Creates a task due today through the My Day quick-add card. */
async function addTask(page: Page, title: string, priority: "Low" | "Med" | "High" = "Med") {
  await page.goto("/");
  const card = page.getByTestId("quick-add");
  await (await hydrated(card.getByTestId("quick-add-title"))).fill(title);
  await card.getByRole("radio", { name: priority }).click();
  await card.getByTestId("quick-add-submit").click();
  await expect(toasts(page).filter({ hasText: "Task added" }).first()).toBeVisible();
  await expect(card.getByTestId("quick-add-title")).toHaveValue("");
}

test.describe("Tasks", () => {
  test("views switch via the URL", async ({ page }) => {
    await page.goto("/tasks?view=upcoming");
    await expect(h1(page)).toHaveText("Tasks");
    await expect(page.getByTestId("tasks-view")).toHaveAttribute("data-view", "upcoming");

    const views = page.getByRole("navigation", { name: "Task views" });
    await expect(views.getByRole("link", { name: /^Upcoming/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await views.getByRole("link", { name: /^Done/ }).click();
    await expect(page).toHaveURL(/view=done/);
    await expect(page.getByTestId("tasks-view")).toHaveAttribute("data-view", "done");

    await views.getByRole("link", { name: /^Overdue/ }).click();
    await expect(page).toHaveURL(/view=overdue/);
    expect(await taskItems(page).count()).toBeGreaterThan(0);

    // Unknown values fall back to a default view instead of erroring.
    const response = await page.goto("/tasks?view=bogus&priority=nope&sort=zzz");
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId("tasks-view")).toBeVisible();
  });

  test("priority, source and scope filters are reflected in the URL", async ({ page }) => {
    await page.goto("/tasks?view=overdue");
    await (await hydrated(page.getByRole("combobox", { name: "Priority" }))).selectOption("high");
    await expect(page).toHaveURL(/priority=high/);
    const rows = taskItems(page);
    expect(await rows.count()).toBeGreaterThan(0);
    for (const row of await rows.all()) await expect(row).toContainText("High");

    await page.getByRole("combobox", { name: "Source" }).selectOption("playbook");
    await expect(page).toHaveURL(/source=playbook/);
    for (const row of await taskItems(page).all()) await expect(row).toContainText("Playbook");

    const scope = page.getByRole("navigation", { name: "Task scope" });
    await scope.getByRole("link", { name: "Team" }).click();
    await expect(page).toHaveURL(/scope=team/);
    await expect(scope.getByRole("link", { name: "Team" })).toHaveAttribute("aria-current", "page");
  });

  test("edit sheet validates and saves", async ({ page }) => {
    const title = unique("QA edit");
    await addTask(page, title);
    await page.goto(`/tasks?view=today&q=${encodeURIComponent(title)}`);
    const row = taskItems(page).filter({ hasText: title });
    await expect(row).toHaveCount(1);
    await (await hydrated(row.getByRole("button", { name: title, exact: true }))).click();

    const sheet = page.getByTestId("task-sheet");
    await expect(sheet).toBeVisible();
    const field = sheet.getByTestId("task-sheet-title");
    await field.fill("ab");
    await sheet.getByTestId("task-sheet-save").click();
    await expect(sheet.getByText("Title must be at least 3 characters")).toBeVisible();

    const renamed = `${title} renamed`;
    await field.fill(renamed);
    await sheet.getByRole("radio", { name: "High" }).click();
    await sheet.getByTestId("task-sheet-save").click();
    await expect(toasts(page).filter({ hasText: "Task updated" })).toBeVisible();
    await expect(sheet).toBeHidden();

    await page.goto(`/tasks?view=today&q=${encodeURIComponent(renamed)}`);
    await expect(taskItems(page).filter({ hasText: renamed })).toContainText("High");
  });

  test("bulk complete", async ({ page, isMobile }) => {
    test.skip(isMobile, "The bulk bar is a desktop (md+) feature");
    const prefix = unique("QA bulk");
    await addTask(page, `${prefix} one`);
    await addTask(page, `${prefix} two`);

    await page.goto(`/tasks?view=today&q=${encodeURIComponent(prefix)}`);
    await expect(taskItems(page)).toHaveCount(2);
    await (await hydrated(page.getByRole("checkbox", { name: "Select all tasks" }))).check();
    await expect(page.getByTestId("bulk-bar")).toContainText("2 selected");
    await page.getByTestId("bulk-complete").click();
    await expect(toasts(page).filter({ hasText: "2 tasks completed" })).toBeVisible();
    await expect(taskItems(page)).toHaveCount(0);

    await page.goto(`/tasks?view=done&q=${encodeURIComponent(prefix)}`);
    await expect(taskItems(page)).toHaveCount(2);
  });
});
