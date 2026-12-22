import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";

test.describe("finance overview and wealth", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test("home shows net worth summary", async ({ page }) => {
    await page.goto("/finance");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/net worth/i).first()).toBeVisible();
  });

  test("a wealth category page renders", async ({ page }) => {
    await page.goto("/finance");
    await page.waitForLoadState("networkidle");
    await page.goto("/finance/wealth/bank-accounts");
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/\/finance\/wealth\/bank-accounts/);
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  test("platforms page shows platform-wise distribution", async ({ page }) => {
    await page.goto("/finance/wealth/platforms");
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/wealth\/platforms/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByText(/platform/i).first()).toBeVisible();
  });
});
