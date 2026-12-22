import { strToU8, zipSync } from "fflate";

/**
 * Builds a minimal .xlsx in tests from raw worksheet XML, so fixtures need no binary file
 * and no spreadsheet writer. `sheets` are `<sheetData>` contents, in workbook order.
 */
export interface TestWorkbook {
  sheets: Array<{ name: string; sheetData: string }>;
  sharedStrings?: string[];
  styles?: string;
  date1904?: boolean;
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function buildTestWorkbook({
  sheets,
  sharedStrings,
  styles,
  date1904,
}: TestWorkbook): Uint8Array {
  const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const rel = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8('<?xml version="1.0"?><Types/>'),
    "xl/workbook.xml": strToU8(
      `<?xml version="1.0"?><workbook ${ns} ${rel}>${date1904 ? '<workbookPr date1904="1"/>' : ""}<sheets>${sheets
        .map(
          (sheet, index) =>
            `<sheet name="${escape(sheet.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`,
        )
        .join("")}</sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
        .map(
          (_, index) =>
            // Written out of order on purpose: sheet order comes from workbook.xml.
            `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${sheets.length - index}.xml"/>`,
        )
        .reverse()
        .join("")}</Relationships>`,
    ),
  };
  sheets.forEach((sheet, index) => {
    files[`xl/worksheets/sheet${sheets.length - index}.xml`] = strToU8(
      `<?xml version="1.0"?><worksheet ${ns}><sheetData>${sheet.sheetData}</sheetData></worksheet>`,
    );
  });
  if (sharedStrings) {
    files["xl/sharedStrings.xml"] = strToU8(
      `<?xml version="1.0"?><sst ${ns}>${sharedStrings.map((item) => `<si>${item}</si>`).join("")}</sst>`,
    );
  }
  if (styles)
    files["xl/styles.xml"] = strToU8(
      `<?xml version="1.0"?><styleSheet ${ns}>${styles}</styleSheet>`,
    );
  return zipSync(files);
}

/** A row of inline-string and number cells starting at column A of sheet row `row`. */
export function testRow(row: number, values: Array<string | number | null>): string {
  const cells = values
    .map((value, index) => {
      if (value === null) return "";
      const ref = `${String.fromCharCode(65 + index)}${row}`;
      return typeof value === "number"
        ? `<c r="${ref}"><v>${value}</v></c>`
        : `<c r="${ref}" t="inlineStr"><is><t>${escape(value)}</t></is></c>`;
    })
    .join("");
  return `<row r="${row}">${cells}</row>`;
}
