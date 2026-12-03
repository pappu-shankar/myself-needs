import { describe, it, expect } from "vitest";
import { parseDate, detectDateFormat } from "./date-parser";
import { parseAmount, detectDecimalSeparator } from "./amount-parser";
import { detectLayout, autoMapColumns, suggestMapping } from "./detect";
import { parseStatement } from "./parse-csv";

/* ================================================================== date parser */

describe("parseDate", () => {
  it("parses DD/MM/YYYY", () => {
    expect(parseDate("15/01/2024", "DD/MM/YYYY")).toBe("2024-01-15");
  });

  it("parses MM/DD/YYYY", () => {
    expect(parseDate("01/15/2024", "MM/DD/YYYY")).toBe("2024-01-15");
  });

  it("parses YYYY-MM-DD (ISO)", () => {
    expect(parseDate("2024-01-15", "YYYY-MM-DD")).toBe("2024-01-15");
  });

  it("parses DD-MMM-YYYY", () => {
    expect(parseDate("15-Jan-2024", "DD-MMM-YYYY")).toBe("2024-01-15");
  });

  it("parses DD MMM YYYY", () => {
    expect(parseDate("15 Jan 2024", "DD MMM YYYY")).toBe("2024-01-15");
  });

  it("parses DD/MM/YY (2-digit year)", () => {
    expect(parseDate("15/01/24", "DD/MM/YY")).toBe("2024-01-15");
  });

  it("returns null for an invalid date (Feb 30)", () => {
    expect(parseDate("30/02/2024", "DD/MM/YYYY")).toBeNull();
  });

  it("returns null for empty input", () => {
    expect(parseDate("", "DD/MM/YYYY")).toBeNull();
  });

  it("returns null for garbage input", () => {
    expect(parseDate("not-a-date", "DD/MM/YYYY")).toBeNull();
  });

  it("returns null for an unknown format string", () => {
    expect(parseDate("2024-01-15", "UNKNOWN")).toBeNull();
  });
});

describe("detectDateFormat", () => {
  it("detects DD/MM/YYYY when the day field > 12", () => {
    expect(detectDateFormat(["15/01/2024", "20/03/2024"])).toBe("DD/MM/YYYY");
  });

  it("detects MM/DD/YYYY when the second field > 12", () => {
    expect(detectDateFormat(["01/15/2024", "03/20/2024"])).toBe("MM/DD/YYYY");
  });

  it("detects YYYY-MM-DD (ISO)", () => {
    expect(detectDateFormat(["2024-01-15", "2024-03-20"])).toBe("YYYY-MM-DD");
  });

  it("detects DD MMM YYYY from named months", () => {
    expect(detectDateFormat(["15 Jan 2024", "20 Mar 2024"])).toBe("DD MMM YYYY");
  });

  it("detects DD-MMM-YYYY from named months with dashes", () => {
    expect(detectDateFormat(["15-Jan-2024", "20-Mar-2024"])).toBe("DD-MMM-YYYY");
  });

  it("defaults to DD/MM/YYYY when ambiguous (both fields <= 12)", () => {
    expect(detectDateFormat(["01/02/2024", "03/04/2024"])).toBe("DD/MM/YYYY");
  });

  it("returns 'auto' for empty samples", () => {
    expect(detectDateFormat([])).toBe("auto");
  });
});

/* ================================================================== amount parser */

