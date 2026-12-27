import { describe, expect, it } from "vitest";
import { DomainError } from "@/modules/core/errors";
import { toMinorIn } from "./minor";

describe("toMinorIn", () => {
  it("converts with each currency's decimals", () => {
    expect(toMinorIn(1500, "JPY")).toBe(1500);
    expect(toMinorIn(1234.56, "INR")).toBe(123456);
    expect(toMinorIn(1.234, "KWD")).toBe(1234);
  });

  it("refuses more decimals than the currency has instead of rounding", () => {
    expect(() => toMinorIn(1.5, "JPY")).toThrow(DomainError);
    expect(() => toMinorIn(1.5, "JPY")).toThrow("JPY amounts are whole numbers.");
    expect(() => toMinorIn(10.005, "INR")).toThrow("INR amounts use at most 2 decimal places.");
    expect(() => toMinorIn(1.2345, "KWD")).toThrow("KWD amounts use at most 3 decimal places.");
  });
});
