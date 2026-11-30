import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";
import { setField, openAndSubmit, expectText } from "../helpers/forms";

const RUN = Date.now().toString().slice(-6);
const cats = [
  { label: "Freelance", name: `E2E Freelance ${RUN}`, type: "Income" },
  { label: "Dividends", name: `E2E Dividends ${RUN}`, type: "Income" },
  { label: "Pets", name: `E2E Pets ${RUN}`, type: "Expense" },
  { label: "Hobbies", name: `E2E Hobbies ${RUN}`, type: "Expense" },
];

test.describe.serial("finance categories", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  for (const c of cats) {
    test(`creates ${c.type} category "${c.label}"`, async ({ page }) => {
      await page.goto("/finance/categories");
      await page.waitForLoadState("networkidle");
      await openAndSubmit(page, /add category|new category/i, async () => {
        await setField(page, /name/i, c.name);
        await setField(page, /^type|kind/i, c.type);
      });
      await page.goto("/finance/categories");
      await expectText(page, c.name);
    });
  }

  test("created categories appear in the transaction form", async ({ page }) => {
    await page.goto("/finance/transactions");
    await page.waitForLoadState("networkidle");
    await page
      .getByRole("button", { name: /add transaction|new transaction/i })
      .first()
      .click();
    const type = page.getByLabel(/^type/i).first();
    if (await type.count()) await type.selectOption({ label: "Expense" }).catch(() => {});
    const select = page.getByLabel(/category/i).first();
    await expect(select).toBeVisible();
    await expect(select.locator("option", { hasText: `E2E Pets ${RUN}` })).toHaveCount(1);
  });
});