describe("parseAmount", () => {
  it("parses Indian grouping: 1,23,456.78 -> 12345678 paise", () => {
    expect(parseAmount("1,23,456.78")).toBe(12345678);
  });

  it("parses Western grouping: 1,234,567.89 -> 123456789 cents", () => {
    expect(parseAmount("1,234,567.89")).toBe(123456789);
  });

  it("parses European format: 1.234.567,89 -> 123456789", () => {
    expect(parseAmount("1.234.567,89")).toBe(123456789);
  });

  it("parses negative sign: -1,000.50 -> -100050", () => {
    expect(parseAmount("-1,000.50")).toBe(-100050);
  });

  it("parses parenthesized negative: (1,000.50) -> -100050", () => {
    expect(parseAmount("(1,000.50)")).toBe(-100050);
  });

  it("parses DR suffix as negative: 1,000.50 DR -> -100050", () => {
    expect(parseAmount("1,000.50 DR")).toBe(-100050);
  });

  it("parses CR suffix as positive: 1,000.50 CR -> 100050", () => {
    expect(parseAmount("1,000.50 CR")).toBe(100050);
  });

  it("strips currency symbol: ₹1,000.50 -> 100050", () => {
    expect(parseAmount("₹1,000.50")).toBe(100050);
  });

  it("strips dollar sign: $1,000.50 -> 100050", () => {
    expect(parseAmount("$1,000.50")).toBe(100050);
  });

  it("returns null for empty string", () => {
    expect(parseAmount("")).toBeNull();
  });

  it("returns null for a bare dash", () => {
    expect(parseAmount("-")).toBeNull();
  });

  it("returns null for non-numeric gibberish", () => {
    expect(parseAmount("abc")).toBeNull();
  });

  it("handles zero-decimal currencies (JPY)", () => {
    // 12345 yen has exponent 0, so minor units = 12345
    expect(parseAmount("12,345", "JPY")).toBe(12345);
  });

  it("handles three-decimal currencies (KWD)", () => {
    // 12.345 KWD = 12345 fils (3-decimal)
    expect(parseAmount("12.345", "KWD")).toBe(12345);
  });
});

describe("detectDecimalSeparator", () => {
  it("detects '.' for Indian amounts", () => {
    expect(detectDecimalSeparator(["1,23,456.78", "5,000.00"])).toBe(".");
  });

  it("detects ',' for European amounts", () => {
    expect(detectDecimalSeparator(["1.234.567,89", "5.000,00"])).toBe(",");
  });

  it("defaults to '.' for empty samples", () => {
    expect(detectDecimalSeparator([])).toBe(".");
  });
});

/* ================================================================== format detection */

describe("detectLayout", () => {
  it("detects HDFC Bank headers", () => {
    const headers = [
      "Date",
      "Narration",
      "Chq./Ref.Number",
      "Value Dat",
      "Withdrawal Amt.",
      "Deposit Amt.",
      "Closing Balance",
    ];
    const layout = detectLayout(headers);
    expect(layout).not.toBeNull();
    expect(layout!.name).toBe("HDFC Bank");
  });

  it("detects SBI headers", () => {
    const headers = [
      "Txn Date",
      "Value Date",
      "Description",
      "Ref No./Chq.No.",
      "Debit",
      "Credit",
      "Balance",
    ];
    const layout = detectLayout(headers);
    expect(layout).not.toBeNull();
    expect(layout!.name).toBe("State Bank of India");
  });

  it("detects ICICI Bank headers", () => {
    const headers = [
      "S No.",
      "Value Date",
      "Transaction Date",
      "Cheque Number",
      "Transaction Remarks",
      "Withdrawal Amount (INR)",
      "Deposit Amount (INR)",
      "Balance (INR)",
    ];
    const layout = detectLayout(headers);
    expect(layout).not.toBeNull();
    expect(layout!.name).toBe("ICICI Bank");
  });

  it("returns null for unrecognized headers", () => {
    const headers = ["Foo", "Bar", "Baz"];
    expect(detectLayout(headers)).toBeNull();
  });
});

describe("autoMapColumns", () => {
  it("auto-maps generic debit/credit headers", () => {
    const headers = ["Date", "Description", "Debit", "Credit", "Balance"];
    const mapping = autoMapColumns(headers);
    expect(mapping).not.toBeNull();
    expect(mapping!.date).toBe("Date");
    expect(mapping!.description).toBe("Description");
    expect(mapping!.debit).toBe("Debit");
    expect(mapping!.credit).toBe("Credit");
    expect(mapping!.balance).toBe("Balance");
  });

  it("auto-maps generic single-amount headers", () => {
    const headers = ["Date", "Description", "Amount"];
    const mapping = autoMapColumns(headers);
    expect(mapping).not.toBeNull();
    expect(mapping!.amount).toBe("Amount");
  });

  it("returns null when date is missing", () => {
    const headers = ["Description", "Amount"];
    expect(autoMapColumns(headers)).toBeNull();
  });

  it("returns null when no amount columns found", () => {
    const headers = ["Date", "Description"];
    expect(autoMapColumns(headers)).toBeNull();
  });
});

