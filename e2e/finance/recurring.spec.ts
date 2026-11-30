import { test } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";
import { setField, openAndSubmit, expectText } from "../helpers/forms";

const RUN = Date.now().toString().slice(-6);
const items = [
  ["Weekly", 500],
  ["Monthly", 15000],
  ["Quarterly", 6000],
  ["Half-yearly", 24000],
  ["Yearly", 48000],
] as const;

test.describe.serial("finance recurring", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  for (const [freq, amount] of items) {
    test(`creates ${freq} recurring transaction`, async ({ page }) => {
      const desc = `E2E ${freq} ${RUN}`;
      await page.goto("/finance/recurring");
      await page.waitForLoadState("networkidle");
      await openAndSubmit(page, /add recurring rule|add recurring|new recurring/i, async () => {
        const dialog = page.getByRole("dialog");
        await setField(page, /amount/i, amount);
        await setField(page, /^frequency/i, freq);
        const acct = dialog.getByLabel(/^account/i).first();
        if (await acct.count()) await acct.selectOption({ index: 1 }).catch(() => {});
        await setField(page, /start date/i, "2026-11-01");
        await setField(page, /note/i, desc);
      });
      await page.goto("/finance/recurring");
      await expectText(page, desc);
    });
  }
});
