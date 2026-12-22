import { strFromU8, unzipSync } from "fflate";

/**
 * A small read-only .xlsx reader: worksheets in workbook order, each as rows of cell values
 * placed by their sheet position (row 1 is index 0, column A is index 0). Values are strings,
 * numbers, booleans, `Date` for date-formatted numbers, or `null` for errors and empty cells.
 * It runs in the browser, so it reads only the parts it needs and caps their size.
 */
export type XlsxCell = string | number | boolean | Date | null;
export interface XlsxSheet {
  name: string;
  rows: XlsxCell[][];
}

// A holdings export is a few hundred rows; this bounds one decompressed part, not the file.
const MAX_PART_BYTES = 64 * 1024 * 1024;
const MAX_ROWS = 100_000;
const MAX_COLUMNS = 16_384;
// Built-in number formats that Excel renders as dates or times (ECMA-376 §18.8.30).
const BUILTIN_DATE_FORMATS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
const EXCEL_EPOCH_DAYS = 25_569;
const DAY_MS = 86_400_000;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decodeXml(text: string): string {
  return text
    .replace(/_x([0-9A-Fa-f]{4})_/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&(#x[0-9A-Fa-f]+|#\d+|amp|lt|gt|quot|apos);/g, (_, entity: string) => {
      if (entity.startsWith("#x")) return String.fromCodePoint(parseInt(entity.slice(2), 16));
      if (entity.startsWith("#")) return String.fromCodePoint(parseInt(entity.slice(1), 10));
      return ENTITIES[entity] ?? "";
    });
}

function attributes(tag: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const match of tag.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    // Namespace prefixes vary between writers (`r:id`, `x:r`), so keys are local names.
    result[match[1].replace(/^[\w.-]+:/, "")] = decodeXml(match[2] ?? match[3] ?? "");
  }
  return result;
}

/** Elements named `name` with any namespace prefix: `[attributes, inner XML]` each. */
function elements(xml: string, name: string): Array<[Record<string, string>, string]> {
  const pattern = new RegExp(
    `<(?:[\\w.-]+:)?${name}(\\s[^>]*?)?(?:/>|>([\\s\\S]*?)</(?:[\\w.-]+:)?${name}>)`,
    "g",
  );
  return [...xml.matchAll(pattern)].map((match) => [attributes(match[1] ?? ""), match[2] ?? ""]);
}

/** The text of a string item, joining rich-text runs and skipping phonetic hints. */
function stringItemText(xml: string): string {
  const withoutPhonetics = xml.replace(/<(?:[\w.-]+:)?rPh[\s>][\s\S]*?<\/(?:[\w.-]+:)?rPh>/g, "");
  return elements(withoutPhonetics, "t")
    .map(([, text]) => decodeXml(text))
    .join("");
}

function isDateFormatCode(code: string): boolean {
  const stripped = code.replace(/\[[^\]]*]/g, "").replace(/"[^"]*"/g, "");
  return /[ymdhMsb]+/.test(stripped);
}

function dateStyles(stylesXml: string | undefined): boolean[] {
  if (!stylesXml) return [];
  const custom = new Map<number, string>();
  for (const [attrs] of elements(stylesXml, "numFmt")) {
    custom.set(Number(attrs.numFmtId), attrs.formatCode ?? "");
  }
  const cellXfs = elements(stylesXml, "cellXfs")[0]?.[1] ?? "";
  return elements(cellXfs, "xf").map(([attrs]) => {
    const id = Number(attrs.numFmtId ?? 0);
    const code = custom.get(id);
    return code !== undefined ? isDateFormatCode(code) : BUILTIN_DATE_FORMATS.has(id);
  });
}

function columnFromRef(ref: string | undefined): number | null {
  const letters = ref ? /^\$?([A-Z]+)/i.exec(ref)?.[1] : undefined;
  if (!letters) return null;
  let column = 0;
  for (const letter of letters.toUpperCase()) column = column * 26 + letter.charCodeAt(0) - 64;
  return column - 1;
}

interface SheetContext {
  sharedStrings: string[];
  dateStyle: boolean[];
  date1904: boolean;
}