describe("suggestMapping", () => {
  it("returns needsUserMapping=true for unrecognized headers", () => {
    const result = suggestMapping(["Foo", "Bar", "Baz"]);
    expect(result.needsUserMapping).toBe(true);
    expect(result.mapping).toBeNull();
    expect(result.layout).toBeNull();
  });

  it("returns a known layout for HDFC headers", () => {
    const result = suggestMapping([
      "Date",
      "Narration",
      "Chq./Ref.Number",
      "Value Dat",
      "Withdrawal Amt.",
      "Deposit Amt.",
      "Closing Balance",
    ]);
    expect(result.needsUserMapping).toBe(false);
    expect(result.layout).not.toBeNull();
    expect(result.layout!.name).toBe("HDFC Bank");
  });

  it("matches generic known layout for standard headers", () => {
    const result = suggestMapping(["Date", "Description", "Amount"]);
    expect(result.needsUserMapping).toBe(false);
    expect(result.layout).not.toBeNull();
    expect(result.layout!.name).toBe("Generic (Amount)");
    expect(result.mapping!.amount).toBe("Amount");
  });

  it("falls back to auto-mapping for alias headers not in known layouts", () => {
    const result = suggestMapping([
      "Posting Date",
      "Memo",
      "Transaction Amount",
      "Running Balance",
    ]);
    expect(result.needsUserMapping).toBe(false);
    expect(result.layout).toBeNull();
    expect(result.mapping).not.toBeNull();
    expect(result.mapping!.date).toBe("Posting Date");
    expect(result.mapping!.description).toBe("Memo");
    expect(result.mapping!.amount).toBe("Transaction Amount");
    expect(result.mapping!.balance).toBe("Running Balance");
  });
});

/* ================================================================== statement parser (integration) */

