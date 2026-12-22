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

test("a save after the sign-in has gone still goes to sign in", async ({ page, context }) => {
  await loginAsAdmin(page);
  await page.goto("/plans");
  await page.getByRole("button", { name: "Add goal" }).first().click();
  const name = page.getByRole("dialog").getByLabel("Name");
  await name.fill("Signed out goal");
  await context.clearCookies();
  await name.press("Enter");
  await expect(page).toHaveURL(/\/login/);
});
