import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { parseBrokerHoldingsRows, readBrokerHoldingsWorkbook } from "./broker-holdings-xlsx";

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

  it("reads workbook bytes and selects a supported worksheet", async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Nexus Statement");
    for (let i = 0; i < 11; i++) worksheet.addRow([]);
    worksheet.addRow([
      "SYMBOL",
      "ISIN",
      "UNITS/QTY",
      "LONG TERM",
      "AVG PRICE",
      "MARKET PRICE",
      "INVESTED AMT",
      "MARKET VALUE",
    ]);
    worksheet.addRow(["EXAMPLE", "INE002A01018", 3, 1, 200, 220, 600, 660]);
    const buffer = await workbook.xlsx.writeBuffer();

    expect(
      await readBrokerHoldingsWorkbook(new Uint8Array(buffer).buffer, SNAPSHOT_DATE),
    ).toHaveLength(1);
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
