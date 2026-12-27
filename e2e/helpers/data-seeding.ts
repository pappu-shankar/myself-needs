import { expect, type Page } from "@playwright/test";
import { openDialog } from "./forms";

/** Waits for a success toast/status, or for the dialog to close. */
async function waitForSuccess(page: Page) {
  const dialog = page.getByRole("dialog");
  if (await dialog.count()) {
    await expect(dialog).toBeHidden({ timeout: 10_000 });
  } else {
    await expect(
      page
        .getByRole("status")
        .or(page.getByText(/saved|added|created/i))
        .first(),
    ).toBeVisible();
  }
}


export async function createAccount(
  page: Page,
  opts: { name: string; type: string; openingBalance?: number; currency?: string },
) {
  await page.goto("/finance/accounts");
  await openDialog(page, /add account/i);
  await page.getByLabel(/name/i).first().fill(opts.name);
  await page
    .getByLabel(/type/i)
    .first()
    .selectOption({ label: opts.type })
    .catch(async () => {
      await page.getByLabel(/type/i).first().click();
      await page.getByRole("option", { name: opts.type }).click();
    });
  // Label is "Opening balance" for assets, "Amount currently owed" for liabilities.
  const balanceField = page.getByLabel(/opening balance|amount currently owed/i);
  if (opts.openingBalance !== undefined) await balanceField.fill(String(opts.openingBalance));
  if (opts.currency) await page.getByLabel(/currency/i).selectOption(opts.currency);
  await page
    .getByRole("button", { name: /save|add|create/i })
    .last()
    .click();
  await waitForSuccess(page);
}



