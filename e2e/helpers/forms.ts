import { expect, type Page } from "@playwright/test";

/** Fill a field by label (text/number/date inputs or selects); skips an undefined value. */
export async function setField(page: Page, label: string | RegExp, value?: string | number) {
  if (value === undefined) return;
  const scope = page.getByRole("dialog").or(page.locator("form")).last();
  const el = scope.getByLabel(label).first();
  // Fails on a label that matches nothing, instead of submitting a half-filled form.
  await el.waitFor({ state: "attached", timeout: 5000 });
  const tag = await el.evaluate((e) => e.tagName.toLowerCase());
  if (tag === "select")
    await el.selectOption({ label: String(value) }).catch(() => el.selectOption(String(value)));
  else await el.fill(String(value));
}

/** The page is on screen under this title, not still a loading skeleton. */
export async function expectPage(page: Page, title?: string) {
  await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
}

/** Clicks a button until its dialog shows: a click before hydration does nothing. */
export async function openDialog(page: Page, button: RegExp) {
  const dialog = page.getByRole("dialog");
  await expect(async () => {
    if (!(await dialog.isVisible()))
      await page.getByRole("button", { name: button }).first().click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  return dialog;
}

export async function openAndSubmit(page: Page, addButton: RegExp, fill: () => Promise<void>) {
  const dialog = await openDialog(page, addButton);
  await fill();
  await dialog
    .getByRole("button", { name: /^(save|add|create)/i })
    .last()
    .click();
  await dialog.waitFor({ state: "hidden", timeout: 15000 });
}

export async function expectText(page: Page, text: string | RegExp) {
  await expect(page.getByRole("main").getByText(text).first()).toBeVisible({ timeout: 10_000 });
}
