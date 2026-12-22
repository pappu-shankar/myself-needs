import { expect, test, type Page } from "@playwright/test";
import { createAccount } from "./helpers/data-seeding";
import { loginAsAdmin } from "./helpers/auth";

const RUN = Date.now().toString().slice(-6);

async function addCategory(page: Page, name: string) {
  await page.goto("/finance/categories");
  const dialog = page.getByRole("dialog");
  await expect(async () => {
    await page.getByRole("button", { name: "Add category" }).first().click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  await dialog.getByRole("textbox", { name: /^Name/ }).fill(name);
  await dialog.getByRole("button", { name: "Add category" }).click();
  await expect(dialog).toBeHidden();
}

async function openQuickAdd(page: Page) {
  const panel = page.getByRole("dialog");
  await expect(async () => {
    await page.getByRole("button", { name: "Quick add" }).first().click();
    await expect(panel).toBeVisible({ timeout: 1000 });
  }).toPass();
  return panel;
}

test.describe.serial("phase 6 features", () => {
  const account = `P6 Account ${RUN}`;
  const category = `P6 Category ${RUN}`;

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test("set up an account and a category", async ({ page }) => {
    await createAccount(page, { name: account, type: "Checking", openingBalance: 5000 });
    await addCategory(page, category);
  });

  test("quick capture logs an expense from any screen", async ({ page }) => {
    await page.goto("/dashboard");
    const panel = await openQuickAdd(page);
    await expect(panel.getByRole("tab", { name: "Money" })).toBeVisible();

    await panel.getByLabel(/^Amount/).fill("450");
    await panel
      .getByLabel("Account")
      .selectOption({ label: new RegExp(account) as never })
      .catch(async () => {
        const option = panel.getByLabel("Account").locator("option", { hasText: account });
        await panel.getByLabel("Account").selectOption((await option.getAttribute("value")) ?? "");
      });
    const categoryOption = panel.getByLabel("Category").locator("option", { hasText: category });
    await panel
      .getByLabel("Category")
      .selectOption((await categoryOption.getAttribute("value")) ?? "");
    await panel.getByLabel("Note").fill(`quick ${RUN}`);
    await panel.getByRole("button", { name: "Log expense" }).click();

    await expect(page.getByRole("status").filter({ hasText: /Logged/ })).toBeVisible();
    await expect(panel).toBeHidden();

    await page.goto("/finance/transactions");
    await expect(page.getByRole("main").getByText(`quick ${RUN}`).first()).toBeVisible();
  });

  test("the search palette offers quick add commands", async ({ page }) => {
    await page.goto("/dashboard");
    const popup = page.locator('[data-slot="autocomplete-popup"]');
    await expect(async () => {
      await page.keyboard.press("ControlOrMeta+k");
      await expect(popup).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.keyboard.type("expense");
    await page.getByRole("option", { name: /Add expense/ }).click();
    await expect(
      page.getByRole("dialog").getByRole("button", { name: "Log expense" }),
    ).toBeVisible();
  });

  test("search finds a record and opens its list", async ({ page }) => {
    await page.goto("/dashboard");
    const popup = page.locator('[data-slot="autocomplete-popup"]');
    await expect(async () => {
      await page.keyboard.press("ControlOrMeta+k");
      await expect(popup).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.keyboard.type(category);
    await page
      .getByRole("option", { name: new RegExp(category) })
      .first()
      .click();
    await expect(page).toHaveURL(/\/finance\/categories/);
    await expect(page.getByRole("main").getByText(category).first()).toBeVisible();
  });

  test("archiving offers Undo, and Undo brings the record back", async ({ page }) => {
    await page.goto("/finance/categories");
    // The list itself: the figures beside it can name the same category.
    const row = page.getByRole("main").getByRole("table").getByText(category, { exact: true });
    await expect(row).toBeVisible();

    await page.getByRole("button", { name: `Actions for ${category}` }).click();
    await page.getByRole("menuitem", { name: "Archive" }).click();
    const notice = page.getByRole("status").filter({ hasText: `Archived ${category}` });
    await expect(notice).toBeVisible();
    await expect(row).toBeHidden();

    await notice.getByRole("button", { name: "Undo" }).click();
    await expect(row).toBeVisible();
  });

  test("logging a dose updates the count at once", async ({ page }) => {
    const name = `P6 Med ${RUN}`;
    await page.goto("/health");
    await page.getByLabel("Name").first().fill(name);
    await page.getByRole("button", { name: "Add medication" }).click();
    const item = page.getByRole("listitem").filter({ hasText: name });
    await expect(item).toBeVisible();

    await item.getByRole("button", { name: /Log dose/ }).click();
    await expect(item.getByText(/1 dose logged today/)).toBeVisible();
  });

  test("the calendar shows a month and moves between months", async ({ page }) => {
    await page.goto("/calendar");
    // The page title is the month being shown.
    await expect(page.getByRole("heading", { level: 1, name: /\d{4}/ })).toBeVisible();
    const today = new Date();
    const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

    await page.getByRole("link", { name: /next/i }).first().click();
    await expect(page).toHaveURL(/month=\d{4}-\d{2}/);
    expect(page.url()).not.toContain(`month=${month}`);

    await page.getByRole("link", { name: /today/i }).first().click();
    await expect(page).not.toHaveURL(/month=\d{4}-\d{2}.*month=/);
  });

  test("a statement imports once and is recognised on the second upload", async ({ page }) => {
    const importAccount = `P6 Import ${RUN}`;
    await createAccount(page, { name: importAccount, type: "Checking", openingBalance: 0 });
    const csv = [
      "Date,Description,Debit,Credit",
      `15/03/2026,P6 Coffee ${RUN},120.00,`,
      `16/03/2026,P6 Salary ${RUN},,5000.00`,
      `17/03/2026,P6 Books ${RUN},300.00,`,
    ].join("\n");

    const upload = async () => {
      await page.goto("/finance/import");
      const select = page.locator("#import-account");
      const option = select.locator("option", { hasText: importAccount });
      await select.selectOption((await option.getAttribute("value")) ?? "");
      await page
        .getByLabel("Statement CSV")
        .setInputFiles({ name: "march.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    };

    await upload();
    await page.getByRole("button", { name: /^Import 3 transactions/ }).click();
    await expect(page.getByText("Import complete")).toBeVisible({ timeout: 20_000 });

    await upload();
    // Every row is already on the ledger, so there is nothing left to import.
    await expect(page.getByText(/duplicate/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /^Import 0 transactions/ })).toBeDisabled();
  });
});
