import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";

const pages = [
  ["finance-overview", "/finance"],
  ["accounts", "/finance/accounts"],
  ["investments", "/finance/investments"],
  ["wealth-platforms", "/finance/wealth/platforms"],
] as const;

test.describe("finance visual snapshots", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  for (const [name, url] of pages) {
    test(`snapshot: ${name}`, async ({ page }) => {
      await page.goto(url);
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveScreenshot(`${name}.png`, {
        fullPage: true,
        maxDiffPixelRatio: 0.05,
        animations: "disabled",
        // Month names move with the calendar.
        mask: [page.locator('[data-slot="sparkline-labels"]')],
      });
    });
  }
});
