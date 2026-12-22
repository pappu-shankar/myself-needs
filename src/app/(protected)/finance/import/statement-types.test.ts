import { describe, expect, it } from "vitest";
import { isUntouchedModelGuess, parseTransferAmount } from "./statement-types";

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

describe("isUntouchedModelGuess", () => {
  const base = { categoryId: 4, categoryName: "Food", categoryType: "expense" as const };
  const model = { ...base, confidence: 0.9, source: "model" as const };
  const rule = { ...base, confidence: 1, source: "history" as const };

  it("is true only while the category is still the model's guess", () => {
    expect(isUntouchedModelGuess({ categoryId: 4, categorySuggestion: model })).toBe(true);
    expect(isUntouchedModelGuess({ categoryId: 9, categorySuggestion: model })).toBe(false);
  });

  it("is false for a rule's suggestion or no suggestion", () => {
    expect(isUntouchedModelGuess({ categoryId: 4, categorySuggestion: rule })).toBe(false);
    expect(isUntouchedModelGuess({ categoryId: 4, categorySuggestion: null })).toBe(false);
  });
});