function cellValue(attrs: Record<string, string>, inner: string, context: SheetContext): XlsxCell {
  const type = attrs.t ?? "n";
  if (type === "inlineStr") {
    const item = elements(inner, "is")[0]?.[1];
    return item === undefined ? null : stringItemText(item);
  }

  const raw = elements(inner, "v")[0]?.[1];
  if (raw === undefined) return null;
  const text = decodeXml(raw);

  switch (type) {
    case "s":
      return context.sharedStrings[Number(text)] ?? null;
    case "str":
      return text;
    case "b":
      return text === "1" || text === "true";
    case "e":
      return null;
    case "d": {
      const date = new Date(text);
      return Number.isNaN(date.getTime()) ? null : date;
    }
    default: {
      const number = Number.parseFloat(text);
      if (Number.isNaN(number)) return null;
      if (context.dateStyle[Number(attrs.s ?? 0)]) {
        const offset = context.date1904 ? 1_462 : 0;
        return new Date(Math.round((number - EXCEL_EPOCH_DAYS + offset) * DAY_MS));
      }
      return number;
    }
  }
}

function sheetRows(xml: string, context: SheetContext): XlsxCell[][] {
  const data = elements(xml, "sheetData")[0]?.[1] ?? "";
  const rows: XlsxCell[][] = [];
  let nextRow = 0;

  for (const [rowAttrs, rowXml] of elements(data, "row")) {
    const rowIndex = rowAttrs.r ? Number(rowAttrs.r) - 1 : nextRow;
    if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= MAX_ROWS) {
      throw new Error("This workbook has too many rows to read.");
    }
    nextRow = rowIndex + 1;

    const row: XlsxCell[] = [];
    let nextColumn = 0;
    for (const [cellAttrs, cellXml] of elements(rowXml, "c")) {
      const column = columnFromRef(cellAttrs.r) ?? nextColumn;
      if (column >= MAX_COLUMNS) throw new Error("This workbook has too many columns to read.");
      nextColumn = column + 1;
      row[column] = cellValue(cellAttrs, cellXml, context);
    }
    rows[rowIndex] = row;
  }

  // Rows the file leaves out are blank, not missing: keep positions equal to sheet row numbers.
  for (let index = 0; index < rows.length; index++) rows[index] ??= [];
  return rows;
}

function resolveTarget(target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  const parts = `xl/${target}`.split("/");
  const resolved: string[] = [];
  for (const part of parts) {
    if (part === "..") resolved.pop();
    else if (part !== "." && part !== "") resolved.push(part);
  }
  return resolved.join("/");
}

function notAWorkbook(): Error {
  return new Error("This file is not a readable .xlsx workbook.");
}

export function readXlsxSheets(data: ArrayBuffer | Uint8Array): XlsxSheet[] {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(data instanceof Uint8Array ? data : new Uint8Array(data), {
      filter: (file) =>
        file.originalSize <= MAX_PART_BYTES &&
        (file.name.endsWith(".xml") || file.name.endsWith(".rels")) &&
        !file.name.startsWith("xl/media/"),
    });
  } catch {
    throw notAWorkbook();
  }

  const text = (path: string) => (files[path] ? strFromU8(files[path]) : undefined);
  const workbookXml = text("xl/workbook.xml");
  const relsXml = text("xl/_rels/workbook.xml.rels");
  if (!workbookXml || !relsXml) throw notAWorkbook();

  const targets = new Map(
    elements(relsXml, "Relationship").map(([attrs]) => [attrs.Id, attrs.Target ?? ""]),
  );
  const workbookPr = elements(workbookXml, "workbookPr")[0]?.[0];
  const context: SheetContext = {
    sharedStrings: elements(text("xl/sharedStrings.xml") ?? "", "si").map(([, item]) =>
      stringItemText(item),
    ),
    dateStyle: dateStyles(text("xl/styles.xml")),
    date1904: workbookPr?.date1904 === "1" || workbookPr?.date1904 === "true",
  };

  const sheets: XlsxSheet[] = [];
  for (const [attrs] of elements(workbookXml, "sheet")) {
    const target = targets.get(attrs.id);
    const xml = target ? text(resolveTarget(target)) : undefined;
    if (xml === undefined) continue;
    sheets.push({ name: attrs.name ?? "", rows: sheetRows(xml, context) });
  }
  return sheets;
}
