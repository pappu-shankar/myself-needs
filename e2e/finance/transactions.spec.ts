import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";
import { setField, openAndSubmit, expectText } from "../helpers/forms";

const RUN = Date.now().toString().slice(-6);
const txns = [
  { type: "Income", amount: 85000, label: "Salary", desc: `Salary ${RUN}` },
  { type: "Income", amount: 1200, label: "Interest", desc: `Interest ${RUN}` },
  { type: "Expense", amount: 450, label: "Groceries", desc: `Groceries ${RUN}` },
  { type: "Expense", amount: 12999, label: "Laptop bag", desc: `Laptop bag ${RUN}` },
  { type: "Transfer", amount: 10000, label: "Move to savings", desc: `Move to savings ${RUN}` },
];

test.describe.serial("finance transactions", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  for (const t of txns) {
    test(`creates ${t.type} "${t.label}"`, async ({ page }) => {
      await page.goto("/finance/transactions");
      await page.waitForLoadState("networkidle");
      await openAndSubmit(page, /add transaction|new transaction/i, async () => {
        const dialog = page.getByRole("dialog");
        await setField(page, /^type/i, t.type);
        await setField(page, /amount/i, t.amount);
        await setField(page, /note$/i, t.desc);
        const acct = dialog.getByLabel(/^account|from account/i).first();
        if (await acct.count()) await acct.selectOption({ index: 1 }).catch(() => {});
        if (t.type === "Transfer") {
          const to = dialog.getByLabel(/to account/i).first();
          if (await to.count()) await to.selectOption({ index: 2 }).catch(() => {});
        }
      });
      await page.goto("/finance/transactions");
      await page.waitForLoadState("networkidle");
      await expectText(page, t.desc);
    });
  }

  test("list shows all created entries", async ({ page }) => {
    await page.goto("/finance/transactions");
    await page.waitForLoadState("networkidle");
    for (const t of txns) await expectText(page, t.desc);
  });

  test("page loads and shows heading", async ({ page }) => {
    await page.goto("/finance/transactions");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { name: /transactions/i }).first()).toBeVisible();
  });
});
