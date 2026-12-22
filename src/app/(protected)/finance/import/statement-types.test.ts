import { describe, expect, it } from "vitest";
import { parseTransferAmount } from "./statement-types";

describe("parseTransferAmount", () => {
  it("converts with the other account's currency exponent, not a fixed 100", () => {
    expect(parseTransferAmount("1,234.50", "INR")).toBe(123450);
    expect(parseTransferAmount("1,234", "JPY")).toBe(1234);
    expect(parseTransferAmount("1.234", "KWD")).toBe(1234);
  });

  it("returns null for empty, invalid or non-positive amounts", () => {
    expect(parseTransferAmount("", "USD")).toBeNull();
    expect(parseTransferAmount("  ", "USD")).toBeNull();
    expect(parseTransferAmount("abc", "USD")).toBeNull();
    expect(parseTransferAmount("0", "USD")).toBeNull();
    expect(parseTransferAmount("-5", "USD")).toBeNull();
  });
});
