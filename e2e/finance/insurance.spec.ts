import { test } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";
import { setField, openAndSubmit, expectText } from "../helpers/forms";

const RUN = Date.now().toString().slice(-6);
const policies = ["Life", "Health", "Term", "Vehicle", "Other"].map((t, i) => ({
  type: t,
  provider: `E2E Insurer ${t}`,
  name: `E2E ${t} Policy ${RUN}`,
  premium: 5000 + i * 1000,
  cover: 500000 * (i + 1),
}));

test.describe.serial("finance insurance", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  for (const p of policies) {
    test(`creates ${p.type} policy`, async ({ page }) => {
      await page.goto("/finance/insurance");
      await page.waitForLoadState("networkidle");
      await openAndSubmit(page, /add insurance policy|add policy/i, async () => {
        await setField(page, /^type$/i, p.type);
        await setField(page, /^provider/i, p.provider);
        await setField(page, /policy name/i, p.name);
        await setField(page, /premium amount/i, p.premium);
        await setField(page, /sum assured/i, p.cover);
        await setField(page, /^start date/i, "2026-01-01");
        await setField(page, /^renewal date/i, "2027-01-15");
      });
      await page.goto("/finance/insurance");
      await page.waitForLoadState("networkidle");
      await expectText(page, p.name);
    });
  }
});
