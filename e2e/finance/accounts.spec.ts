import { expect, test, type Page } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";
import { setField, openAndSubmit, expectText } from "../helpers/forms";

const RUN = Date.now().toString().slice(-6);
const accounts = [
  { name: `E2E Checking ${RUN}`, type: "Checking", opening: 50000 },
  { name: `E2E Savings ${RUN}`, type: "Savings", opening: 120000 },
  { name: `E2E Cash ${RUN}`, type: "Cash", opening: 5000 },
  { name: `E2E Card ${RUN}`, type: "Credit card", opening: 0 },
  { name: `E2E Revolving ${RUN}`, type: "Revolving credit", opening: 0, creditLimit: 200000 },
  { name: `E2E Loan ${RUN}`, type: "Loan", opening: 0, original: 500000, emi: 12000, tenure: 48 },
  { name: `E2E Investment ${RUN}`, type: "Investment", opening: 0 },
  { name: `E2E Receivable ${RUN}`, type: "Receivable (money owed to you)", opening: 15000 },
];

async function create(page: Page, a: (typeof accounts)[number]) {
  await page.goto("/finance/accounts");
  await page.waitForLoadState("networkidle");
  await openAndSubmit(page, /add account|new account/i, async () => {
    await setField(page, /name/i, a.name);
    await setField(page, /^type|account type/i, a.type);
    await setField(page, /opening balance|amount currently owed/i, a.opening);
    await setField(page, /credit limit/i, a.creditLimit);
    await setField(page, /original loan amount/i, a.original);
    await setField(page, /emi/i, a.emi);
    await setField(page, /tenure/i, a.tenure);
  });
}

test.describe.serial("finance accounts", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  for (const a of accounts) {
    test(`creates a ${a.type} account`, async ({ page }) => {
      await create(page, a);
      await page.goto("/finance/accounts");
      await page.waitForLoadState("networkidle");
      await expectText(page, a.name);
    });
  }

  test("all created accounts are visible", async ({ page }) => {
    await page.goto("/finance/accounts");
    await expect(page.getByRole("heading", { name: "Accounts", level: 1 })).toBeVisible();
    for (const a of accounts) await expectText(page, a.name);
  });
});
