import { describe, expect, it } from "vitest";
import { safeNextPath, signInHref } from "./safe-next";

describe("safeNextPath", () => {
  it("keeps a path on this app, with its query and hash", () => {
    expect(safeNextPath("/finance/transactions?page=2#row-4")).toBe(
      "/finance/transactions?page=2#row-4",
    );
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
  });

  it.each([
    ["another site", "https://evil.example/x"],
    ["a protocol-relative URL", "//evil.example/x"],
    ["a backslash host", "/\\evil.example"],
    ["a backslash later on", "/a\\b"],
    ["a scheme", "javascript:alert(1)"],
    ["a relative path", "dashboard"],
    ["a tab or newline", "/\t/evil.example"],
    ["a NUL", "/a\u0000b"],
    ["dot segments that collapse into //host", "/.//evil.example"],
    ["a parent segment that collapses into //host", "/x/..//evil.example"],
    ["the sign-in page", "/login"],
    ["a sign-in sub-page", "/login/recover"],
    ["nothing", ""],
    ["a non-string", ["/a"]],
    ["something huge", `/${"a".repeat(3000)}`],
  ])("refuses %s", (_label, raw) => {
    expect(safeNextPath(raw)).toBeNull();
  });

  it("normalises dot segments rather than letting them escape", () => {
    expect(safeNextPath("/a/../../b")).toBe("/b");
  });
});

describe("signInHref", () => {
  it("points at /login with the page to come back to", () => {
    expect(signInHref("/plans?tab=open")).toBe("/login?next=%2Fplans%3Ftab%3Dopen");
    expect(signInHref("//evil.example")).toBe("/login");
  });
});
