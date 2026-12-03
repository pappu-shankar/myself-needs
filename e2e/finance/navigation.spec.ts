import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";

const topTabs = [
  { name: "Overview", href: "/finance" },
  { name: "Wealth", href: "/finance/accounts" },
  { name: "Cash flow", href: "/finance/transactions" },
  { name: "Plan", href: "/finance/budgets" },
  { name: "Settings", href: "/finance/settings" },
];

const sidebarFinanceLinks = [
  { name: "Wealth", href: "/finance/investments" },
  { name: "Cash flow", href: "/finance/transactions" },
  { name: "Plan", href: "/finance/budgets" },
  { name: "Settings", href: "/finance/settings" },
];

test.describe("finance navigation", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/finance");
    await page.waitForLoadState("networkidle");
  });

  test("top section tabs are present", async ({ page }) => {
    const nav = page.locator('nav[aria-label="Finance sections"]');
    await expect(nav).toBeVisible();
    for (const tab of topTabs) {
      await expect(nav.locator(`a[href="${tab.href}"]`).first()).toBeAttached();
    }
  });

  test("sidebar shows finance sub-links", async ({ page }) => {
    const sidebar = page.getByRole("navigation", { name: "Main" });
    for (const link of sidebarFinanceLinks) {
      await expect(sidebar.locator(`a[href="${link.href}"]`)).toBeAttached();
    }
  });

  for (const tab of topTabs) {
    test(`navigates to ${tab.name} tab`, async ({ page }) => {
      const nav = page.locator('nav[aria-label="Finance sections"]');
      await nav.locator(`a[href="${tab.href}"]`).first().click();
      await expect(page).toHaveURL(new RegExp(tab.href.replace("/", "\\/")));
      await page.waitForLoadState("networkidle");
      await expect(page.getByRole("main")).toBeVisible();
    });
  }
});
