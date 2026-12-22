import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// Credentials exist for one run only. Set here so the web server and every
// worker inherit the same values; nothing is written to the repository.
process.env.E2E_SETUP_TOKEN ??= randomBytes(24).toString("base64url");
process.env.E2E_PASSWORD ??= randomBytes(24).toString("base64url");

const DATA_DIR = "data-e2e";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  // Every spec writes to the same vault.
  workers: 1,
  forbidOnly: !!process.env.CI,
  // The committed screenshots were taken on macOS; fonts render differently elsewhere.
  ignoreSnapshots: process.platform !== "darwin",
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: { baseURL: "http://127.0.0.1:3055", trace: "retain-on-failure" },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, dependencies: ["setup"] },
  ],
  webServer: {
    // The data directory is disposable and rebuilt on every run. Never point
    // this at data/ or data-dev/.
    //
    // The suite runs against a production build, like the deployed app: it
    // starts in seconds, uses a fraction of the memory of `next dev` (which was
    // killed mid-run on a busy machine) and never recompiles a page under a
    // test. `E2E_DEV=1` runs `next dev` instead, for debugging.
    command: process.env.E2E_DEV
      ? `rm -rf ${DATA_DIR} && pnpm exec next dev -H 127.0.0.1 -p 3055`
      : `rm -rf ${DATA_DIR} && pnpm exec next build && pnpm exec next start -H 127.0.0.1 -p 3055`,
    env: {
      APP_DATA_DIR: DATA_DIR,
      NEXT_DIST_DIR: ".next-verify",
      APP_SETUP_TOKEN: process.env.E2E_SETUP_TOKEN,
    },
    port: 3055,
    // A reused server would hold data these credentials were not created for.
    reuseExistingServer: false,
    // A production build comes first.
    timeout: 300_000,
  },
});
