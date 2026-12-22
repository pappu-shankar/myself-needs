import { describe, expect, it } from "vitest";
import { parseBrokerHoldingsRows, readBrokerHoldingsWorkbook } from "./broker-holdings-xlsx";
import { buildTestWorkbook, testRow } from "./xlsx-test-workbook";

const SNAPSHOT_DATE = "2026-10-11";

describe("broker holdings XLSX parser", () => {
  it("parses an Upstox holdings worksheet with an embedded value date", () => {
    const rows: unknown[][] = [
      ["Account holdings"],
      ...Array.from({ length: 10 }, () => []),
      [
        "ISIN",
        "Scrip Name",
        "Current Qty",
        "Free Qty",
        "Freeze Qty",
        "Locked Qty",
        "Pledge Qty",
        "Remat Qty",
        "Value Date",
        "Rate",
        "Valuation",
      ],
      [
        "INE002A01018",
        "Example Limited",
        2.5,
        2.5,
        0,
        0,
        0,
        0,
        new Date("2026-10-10T00:00:00Z"),
        240,
        600,
      ],
    ];

    expect(parseBrokerHoldingsRows(rows, SNAPSHOT_DATE)).toEqual([
      {
        isin: "INE002A01018",
        name: "Example Limited",
        units: 2.5,
        price: 240,
        date: "2026-10-10",
        reportedValue: 600,
      },
    ]);
  });

  it("parses an equity portfolio workbook and uses the chosen date when the sheet has none", () => {
    const rows: unknown[][] = [
      ...Array.from({ length: 11 }, () => []),
      [
        "SYMBOL",
        "ISIN",
        "UNITS/QTY",
        "LONG TERM",
        "AVG PRICE",
        "MARKET PRICE",
        "INVESTED AMT",
        "MARKET VALUE",
        "UNREALIZED P&L",
        "RETURN %",
      ],
      ["EXAMPLE", "INE002A01018", 3, 1, 200, 220, 600, 660, 60, 10],
      ["TOTAL", "", 3, 1, 200, 220, 600, 660, 60, 10],
      ["Disclaimer text", "Disclaimer text", "Disclaimer text"],
    ];

    expect(parseBrokerHoldingsRows(rows, SNAPSHOT_DATE)).toEqual([
      {
        isin: "INE002A01018",
        name: "EXAMPLE",
        units: 3,
        price: 220,
        date: SNAPSHOT_DATE,
        reportedValue: 660,
      },
    ]);
  });

  it("reads workbook bytes and selects the first supported worksheet", async () => {
    const headers = [
      "SYMBOL",
      "ISIN",
      "UNITS/QTY",
      "LONG TERM",
      "AVG PRICE",
      "MARKET PRICE",
      "INVESTED AMT",
      "MARKET VALUE",
    ];
    const workbook = buildTestWorkbook({
      sheets: [
        {
          name: "Summary",
          sheetData: testRow(1, ["Date", "Description", "Amount"]) + testRow(2, ["x", "y", 1]),
        },
        {
          name: "Nexus Statement",
          // Rows 1-11 are absent from the file; the header sits on sheet row 12.
          sheetData:
            testRow(12, headers) +
            testRow(13, ["EXAMPLE", "INE002A01018", 3, 1, 200, 220, 600, 660]) +
            testRow(14, ["SPARSE", "INE009A01021", 2, null, null, 100, null, 200]),
        },
      ],
    });

    expect(await readBrokerHoldingsWorkbook(workbook.slice().buffer, SNAPSHOT_DATE)).toEqual([
      {
        isin: "INE002A01018",
        name: "EXAMPLE",
        units: 3,
        price: 220,
        date: SNAPSHOT_DATE,
        reportedValue: 660,
      },
      {
        isin: "INE009A01021",
        name: "SPARSE",
        units: 2,
        price: 100,
        date: SNAPSHOT_DATE,
        reportedValue: 200,
      },
    ]);
  });

  it("reports sheet row numbers and reads date-formatted value dates", async () => {
    const headers = ["ISIN", "Scrip Name", "Current Qty", "Value Date", "Rate", "Valuation"];
    const workbook = buildTestWorkbook({
      styles: '<cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs>',
      sheets: [
        {
          name: "Holdings",
          sheetData:
            testRow(3, headers) +
            testRow(4, ["INE002A01018", "Example Limited", 2.5, null, 240, 600]).replace(
              "</row>",
              '<c r="D4" s="1"><v>46305</v></c></row>',
            ) +
            testRow(6, ["BADISIN", "Broken", 1, null, 10, 10]),
        },
      ],
    });

    await expect(
      readBrokerHoldingsWorkbook(workbook.slice().buffer, SNAPSHOT_DATE),
    ).rejects.toThrow(/^Row 6: expected a valid 12-character ISIN/);

    const valid = buildTestWorkbook({
      styles: '<cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs>',
      sheets: [
        {
          name: "Holdings",
          sheetData:
            testRow(3, headers) +
            testRow(4, ["INE002A01018", "Example Limited", 2.5, null, 240, 600]).replace(
              "</row>",
              '<c r="D4" s="1"><v>46305</v></c></row>',
            ),
        },
      ],
    });
    expect(await readBrokerHoldingsWorkbook(valid.slice().buffer, SNAPSHOT_DATE)).toEqual([
      {
        isin: "INE002A01018",
        name: "Example Limited",
        units: 2.5,
        price: 240,
        date: "2026-10-10",
        reportedValue: 600,
      },
    ]);
  });

  it("rejects invalid quantities and duplicate ISINs instead of silently mis-importing", () => {
    const headers = ["SYMBOL", "ISIN", "UNITS/QTY", "MARKET PRICE", "MARKET VALUE"];
    expect(() =>
      parseBrokerHoldingsRows(
        [headers, ["EXAMPLE", "INE002A01018", "unknown", 220, 660]],
        SNAPSHOT_DATE,
      ),
    ).toThrow(/quantity must be a non-negative number/);

    expect(() =>
      parseBrokerHoldingsRows(
        [
          headers,
          ["EXAMPLE", "INE002A01018", 3, 220, 660],
          ["EXAMPLE 2", "INE002A01018", 1, 220, 220],
        ],
        SNAPSHOT_DATE,
      ),
    ).toThrow(/duplicate ISIN/);
  });

  it("keeps a valid position when the workbook has no usable market price", () => {
    expect(
      parseBrokerHoldingsRows(
        [
          ["SYMBOL", "ISIN", "UNITS/QTY", "MARKET PRICE", "MARKET VALUE"],
          ["EXAMPLE", "INE002A01018", 3, "N/A", null],
        ],
        SNAPSHOT_DATE,
      ),
    ).toEqual([
      {
        isin: "INE002A01018",
        name: "EXAMPLE",
        units: 3,
        price: null,
        date: SNAPSHOT_DATE,
        reportedValue: null,
      },
    ]);
  });

  it("rejects rows whose market value does not match quantity times price", () => {
    expect(() =>
      parseBrokerHoldingsRows(
        [
          ["SYMBOL", "ISIN", "UNITS/QTY", "MARKET PRICE", "MARKET VALUE"],
          ["EXAMPLE", "INE002A01018", 3, 220, 500],
        ],
        SNAPSHOT_DATE,
      ),
    ).toThrow(/does not match the reported market value/);
  });

  it("rejects unsupported worksheets with a clear error", () => {
    expect(() =>
      parseBrokerHoldingsRows(
        [
          ["Date", "Description", "Amount"],
          ["2026-10-10", "Example", 100],
        ],
        SNAPSHOT_DATE,
      ),
    ).toThrow(/not a supported holdings export/);
  });
});
