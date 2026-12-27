import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";
import { expectPage } from "../helpers/forms";

test.describe("finance overview and wealth", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test("home shows net worth summary", async ({ page }) => {
    await page.goto("/finance");
    await expectPage(page, "Finance overview");
    await expect(page.getByText(/net worth/i).first()).toBeVisible();
  });

  test("a wealth category page renders", async ({ page }) => {
    await page.goto("/finance/wealth/bank-accounts");
    await expect(page).toHaveURL(/\/finance\/wealth\/bank-accounts/);
    await expectPage(page);
  });

  test("platforms page shows platform-wise distribution", async ({ page }) => {
    await page.goto("/finance/wealth/platforms");
    await expect(page).toHaveURL(/wealth\/platforms/);
    await expectPage(page, "Platforms");
    await expect(page.getByText(/platform/i).first()).toBeVisible();
  });
});
