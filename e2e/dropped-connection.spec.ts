import { expect, test } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth";

test("a save that cannot reach the app keeps the page and what was typed", async ({
  page,
  context,
}) => {
  await loginAsAdmin(page);
  await page.goto("/plans");
  await page.getByRole("button", { name: "Add goal" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Offline goal");
  await dialog.getByLabel("Note").fill("typed while offline");

  await context.setOffline(true);
  await dialog.getByRole("button", { name: "Add goal" }).click();

  await expect(dialog.getByText(/Couldn't reach the app/)).toBeVisible();
  await expect(dialog.getByLabel("Name")).toHaveValue("Offline goal");
  await expect(dialog.getByLabel("Note")).toHaveValue("typed while offline");

  await context.setOffline(false);
  await dialog.getByRole("button", { name: "Add goal" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Offline goal", { exact: true })).toBeVisible();
});

test("a save after the sign-in has gone keeps the page and offers a sign-in", async ({
  page,
  context,
}) => {
  await loginAsAdmin(page);
  await page.goto("/plans");
  await page.getByRole("button", { name: "Add goal" }).first().click();
  const dialog = page.getByRole("dialog");
  const name = dialog.getByLabel("Name");
  await name.fill("Signed out goal");
  await context.clearCookies();
  await name.press("Enter");

  await expect(dialog.getByText(/You were signed out/)).toBeVisible();
  await expect(page).toHaveURL(/\/plans$/);
  await expect(name).toHaveValue("Signed out goal");
  const signIn = dialog.getByRole("link", { name: /sign in again/i });
  await expect(signIn).toHaveAttribute("href", "/login?next=%2Fplans");
  await expect(signIn).toHaveAttribute("target", "_blank");

  // The notice's link sits outside the dialog; using it must not close the form.
  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    // A modal hides the rest of the page from assistive tech, so find it by place, not role.
    page.locator('[data-slot="notices"] a[href^="/login"]').click(),
  ]);
  await expect(dialog).toBeVisible();
  await expect(name).toHaveValue("Signed out goal");

  // Signing in on that tab (same browser, same cookies) lets the same form save.
  await loginAsAdmin(tab);
  await tab.close();
  await dialog.getByRole("button", { name: "Add goal" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Signed out goal", { exact: true })).toBeVisible();
});
