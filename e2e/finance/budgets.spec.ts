import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";
import { setField, openAndSubmit, expectText } from "../helpers/forms";

const RUN = Date.now().toString().slice(-6);

test.describe.serial("finance budgets", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test("creates a category so budgets can be set", async ({ page }) => {
    await page.goto("/finance/categories");
    await page.waitForLoadState("networkidle");
    await openAndSubmit(page, /add category/i, async () => {
      await setField(page, /name/i, `E2E Budget Cat ${RUN}`);
      await setField(page, /^type|kind/i, "Expense");
    });
    await page.goto("/finance/categories");
    await expectText(page, `E2E Budget Cat ${RUN}`);
  });

  test("creates a budget", async ({ page }) => {
    await page.goto("/finance/budgets");
    await page.waitForLoadState("networkidle");
    await openAndSubmit(page, /add budget/i, async () => {
      await setField(page, /category/i, `E2E Budget Cat ${RUN}`);
      await setField(page, /monthly limit/i, 15000);
    });
    await page.goto("/finance/budgets");
    await page.waitForLoadState("networkidle");
    await expectText(page, `E2E Budget Cat ${RUN}`);
  });

  test("budget page loads after data exists", async ({ page }) => {
    await page.goto("/finance/budgets");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { name: /budgets/i }).first()).toBeVisible();
  });
});
