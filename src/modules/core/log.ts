import { appendFileSync, mkdirSync, renameSync, statSync } from "node:fs";
import path from "node:path";
import { getDataDir } from "@/modules/core/env/paths";

/**
 * Server-side logging. Only error names, messages and stacks are written — never
 * action inputs, query parameters or row data, since those hold the user's
 * personal records. Output goes to the terminal running the app and to a local,
 * size-capped file (`<data>/logs/errors.log`); it is never sent anywhere.
 */
const MAX_LOG_BYTES = 1_000_000;
const stats = { count: 0, lastAt: null as string | null };

/** Errors logged since the process started, and when the last one happened. No messages. */
export function getErrorStats(): { count: number; lastAt: string | null } {
  return { ...stats };
}

export function resetErrorStatsForTests(): void {
  stats.count = 0;
  stats.lastAt = null;
}

/**
 * The file is for a running server. `next build` has no request and no
 * configured data directory of its own, so it must never write one.
 */
function fileLoggingEnabled(): boolean {
  return process.env.NEXT_PHASE !== "phase-production-build";
}

/** Appends one line, rotating to `errors.log.1` past ~1 MB. Never throws. */
function appendToErrorLog(line: string): void {
  if (!fileLoggingEnabled()) return;
  try {
    const dir = path.join(getDataDir(), "logs");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const file = path.join(dir, "errors.log");
    let size = 0;
    try {
      size = statSync(file).size;
    } catch {
      // no file yet
    }
    if (size + line.length > MAX_LOG_BYTES) renameSync(file, `${file}.1`);
    appendFileSync(file, line + "\n", { mode: 0o600 });
  } catch {
    // Logging must never break the request that failed.
  }
}

export function logError(scope: string, err: unknown): void {
  const error = err instanceof Error ? err : new Error(String(err));
  const at = new Date().toISOString();
  const line = `[${at}] [${scope}] ${describe(error)}`.replace(/\r?\n/g, " ⏎ ");
  stats.count += 1;
  stats.lastAt = at;
  console.error(`[${at}] [${scope}] ${describe(error)}`);
  appendToErrorLog(line);
  const root = rootCause(error);
  if (process.env.NODE_ENV !== "production" && root.stack && !hasQueryParams(root)) {
    console.error(root.stack);
  }
}

/** Drizzle's query errors embed the bound parameters (the user's data) in their
 * message, so for those only the SQL and the underlying driver error are kept. */
function hasQueryParams(error: Error): error is Error & { query: string } {
  return "params" in error && "query" in error;
}

function describe(error: Error): string {
  const own = hasQueryParams(error)
    ? `${error.name}: failed query \`${error.query}\` (params redacted)`
    : `${error.name}: ${error.message}`;
  return error.cause instanceof Error ? `${own} <- ${describe(error.cause)}` : own;
}

function rootCause(error: Error): Error {
  return error.cause instanceof Error ? rootCause(error.cause) : error;
}
