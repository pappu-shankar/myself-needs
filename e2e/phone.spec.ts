import { devices, expect, test, type Locator, type Page } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth";
import { createAccount } from "./helpers/data-seeding";

const { viewport, userAgent, hasTouch, isMobile } = devices["Pixel 7"];
test.use({ viewport, userAgent, hasTouch, isMobile });

test("a phone has three tabs, quick add and More", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/dashboard");

  const tabs = page.getByRole("navigation", { name: "Primary" });
  await expect(tabs.getByRole("link")).toHaveCount(3);
  await expect(tabs.getByRole("button", { name: "Quick add" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();

  await tabs.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("link", { name: "Fashion" }).click();
  await expect(page).toHaveURL(/\/fashion/);
  await expect(sheet).toBeHidden();
});

test("a category can be added, archived and found again on a phone", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/finance/categories");
  const name = `Phone ${Date.now().toString().slice(-6)}`;

  const dialog = page.getByRole("dialog");
  // Retried: a click before hydration does nothing.
  await expect(async () => {
    await page.getByRole("button", { name: "Add category" }).first().click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  await dialog.getByRole("textbox", { name: /^Name/ }).fill(name);
  await dialog.getByRole("button", { name: "Add category" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: `Actions for ${name}` }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  // Archiving is undoable, so it happens at once and offers Undo.
  const notice = page.getByRole("status").filter({ hasText: `Archived ${name}` });
  await expect(notice).toBeVisible();
  // On a phone the message sits at the top, clear of the page's buttons and the tab bar.
  const box = (await notice.boundingBox())!;
  expect(box.y).toBeLessThan(page.viewportSize()!.height / 3);
  await expect(page.getByRole("main").getByText(name, { exact: true })).toBeHidden();

  await page.getByRole("link", { name: "Archived", exact: true }).click();
  await expect(page.getByRole("main").getByText(name, { exact: true })).toBeVisible();
});

/** Once its entrance animation has settled, the whole panel is on screen. */
async function expectOnScreen(page: Page, panel: Locator) {
  const viewport = page.viewportSize()!;
  await expect
    .poll(
      async () => {
        const box = (await panel.boundingBox())!;
        return (
          box.x >= -1 &&
          box.y >= -1 &&
          box.x + box.width <= viewport.width + 1 &&
          box.y + box.height <= viewport.height + 1
        );
      },
      { message: "panel is inside the screen", timeout: 3000 },
    )
    .toBe(true);
}

test("search opens on screen, lists pages, and goes to the one you pick", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/dashboard");

  const popup = page.locator('[data-slot="autocomplete-popup"]');
  await expect(async () => {
    await page.getByRole("button", { name: "Search" }).first().click();
    await expect(popup).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expectOnScreen(page, popup);

  await page.keyboard.type("fashion");
  await page.getByRole("option", { name: "Fashion" }).click();
  await expect(page).toHaveURL(/\/fashion/);
  await expect(popup).toBeHidden();
});

test("money is logged through Quick add, not a button on the page", async ({ page }) => {
  await loginAsAdmin(page);
  const account = `Phone money ${Date.now().toString().slice(-6)}`;
  await createAccount(page, { name: account, type: "Checking", openingBalance: 100 });

  // Categories have no Quick add tab, so the page's own button is still there.
  const category = `Phone income ${Date.now().toString().slice(-6)}`;
  const dialog = page.getByRole("dialog");
  await page.goto("/finance/categories");
  await expect(async () => {
    await page.getByRole("button", { name: "Add category" }).first().click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  await dialog.getByRole("textbox", { name: /^Name/ }).fill(category);
  await dialog.getByLabel(/^Type/).selectOption({ label: "Income" });
  await dialog.getByRole("button", { name: "Add category" }).click();
  await expect(dialog).toBeHidden();

  await page.goto("/finance/transactions");
  await expect(page.getByRole("heading", { level: 1, name: "Transactions" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add transaction" })).toBeHidden();

  const tabs = page.getByRole("navigation", { name: "Primary" });
  const panel = page.getByRole("dialog", { name: "Quick add" });
  // Income, which only the page's form could record before.
  const note = `phone income ${Date.now()}`;
  await expect(async () => {
    await tabs.getByRole("button", { name: "Quick add" }).click();
    await expect(panel).toBeVisible({ timeout: 1000 });
  }).toPass();
  await panel.getByRole("tab", { name: "Money" }).click();
  await panel.getByLabel("Type").selectOption("income");
  await panel.getByLabel(/^Amount/).fill("75");
  const option = panel.getByLabel("Account").locator("option", { hasText: account });
  await panel.getByLabel("Account").selectOption((await option.getAttribute("value")) ?? "");
  await panel.getByLabel("Note").fill(note);
  await panel.getByRole("button", { name: "Log income" }).click();
  await expect(panel).toBeHidden();
  await expect(page.getByRole("main").getByText(note).first()).toBeVisible();

  // The button is still there where there is room for it.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole("button", { name: "Add transaction" })).toBeVisible();
});

// These records have no Quick add tab, so the page keeps its button on a phone.
for (const { path, button } of [
  { path: "/finance/accounts", button: "Add account" },
  { path: "/finance/recurring", button: "Add recurring rule" },
  { path: "/finance/insurance", button: "Add insurance policy" },
  { path: "/health/gym/library", button: "New exercise" },
]) {
  test(`${button} fits a phone, scrolls to its save button and closes with Escape`, async ({
    page,
  }) => {
    await loginAsAdmin(page);
    // Some pages only offer "Add" once there is an account to add it to.
    await createAccount(page, { name: `Phone ${Date.now()}`, type: "Checking", openingBalance: 1 });
    await page.goto(path);
    const dialog = page.getByRole("dialog");
    await expect(async () => {
      await page.getByRole("button", { name: button }).first().click();
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expectOnScreen(page, dialog);

    // The last control can always be reached, however long the form is.
    const submit = dialog.getByRole("button", { name: /^(add|save|create)/i }).last();
    await submit.scrollIntoViewIfNeeded();
    await expect(submit).toBeInViewport();
    const size = (await submit.boundingBox())!;
    expect(size.height).toBeGreaterThanOrEqual(40);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
}

test("the menu and the account panel stay inside the screen", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/dashboard");
  for (const name of [/Switch space/, /Account menu/]) {
    await expect(async () => {
      await page.getByRole("button", { name }).first().click();
      await expect(page.getByRole("menu")).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expectOnScreen(page, page.getByRole("menu"));
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toBeHidden();
  }
});
