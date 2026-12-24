import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";
import { setField, openAndSubmit, expectText } from "../helpers/forms";

const RUN = Date.now().toString().slice(-6);
const items = [
  { label: "Equity", name: `E2E Equity ${RUN}`, type: "Equity" },
  { label: "MF", name: `E2E MF ${RUN}`, type: "Mutual fund (domestic)" },
  { label: "FD", name: `E2E FD ${RUN}`, type: "Fixed deposit", rate: 7.1, maturity: "2030-03-31" },
  { label: "Gold", name: `E2E Gold ${RUN}`, type: "Gold" },
  { label: "PPF", name: `E2E PPF ${RUN}`, type: "Government scheme" },
];

test.describe.serial("finance investments", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  for (const i of items) {
    test(`creates investment "${i.label}"`, async ({ page }) => {
      await page.goto("/finance/investments/holdings");
      await page.waitForLoadState("networkidle");
      await openAndSubmit(page, /add holding|add investment|new holding/i, async () => {
        await setField(page, /name/i, i.name);
        await setField(page, /^type|investment type/i, i.type);
        await setField(page, /interest rate/i, i.rate);
        await setField(page, /maturity/i, i.maturity);
      });
      await expectText(page, i.name);
    });
  }

  test("holdings page loads with heading", async ({ page }) => {
    await page.goto("/finance/investments/holdings");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { name: /holdings/i }).first()).toBeVisible();
  });
});
