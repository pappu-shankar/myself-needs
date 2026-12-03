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

  test("wealth category links work if present", async ({ page }) => {
    await page.goto("/finance");
    await page.waitForLoadState("networkidle");
    const links = page.locator('a[href^="/finance/wealth/"]:not([href$="platforms"])');
    const n = await links.count();
    if (n === 0) {
      test.skip(true, "no wealth category links on overview");
      return;
    }
    const href = await links.first().getAttribute("href");
    await page.goto(href!);
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/\/finance\/wealth\//);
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
