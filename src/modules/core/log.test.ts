import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getErrorStats, logError, resetErrorStatsForTests } from "./log";

describe("logError", () => {
  let dir: string;
  const prev = process.env.APP_DATA_DIR;

  beforeEach(() => {
    dir = mkdtempSync(path.join(os.tmpdir(), "log-test-"));
    process.env.APP_DATA_DIR = dir;
    resetErrorStatsForTests();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    if (prev === undefined) delete process.env.APP_DATA_DIR;
    else process.env.APP_DATA_DIR = prev;
    rmSync(dir, { recursive: true, force: true });
  });

  const logFile = () => path.join(dir, "logs", "errors.log");

  it("writes no file during next build, but still counts", () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    try {
      logError("build", new Error("prerender noise"));
      expect(existsSync(logFile())).toBe(false);
      expect(getErrorStats().count).toBe(1);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("appends one scrubbed line per error and counts them", () => {
    logError("a", new Error("boom\nsecond line"));
    logError("b", "plain string");
    const lines = readFileSync(logFile(), "utf8").trimEnd().split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("[a] Error: boom");
    expect(lines[1]).toContain("[b] Error: plain string");
    const stats = getErrorStats();
    expect(stats.count).toBe(2);
    expect(stats.lastAt).not.toBeNull();
  });

  it("never writes query params", () => {
    const err = Object.assign(new Error("secret-value"), {
      query: "select 1",
      params: ["secret-value"],
    });
    logError("db", err);
    const text = readFileSync(logFile(), "utf8");
    expect(text).toContain("params redacted");
    expect(text).not.toContain("secret-value");
  });

  it("rotates to errors.log.1 past the cap", () => {
    mkdirSync(path.join(dir, "logs"));
    writeFileSync(logFile(), "x".repeat(999_990));
    logError("c", new Error("rotate me"));
    expect(statSync(`${logFile()}.1`).size).toBe(999_990);
    expect(readFileSync(logFile(), "utf8")).toContain("rotate me");
  });

  it("does not throw when the log cannot be written", () => {
    writeFileSync(path.join(dir, "logs"), "i am a file, not a directory");
    expect(() => logError("d", new Error("x"))).not.toThrow();
    expect(getErrorStats().count).toBe(1);
    expect(existsSync(logFile())).toBe(false);
  });
});
