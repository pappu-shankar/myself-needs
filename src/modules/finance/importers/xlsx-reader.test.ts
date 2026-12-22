import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { readXlsxSheets } from "./xlsx-reader";
import { buildTestWorkbook } from "./xlsx-test-workbook";

describe("readXlsxSheets", () => {
  it("returns sheets in workbook order with rows and columns at their sheet positions", () => {
    const workbook = buildTestWorkbook({
      sheets: [
        { name: "First", sheetData: '<row r="1"><c r="A1"><v>1</v></c></row>' },
        {
          name: "Second",
          sheetData:
            '<row r="3"><c r="B3" t="s"><v>0</v></c><c r="D3"><v>2.5</v></c></row>' +
            '<row r="5"/>',
        },
      ],
      sharedStrings: ["<t>Example &amp; Co</t>"],
    });

    const sheets = readXlsxSheets(workbook);

    expect(sheets.map((sheet) => sheet.name)).toEqual(["First", "Second"]);
    expect(sheets[0].rows).toEqual([[1]]);
    const second = sheets[1].rows;
    expect(second).toHaveLength(5);
    expect(second[0]).toEqual([]);
    expect(second[1]).toEqual([]);
    expect(second[2][1]).toBe("Example & Co");
    expect(second[2][3]).toBe(2.5);
    expect(second[2][0]).toBeUndefined();
  });

  it("reads rich text, inline strings, formulas, booleans and errors", () => {
    const workbook = buildTestWorkbook({
      sheets: [
        {
          name: "Cells",
          sheetData:
            '<row r="1">' +
            '<c r="A1" t="s"><v>0</v></c>' +
            '<c r="B1" t="inlineStr"><is><t xml:space="preserve"> padded </t></is></c>' +
            '<c r="C1"><f>B2*2</f><v>42</v></c>' +
            '<c r="D1" t="str"><f>"a"&amp;"b"</f><v>ab</v></c>' +
            '<c r="E1" t="b"><v>1</v></c>' +
            '<c r="F1" t="e"><v>#N/A</v></c>' +
            '<c r="G1" s="0"/>' +
            "</row>",
        },
      ],
      sharedStrings: [
        "<r><t>Rich</t></r><r><rPr><b/></rPr><t> text</t></r><rPh><t>ignored</t></rPh>",
      ],
    });

    expect(readXlsxSheets(workbook)[0].rows[0]).toEqual([
      "Rich text",
      " padded ",
      42,
      "ab",
      true,
      null,
      null,
    ]);
  });

  it("turns date-formatted numbers into dates, honouring the 1904 date system", () => {
    const styles =
      '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>' +
      '<cellXfs count="3"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/></cellXfs>';
    const sheetData =
      '<row r="1"><c r="A1"><v>46305</v></c><c r="B1" s="1"><v>46305</v></c><c r="C1" s="2"><v>46305</v></c></row>';

    const [sheet] = readXlsxSheets(
      buildTestWorkbook({ sheets: [{ name: "Dates", sheetData }], styles }),
    );
    expect(sheet.rows[0]).toEqual([
      46305,
      new Date("2026-10-10T00:00:00Z"),
      new Date("2026-10-10T00:00:00Z"),
    ]);

    const [sheet1904] = readXlsxSheets(
      buildTestWorkbook({ sheets: [{ name: "Dates", sheetData }], styles, date1904: true }),
    );
    expect(sheet1904.rows[0][1]).toEqual(new Date("2030-10-11T00:00:00Z"));
  });

  it("rejects files that are not workbooks", () => {
    expect(() => readXlsxSheets(strToU8("not a zip"))).toThrow(/not a readable .xlsx workbook/);
    expect(() => readXlsxSheets(zipSync({ "readme.txt": strToU8("hello") }))).toThrow(
      /not a readable .xlsx workbook/,
    );
  });
});
