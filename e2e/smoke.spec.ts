import { expect, test } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth";

test("admin can sign in and reach dashboard and finance", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);

  await loginAsAdmin(page);

  await page.goto("/dashboard");
  await expect(page.getByRole("main")).toBeVisible();

  await page.goto("/finance");
  await expect(page).toHaveURL(/\/finance/);
  await expect(page.getByRole("heading").first()).toBeVisible();
});
