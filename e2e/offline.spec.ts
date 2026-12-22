import { expect, test } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth";

test("offline: the banner appears, pages fall back to the offline page, and only public files are cached", async ({
  page,
  context,
}) => {
  await loginAsAdmin(page);
  await page.goto("/finance");
  // Wait until the service worker controls the page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  // The banner follows the connection.
  await expect(page.getByText(/you are offline/i)).toBeHidden();
  await context.setOffline(true);
  await expect(page.getByText(/you are offline/i)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/you are offline/i)).toBeHidden();

  // Opening a page without a connection shows the offline page, not the browser error.
  await context.setOffline(true);
  await page.goto("/health").catch(() => undefined);
  await expect(page.getByRole("heading", { name: "You are offline" })).toBeVisible();
  await context.setOffline(false);

  // Nothing private is stored: no page, no data, only built files, models and the offline page.
  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) {
      for (const request of await (await caches.open(name)).keys()) {
        urls.push(new URL(request.url).pathname);
      }
    }
    return urls;
  });
  expect(cached).toContain("/offline.html");
  for (const path of cached) {
    expect(path).toMatch(/^(\/offline\.html|\/_next\/static\/.+|\/models\/.+)$/);
  }
});
