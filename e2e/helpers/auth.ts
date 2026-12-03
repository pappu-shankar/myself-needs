import { expect, type Page } from "@playwright/test";

export async function login(page: Page, username: string, password: string) {
  await page.goto("/login");

  // The login page shows a profile picker when accounts already exist
  // (clickable tiles with a hidden input) instead of a free-text Username field.
  const usernameField = page.getByLabel("Username");
  if (await usernameField.isVisible({ timeout: 1000 }).catch(() => false)) {
    await usernameField.fill(username);
  } else {
    // Click the profile tile whose visible name or underlying username matches.
    const tile = page.getByRole("button", { name: username, exact: false });
    await tile.click();
  }

  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|finance)/);
  await expect(page).toHaveURL(/\/(dashboard|finance)/);
}

export const ADMIN_USERNAME = "e2e-admin";

/** A per-run value that `playwright.config.ts` generates. */
export function secret(name: "E2E_PASSWORD" | "E2E_SETUP_TOKEN"): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set; run the tests through playwright.config.ts.`);
  return value;
}

export const loginAsAdmin = (page: Page) => login(page, ADMIN_USERNAME, secret("E2E_PASSWORD"));