describe("parseStatement", () => {
  it("parses a minimal HDFC-like CSV", () => {
    const csv = [
      "Date,Narration,Chq./Ref.Number,Value Dat,Withdrawal Amt.,Deposit Amt.,Closing Balance",
      "15/01/24,UPI/123456/SWIGGY,REF001,15/01/24,500.00,,49500.00",
      "16/01/24,NEFT/SALARY,REF002,16/01/24,,75000.00,124500.00",
    ].join("\n");

    const result = parseStatement(csv, "INR");

    expect(result.candidates).toHaveLength(2);
    expect(result.institutionName).toBe("HDFC Bank");
    expect(result.parserUsed).toBe("known:HDFC Bank");

    // First row: withdrawal (expense) -> negative
    const first = result.candidates[0];
    expect(first.date).toBe("2024-01-15");
    expect(first.signedAmountMinor).toBeLessThan(0);
    expect(first.signedAmountMinor).toBe(-50000);

    // Second row: deposit (income) -> positive
    const second = result.candidates[1];
    expect(second.date).toBe("2024-01-16");
    expect(second.signedAmountMinor).toBeGreaterThan(0);
    expect(second.signedAmountMinor).toBe(7500000);
  });

  it("parses a generic CSV with a signed amount column", () => {
    const csv = [
      "Date,Description,Amount,Balance",
      "2024-01-15,Swiggy order,-500.00,49500.00",
      "2024-01-16,Salary,75000.00,124500.00",
    ].join("\n");

    const result = parseStatement(csv, "INR");

    expect(result.candidates).toHaveLength(2);
    expect(result.parserUsed).toBe("known:Generic (Amount)");

    const first = result.candidates[0];
    expect(first.date).toBe("2024-01-15");
    expect(first.signedAmountMinor).toBe(-50000);

    const second = result.candidates[1];
    expect(second.date).toBe("2024-01-16");
    expect(second.signedAmountMinor).toBe(7500000);
  });

  it("produces stable dedup keys across identical parses", () => {
    const csv = [
      "Date,Description,Amount",
      "2024-01-15,Swiggy,-500.00",
      "2024-01-16,Salary,75000.00",
    ].join("\n");

    const r1 = parseStatement(csv, "INR", undefined, "acct-1");
    const r2 = parseStatement(csv, "INR", undefined, "acct-1");

    expect(r1.candidates).toHaveLength(2);
    expect(r2.candidates).toHaveLength(2);
    expect(r1.candidates[0].dedupKey).toBe(r2.candidates[0].dedupKey);
    expect(r1.candidates[1].dedupKey).toBe(r2.candidates[1].dedupKey);
  });

  it("caps warnings at 25 (plus a summary line)", () => {
    // Build a CSV with many unparseable date rows to generate > 25 warnings
    const lines = ["Date,Description,Amount"];
    for (let i = 0; i < 30; i++) {
      lines.push(`not-a-date,Item ${i},100.00`);
    }
    const csv = lines.join("\n");
    const result = parseStatement(csv, "INR");

    // 25 warnings from unparseable rows + 1 "no valid transactions" + summary overflow line
    // The cap is 25 entries; after that, extra warnings are summarized as "...and N more warnings."
    expect(result.warnings.length).toBeLessThanOrEqual(26);
    expect(result.warnings[result.warnings.length - 1]).toMatch(/more warnings/);
  });

  it("detects period start and end from candidate dates", () => {
    const csv = [
      "Date,Description,Amount",
      "2024-01-15,First,-100.00",
      "2024-02-20,Middle,-200.00",
      "2024-03-25,Last,-300.00",
    ].join("\n");

    const result = parseStatement(csv, "INR");
    expect(result.periodStart).toBe("2024-01-15");
    expect(result.periodEnd).toBe("2024-03-25");
  });

  it("reconciles when opening + sum = closing", () => {
    // Use a user-provided mapping that includes balance so reconciliation works.
    // Opening balance: first row's balance - first row's amount
    // = 49500.00 - (-500.00) = 50000.00
    // Sum of amounts: -500.00 + 500.00 = 0
    // Expected closing: 50000.00 + 0 = 50000.00
    // Actual closing (last row's balance): 50000.00
    const csv = [
      "Date,Description,Debit,Credit,Balance",
      "2024-01-15,Swiggy,500.00,,49500.00",
      "2024-01-16,Refund,,500.00,50000.00",
    ].join("\n");

    const result = parseStatement(csv, "INR", {
      date: "Date",
      description: "Description",
      debit: "Debit",
      credit: "Credit",
      balance: "Balance",
    });

    expect(result.candidates).toHaveLength(2);
    // Opening = first balance (49500.00 = 4950000) - first amount (-50000) = 5000000
    expect(result.openingBalanceMinor).toBe(5000000);
    // Closing = last balance = 50000.00 = 5000000
    expect(result.closingBalanceMinor).toBe(5000000);
    expect(result.reconciles).toBe(true);
  });

  it("returns empty result for a file with no data rows", () => {
    const csv = "Date,Description,Amount";
    const result = parseStatement(csv, "INR");
    expect(result.candidates).toHaveLength(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("skips blank rows without crashing", () => {
    const csv = [
      "Date,Description,Amount",
      "2024-01-15,Groceries,-200.00",
      "",
      "2024-01-16,Salary,5000.00",
    ].join("\n");

    const result = parseStatement(csv, "INR");
    expect(result.candidates).toHaveLength(2);
  });

  it("skips summary/total rows", () => {
    const csv = [
      "Date,Description,Amount",
      "2024-01-15,Groceries,-200.00",
      ",,Total: -200.00",
    ].join("\n");

    const result = parseStatement(csv, "INR");
    expect(result.candidates).toHaveLength(1);
    expect(result.warnings.some((w) => w.includes("summary row"))).toBe(true);
  });

  it("accepts a user-provided column mapping override", () => {
    const csv = ["Datum,Beschreibung,Betrag", "2024-01-15,Einkauf,-50.00"].join("\n");

    const result = parseStatement(csv, "EUR", {
      date: "Datum",
      description: "Beschreibung",
      amount: "Betrag",
    });

    expect(result.candidates).toHaveLength(1);
    expect(result.parserUsed).toBe("user-mapped");
    expect(result.candidates[0].signedAmountMinor).toBe(-5000);
  });
});
