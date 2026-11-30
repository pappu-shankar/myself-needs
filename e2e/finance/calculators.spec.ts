import { test, expect, type Page } from "@playwright/test";
import { loginAsAdmin } from "../helpers/auth";

async function fillAll(page: Page, values: [RegExp, string][]) {
  for (const [label, v] of values) {
    const el = page.getByLabel(label).first();
    if (await el.count()) await el.fill(v);
  }
  const calc = page.getByRole("button", { name: /calculate|compute|run/i }).first();
  if (await calc.count()) await calc.click();
}

const calcs: { slug: string; values: [RegExp, string][] }[] = [
  {
    slug: "sip",
    values: [
      [/monthly|investment|amount/i, "10000"],
      [/return|rate/i, "12"],
      [/year|tenure|period/i, "10"],
    ],
  },
  {
    slug: "emi",
    values: [
      [/loan|principal|amount/i, "1000000"],
      [/rate|interest/i, "8.5"],
      [/year|tenure|month/i, "10"],
    ],
  },
  {
    slug: "cagr",
    values: [
      [/initial|start|begin/i, "100000"],
      [/final|end/i, "250000"],
      [/year|period/i, "5"],
    ],
  },
  {
    slug: "inflation",
    values: [
      [/amount|cost|today/i, "100000"],
      [/inflation|rate/i, "6"],
      [/year|period/i, "10"],
    ],
  },
  { slug: "irr", values: [[/cash ?flow|investment|amount/i, "-100000"]] },
  {
    slug: "lumpsum",
    values: [
      [/amount|investment/i, "500000"],
      [/return|rate/i, "10"],
      [/year|period/i, "8"],
    ],
  },
  { slug: "xirr", values: [[/amount/i, "-100000"]] },
];

test.describe("finance calculators", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test("index lists calculators", async ({ page }) => {
    await page.goto("/finance/calculators");
    await page.waitForLoadState("networkidle");
    for (const c of calcs) {
      await expect(page.locator(`a[href$="/calculators/${c.slug}"]`).first()).toBeVisible();
    }
  });

  for (const c of calcs) {
    test(`${c.slug} calculator renders a result`, async ({ page }) => {
      await page.goto(`/finance/calculators/${c.slug}`);
      await page.waitForLoadState("networkidle");
      await expect(page.getByRole("heading").first()).toBeVisible();
      await fillAll(page, c.values);
      await expect(page.getByText(/[\d,]{3,}|%/).first()).toBeVisible();
    });
  }
});
