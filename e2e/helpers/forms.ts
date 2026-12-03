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

export async function openAndSubmit(page: Page, addButton: RegExp, fill: () => Promise<void>) {
  await page.getByRole("button", { name: addButton }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible", timeout: 5000 });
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

export const uniq = (p: string) => `${p} ${Date.now().toString().slice(-6)}`;
