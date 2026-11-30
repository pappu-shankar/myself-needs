import { expect, type Page } from "@playwright/test";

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

async function fillIf(page: Page, label: string | RegExp, value?: string | number) {
  if (value === undefined) return;
  await page.getByLabel(label).fill(String(value));
}

export async function createAccount(
  page: Page,
  opts: { name: string; type: string; openingBalance?: number; currency?: string },
) {
  await page.goto("/finance/accounts");
  await page.getByRole("button", { name: /add account/i }).click();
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

export async function createTransaction(
  page: Page,
  opts: { account: string; type: string; amount: number; category?: string; description?: string },
) {
  await page.goto("/finance/transactions");
  await page.getByRole("button", { name: /add transaction/i }).click();
  await page
    .getByLabel(/account/i)
    .first()
    .selectOption({ label: opts.account });
  await page.getByLabel(/type/i).first().selectOption({ label: opts.type });
  await fillIf(page, /amount/i, opts.amount);
  if (opts.category) await page.getByLabel(/category/i).selectOption({ label: opts.category });
  await fillIf(page, /description|note/i, opts.description);
  await page
    .getByRole("button", { name: /save|add|create/i })
    .last()
    .click();
  await waitForSuccess(page);
}

export async function createInvestment(
  page: Page,
  opts: { name: string; type: string; platform?: string; units?: number; buyPrice?: number },
) {
  await page.goto("/finance/investments");
  await page.getByRole("button", { name: /add investment|add holding/i }).click();
  await page.getByLabel(/name/i).first().fill(opts.name);
  await page.getByLabel(/type/i).first().selectOption({ label: opts.type });
  if (opts.platform) await page.getByLabel(/platform/i).fill(opts.platform);
  await fillIf(page, /units|quantity/i, opts.units);
  await fillIf(page, /buy price|price/i, opts.buyPrice);
  await page
    .getByRole("button", { name: /save|add|create/i })
    .last()
    .click();
  await waitForSuccess(page);
}

export async function createBudget(
  page: Page,
  opts: { category: string; amount: number; period?: string },
) {
  await page.goto("/finance/budgets");
  await page.getByRole("button", { name: /add budget|set budget/i }).click();
  await page.getByLabel(/category/i).selectOption({ label: opts.category });
  await fillIf(page, /amount|limit/i, opts.amount);
  if (opts.period) await page.getByLabel(/period/i).selectOption({ label: opts.period });
  await page
    .getByRole("button", { name: /save|add|create/i })
    .last()
    .click();
  await waitForSuccess(page);
}

export async function createCategory(page: Page, opts: { name: string; type: string }) {
  await page.goto("/finance/categories");
  await page.getByRole("button", { name: /add category/i }).click();
  await page.getByLabel(/name/i).first().fill(opts.name);
  await page.getByLabel(/type/i).first().selectOption({ label: opts.type });
  await page
    .getByRole("button", { name: /save|add|create/i })
    .last()
    .click();
  await waitForSuccess(page);
}
