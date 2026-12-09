import {
  expect,
  h1,
  hydrated,
  navigate,
  PAGES,
  PARTNERS,
  shellControls,
  switchPersona,
  taskItems,
  test,
  toasts,
  unique,
} from "./fixtures";

test.describe("app shell", () => {
  test("demo badge is visible", async ({ page, isMobile }) => {
    await page.goto("/");
    if (isMobile) {
      // Phones keep the badge in the "More" sheet to save header space.
      const sheet = await shellControls(page, true);
      await expect(sheet.getByTestId("demo-badge")).toHaveText("Demo – simulated data");
    } else {
      await expect(page.getByTestId("demo-badge").filter({ visible: true })).toHaveText(
        "Demo – simulated data",
      );
    }
  });

  test("navigation reaches every page", async ({ page, isMobile }) => {
    await page.goto("/design-system");
    for (const target of PAGES) {
      await test.step(target.label, async () => {
        await navigate(page, target.label, isMobile);
        await expect(page).toHaveURL(new RegExp(`${target.path === "/" ? "/$" : target.path}`));
        await expect(page.getByRole("heading", { level: 1, name: target.h1 })).toBeVisible();
      });
    }
  });

  test("command palette finds a partner and navigates to it", async ({ page }) => {
    await page.goto("/");
    // The palette shortcut is registered on hydration; the search trigger hydrates with it.
    await hydrated(
      page
        .getByRole("button", { name: /^Search/ })
        .filter({ visible: true })
        .first(),
    );
    const palette = page.getByRole("dialog", { name: "Command palette" });
    // The shortcut listener is added in an effect right after hydration: retry the key press.
    await expect(async () => {
      await page.keyboard.press("Control+k");
      await expect(palette).toBeVisible({ timeout: 1_000 });
    }).toPass();
    await palette.getByRole("combobox").fill("Harbourline");
    await expect(palette.getByRole("option", { name: /Harbourline Money/ }).first()).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/partners/${PARTNERS.harbourline.id}`));
    await expect(h1(page)).toHaveText("Harbourline Money");
  });

  test("new task dialog validates and creates a task", async ({ page }) => {
    const title = unique("QA shell task");
    await page.goto("/tasks");
    const newTask = page
      .getByRole("banner")
      .getByRole("button", { name: "New task" })
      .filter({ visible: true });
    await (await hydrated(newTask)).click();
    const dialog = page.getByRole("dialog", { name: "New task" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("textbox", { name: "Title" }).fill("ab");
    await dialog.getByRole("button", { name: "Add task" }).click();
    await expect(dialog.getByText("Title must be at least 3 characters")).toBeVisible();

    await dialog.getByRole("textbox", { name: "Title" }).fill(title);
    await dialog.getByRole("radio", { name: "High" }).click();
    await dialog.getByRole("button", { name: "Add task" }).click();
    await expect(dialog).toBeHidden();
    await expect(toasts(page).filter({ hasText: "Task added" })).toBeVisible();

    await page.goto(`/tasks?view=today&q=${encodeURIComponent(title)}`);
    await expect(taskItems(page).filter({ hasText: title })).toHaveCount(1);
  });

  test("switching to the team lead changes greeting and scope", async ({ page, isMobile }) => {
    await page.goto("/");
    await expect(h1(page)).toHaveText("Good morning, Maya");
    await expect(page.getByTestId("team-strip")).toHaveCount(0);

    await switchPersona(page, "Sofia Brandt", isMobile);
    await expect(h1(page)).toHaveText("Good morning, Sofia");
    await expect(page.getByTestId("team-strip")).toBeVisible();

    // The lead sees the whole team's book by default.
    await page.goto("/partners");
    await expect(
      page.getByRole("navigation", { name: "Scope" }).getByRole("link", { name: /^All accounts/ }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("theme toggle persists across reloads", async ({ page, isMobile }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).not.toHaveClass(/\bdark\b/);

    const controls = await shellControls(page, isMobile);
    const dark = controls
      .getByRole("radiogroup", { name: "Colour theme" })
      .getByRole("radio", { name: "Dark" });
    await (await hydrated(dark)).click();
    await expect(html).toHaveClass(/\bdark\b/);

    await page.reload();
    await expect(html).toHaveClass(/\bdark\b/);
  });

  test("notification bell lists open items", async ({ page }) => {
    await page.goto("/");
    const bell = page.getByRole("button", { name: /^Notifications: \d+ items?$/ });
    await (await hydrated(bell)).click();
    const panel = page.getByRole("dialog").filter({ hasText: "Notifications" });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("region", { name: "Overdue" })).toBeVisible();
    expect(await panel.getByRole("listitem").count()).toBeGreaterThan(0);
    await panel.getByRole("link", { name: "View all tasks" }).click();
    await expect(page).toHaveURL(/\/tasks/);
  });
});
