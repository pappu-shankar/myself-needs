import { expect, test as setup } from "@playwright/test";
import { ADMIN_USERNAME, secret } from "./helpers/auth";

setup("create the admin on an empty install", async ({ page }) => {
  const password = secret("E2E_PASSWORD");

  await page.goto("/setup");
  await page.getByRole("textbox", { name: "Setup token" }).fill(secret("E2E_SETUP_TOKEN"));
  await page.getByRole("textbox", { name: "Username" }).fill(ADMIN_USERNAME);
  await page.getByRole("textbox", { name: "Password", exact: true }).fill(password);
  await page.getByRole("textbox", { name: "Confirm password" }).fill(password);
  await page.getByRole("button", { name: "Create admin account" }).click();

  await page.getByRole("checkbox", { name: /saved this recovery key/i }).check();
  await page.getByRole("button", { name: "Continue to dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
});
