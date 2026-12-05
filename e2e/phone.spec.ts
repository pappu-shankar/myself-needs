import { devices, expect, test } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth";

const { viewport, userAgent, hasTouch, isMobile } = devices["Pixel 7"];
test.use({ viewport, userAgent, hasTouch, isMobile });

test("a phone has four tabs and reaches the rest through More", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/dashboard");

  const tabs = page.getByRole("navigation", { name: "Primary" });
  await expect(tabs.getByRole("link")).toHaveCount(4);
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();

  await tabs.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("link", { name: "Fashion" }).click();
  await expect(page).toHaveURL(/\/fashion/);
  await expect(sheet).toBeHidden();
});

test("a category can be added, archived and found again on a phone", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/finance/categories");
  const name = `Phone ${Date.now().toString().slice(-6)}`;

  const dialog = page.getByRole("dialog");
  // Retried: a click before hydration does nothing.
  await expect(async () => {
    await page.getByRole("button", { name: "Add category" }).first().click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  await dialog.getByRole("textbox", { name: /^Name/ }).fill(name);
  await dialog.getByRole("button", { name: "Add category" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: `Actions for ${name}` }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Archive" }).click();
  await expect(page.getByRole("main").getByText(name, { exact: true })).toBeHidden();

  await page.getByRole("link", { name: "Archived", exact: true }).click();
  await expect(page.getByRole("main").getByText(name, { exact: true })).toBeVisible();
});
