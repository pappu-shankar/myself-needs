import "@testing-library/jest-dom/vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as axeMatchers from "vitest-axe/matchers";
import { afterEach, expect, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import type * as VitestAxe from "vitest-axe";

/**
 * axe-core keeps global "running" state: a second `axe.run()` started while one
 * is in flight throws "Axe is already running". Under load a slow run can
 * outlive its test, so every `axe(...)` call in a worker is chained behind the
 * previous one.
 */
vi.mock("vitest-axe", async (importOriginal) => {
  const original = await importOriginal<typeof VitestAxe>();
  let queue: Promise<unknown> = Promise.resolve();
  const serialize =
    <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    (...args: A): Promise<R> => {
      const next = queue.then(
        () => fn(...args),
        () => fn(...args),
      );
      queue = next.catch(() => undefined);
      return next;
    };
  return {
    ...original,
    axe: serialize(original.axe),
    configureAxe: (options?: Parameters<typeof original.configureAxe>[0]) =>
      serialize(original.configureAxe(options)),
  };
});

/**
 * Fail-safe: a test that reaches the data directory without setting its own
 * gets a throwaway one, never the real `data/` (which holds users' vaults).
 */
if (!process.env.APP_DATA_DIR) {
  process.env.APP_DATA_DIR = mkdtempSync(path.join(tmpdir(), "plos-test-data-"));
}

expect.extend(axeMatchers);
afterEach(cleanup);
