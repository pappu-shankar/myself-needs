import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth";

const WIDTHS = [320, 360, 390, 430, 640, 768, 1024, 1280, 1440, 1920];

const PAGES = [
  "/dashboard",
  "/finance",
  "/finance/accounts",
  "/finance/categories",
  "/finance/transactions",
  "/finance/budgets",
  "/finance/investments",
  "/finance/settings",
  "/health",
  "/health/gym",
  "/mental",
  "/plans",
  "/house",
  "/fashion",
  "/settings",
];

/** The page is up: its content has rendered, not just the loading skeleton. */
async function ready(page: Page) {
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.locator("#main [aria-busy=true]")).toHaveCount(0);
  await expect(page.locator("#main h1, #main h2").first()).toBeVisible();
}

test.describe("layout", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  for (const path of PAGES) {
    test(`${path} never scrolls sideways`, async ({ page }) => {
      await page.goto(path);
      await ready(page);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await expect
          .poll(
            () =>
              page.evaluate(() => {
                const main = document.getElementById("main")!;
                const overflow = Math.max(
                  document.documentElement.scrollWidth - window.innerWidth,
                  main.scrollWidth - main.clientWidth,
                );
                if (overflow <= 0) return "fits";
                const widest = [...main.querySelectorAll("*")]
                  .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
                  .slice(0, 3)
                  .map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute("class")}`);
                return `${overflow}px: ${widest.join(" | ")}`;
              }),
            { message: `${path} at ${width}px`, timeout: 3000 },
          )
          .toBe("fits");
      }
    });
  }

  for (const scheme of ["light", "dark"] as const) {
    test(`core pages pass axe in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      const failures: string[] = [];
      for (const path of ["/dashboard", "/finance/categories", "/finance", "/settings"]) {
        await page.goto(path);
        await ready(page);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa"])
          .analyze();
        for (const violation of violations) {
          failures.push(`${path} ${violation.id}: ${violation.nodes[0].html.slice(0, 120)}`);
        }
      }
      expect(failures).toEqual([]);
    });
  }
});
