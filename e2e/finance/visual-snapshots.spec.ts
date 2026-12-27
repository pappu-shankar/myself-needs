import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";
import { expectPage } from "../helpers/forms";

const pages = [
  ["finance-overview", "/finance", "Finance overview"],
  ["accounts", "/finance/accounts", "Accounts"],
  ["investments", "/finance/investments", "Investments"],
  ["wealth-platforms", "/finance/wealth/platforms", "Platforms"],
] as const;

test.describe("finance visual snapshots", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  for (const [name, url, title] of pages) {
    test(`snapshot: ${name}`, async ({ page }) => {
      await page.goto(url);
      await expectPage(page, title);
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
