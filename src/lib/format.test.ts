import { describe, expect, it } from "vitest";
import {
  currencyDecimals,
  formatMoney,
  formatMoneyAmount,
  formatNumber,
  formatPercent,
  toMajor,
  toMinor,
} from "./format";

describe("formatMoney", () => {
  it("formats rupees with Indian digit grouping", () => {
    expect(formatMoney({ minor: 12_345_670, currency: "INR" })).toBe("₹1,23,456.70");
  });

  it("groups each currency in its own convention, not the reader's", () => {
    // The point: Intl would otherwise apply Indian grouping to a dollar figure
    // ($1,23,456.70) because locale and currency are independent to it.
    expect(formatMoney({ minor: 12_345_670, currency: "USD" })).toBe("$123,456.70");
    expect(formatMoney({ minor: 12_345_670, currency: "GBP" })).toBe("£123,456.70");
    expect(formatMoney({ minor: 12_345_670, currency: "INR" })).toBe("₹1,23,456.70");
  });

  it("honours an explicit locale override", () => {
    expect(formatMoney({ minor: 12_345_670, currency: "USD" }, { locale: "en-IN" })).toBe(
      "$1,23,456.70",
    );
  });

  it("respects a zero-decimal currency, which the old rupee formatter could not", () => {
    // ¥12,345 is 12345 minor units, not 123.45 — the exponent is 0.
    expect(formatMoney({ minor: 12_345, currency: "JPY" })).toContain("12,345");
  });

  it("respects a three-decimal currency", () => {
    // KWD has 3 minor digits: 12345 fils = 12.345 dinar.
    expect(formatMoney({ minor: 12_345, currency: "KWD" })).toContain("12.345");
  });

  it("prints negative zero as zero", () => {
    expect(formatMoney({ minor: -0, currency: "INR" })).toBe("₹0.00");
  });

  it("formats a negative amount", () => {
    expect(formatMoney({ minor: -500_000, currency: "INR" })).toContain("5,000.00");
  });

  it("can drop the minor units for headline figures", () => {
    expect(formatMoney({ minor: 12_345_670, currency: "INR" }, { wholeUnits: true })).toBe(
      "₹1,23,457",
    );
  });
});

describe("formatMoneyAmount", () => {
  it("omits the symbol but keeps the currency's exponent", () => {
    expect(formatMoneyAmount({ minor: 12_345_670, currency: "INR" })).toBe("1,23,456.70");
    expect(formatMoneyAmount({ minor: 12_345, currency: "JPY" })).toBe("12,345");
  });
});

describe("toMinor and toMajor", () => {
  it("use each currency's own exponent rather than assuming two decimals", () => {
    expect(toMinor(1234.5, "INR")).toBe(123450);
    expect(toMinor(1234, "JPY")).toBe(1234);
    expect(toMinor(1.234, "KWD")).toBe(1234);
    expect(toMajor(123450, "INR")).toBe(1234.5);
    expect(toMajor(1234, "JPY")).toBe(1234);
    expect(toMajor(1234, "KWD")).toBe(1.234);
  });

  it("round a typed float to the nearest minor unit", () => {
    expect(toMinor(0.1 + 0.2, "USD")).toBe(30);
    expect(toMinor(19.999, "USD")).toBe(2000);
  });

  it("round-trip what the user typed", () => {
    for (const [value, currency] of [
      [42.07, "INR"],
      [999, "JPY"],
      [0.005, "KWD"],
    ] as const) {
      expect(toMajor(toMinor(value, currency), currency)).toBe(value);
    }
  });
});

describe("formatNumber", () => {
  it("groups digits in the app's locale by default and in the currency's locale when given", () => {
    expect(formatNumber(1234567)).toBe("12,34,567");
    expect(formatNumber(1234567, { currency: "INR" })).toBe("12,34,567");
    expect(formatNumber(1234567, { currency: "USD" })).toBe("1,234,567");
    expect(formatNumber(1234567, { locale: "en-US" })).toBe("1,234,567");
  });

  it("applies fraction digit limits", () => {
    expect(formatNumber(2.123456, { maximumFractionDigits: 4 })).toBe("2.1235");
    expect(formatNumber(2, { maximumFractionDigits: 4 })).toBe("2");
    expect(formatNumber(1234.5, { maximumFractionDigits: 0 })).toBe("1,235");
    expect(formatNumber(220, { minimumFractionDigits: 2, maximumFractionDigits: 6 })).toBe(
      "220.00",
    );
  });

  it("prints negative zero as zero", () => {
    expect(formatNumber(-0)).toBe("0");
  });
});

describe("currencyDecimals", () => {
  it("is the exponent toMinor converts with", () => {
    expect(currencyDecimals("JPY")).toBe(0);
    expect(currencyDecimals("INR")).toBe(2);
    expect(currencyDecimals("KWD")).toBe(3);
  });
});

describe("formatPercent for figures already in percent", () => {
  it("takes the fraction, so a percent figure is divided by 100", () => {
    expect(formatPercent(42.4 / 100, 0)).toBe("42%");
    expect(formatPercent(12.36 / 100, 1)).toBe("12.4%");
    expect(formatPercent(-0.001 / 100, 1)).toBe("0.0%");
  });
});
