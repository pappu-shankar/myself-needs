import ExcelJS from "exceljs";
import { normalizeHeader } from "@/lib/csv";

export interface BrokerHoldingCandidate {
  isin: string;
  name: string;
  units: number;
  price: number | null;
  date: string;
  reportedValue: number | null;
}

const HEADER_SEARCH_ROWS = 30;
const MAX_HOLDINGS = 2_000;
const ISIN_PATTERN = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/;

function cellValue(value: unknown): unknown {
  if (value instanceof Date) return value;
  if (typeof value !== "object" || value === null) return value;

  if ("result" in value) return value.result;
  if ("text" in value && typeof value.text === "string") return value.text;
  if (
    "richText" in value &&
    Array.isArray(value.richText) &&
    value.richText.every(
      (part): part is { text: string } =>
        typeof part === "object" &&
        part !== null &&
        "text" in part &&
        typeof part.text === "string",
    )
  ) {
    return value.richText.map((part) => part.text).join("");
  }

  return value;
}

function textValue(value: unknown): string {
  const cell = cellValue(value);
  if (typeof cell === "string" || typeof cell === "number") return String(cell).trim();
  return "";
}

function numberValue(value: unknown): number | null {
  const cell = cellValue(value);
  if (typeof cell === "number") return Number.isFinite(cell) ? cell : null;
  if (typeof cell !== "string") return null;

  const normalized = cell.trim().replace(/[,\s₹]/g, "");
  if (!/^-?\d+(?:\.\d+)?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function validIsoDate(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function dateValue(value: unknown): string | null {
  const cell = cellValue(value);
  if (cell instanceof Date && !Number.isNaN(cell.getTime())) {
    return validIsoDate(cell.getUTCFullYear(), cell.getUTCMonth() + 1, cell.getUTCDate());
  }

  if (typeof cell === "number" && cell > 0) {
    const date = new Date(Date.UTC(1899, 11, 30) + Math.round(cell * 86_400_000));
    return validIsoDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }

  if (typeof cell !== "string") return null;
  const input = cell.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(input);
  if (iso) return validIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(input);
  if (local) return validIsoDate(Number(local[3]), Number(local[2]), Number(local[1]));
  return null;
}

function columnIndex(headers: string[], aliases: string[]): number {
  const normalizedHeaders = headers.map(normalizeHeader);
  for (const alias of aliases) {
    const index = normalizedHeaders.indexOf(alias);
    if (index >= 0) return index;
  }
  return -1;
}

function isBlankRow(row: unknown[]): boolean {
  return row.every((value) => textValue(value) === "");
}

function headerMapping(row: unknown[]) {
  const headers = row.map(textValue);
  const isin = columnIndex(headers, ["isin"]);
  const name = columnIndex(headers, ["scrip name", "symbol", "security name", "instrument"]);
  const units = columnIndex(headers, ["current qty", "units qty", "quantity", "qty", "units"]);
  const price = columnIndex(headers, ["rate", "market price", "last price", "ltp"]);

  if (isin < 0 || name < 0 || units < 0 || price < 0) return null;
  return {
    headers,
    isin,
    name,
    units,
    price,
    date: columnIndex(headers, ["value date", "snapshot date", "as of date", "as of", "date"]),
    value: columnIndex(headers, ["valuation", "market value"]),
  };
}

export function parseBrokerHoldingsRows(
  rows: unknown[][],
  fallbackDate: string,
): BrokerHoldingCandidate[] {
  const headerIndex = rows
    .slice(0, HEADER_SEARCH_ROWS)
    .findIndex((row) => headerMapping(row) !== null);
  if (headerIndex < 0) {
    throw new Error(
      "This workbook is not a supported holdings export. Expected ISIN, security name, quantity, and market price columns.",
    );
  }

  const mapping = headerMapping(rows[headerIndex]);
  if (!mapping) throw new Error("Could not read the holdings column headers.");

  const candidates: BrokerHoldingCandidate[] = [];
  const seenIsins = new Set<string>();

  for (let rowIndex = headerIndex + 1; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex] ?? [];
    if (isBlankRow(row)) continue;

    const name = textValue(row[mapping.name]);
    const isin = textValue(row[mapping.isin]).toUpperCase();
    const units = numberValue(row[mapping.units]);
    const rawPrice = numberValue(row[mapping.price]);
    const price = rawPrice !== null && rawPrice > 0 ? rawPrice : null;

    if (!ISIN_PATTERN.test(isin)) {
      if (/total/i.test(name)) continue;
      if (units === null && price === null) continue;
      throw new Error(`Row ${rowIndex + 1}: expected a valid 12-character ISIN.`);
    }

    if (!name) throw new Error(`Row ${rowIndex + 1}: security name is missing.`);
    if (units === null || units < 0) {
      throw new Error(`Row ${rowIndex + 1}: quantity must be a non-negative number.`);
    }
    if (units === 0) continue;
    if (rawPrice !== null && rawPrice < 0) {
      throw new Error(`Row ${rowIndex + 1}: market price cannot be negative.`);
    }
    if (units * 1_000_000 > Number.MAX_SAFE_INTEGER) {
      throw new Error(`Row ${rowIndex + 1}: quantity is too large to import safely.`);
    }
    if (seenIsins.has(isin)) {
      throw new Error(`Row ${rowIndex + 1}: duplicate ISIN ${isin} in the workbook.`);
    }

    const date =
      (mapping.date >= 0 ? dateValue(row[mapping.date]) : null) ?? dateValue(fallbackDate);
    if (!date) throw new Error(`Row ${rowIndex + 1}: a valid snapshot date is required.`);

    let reportedValue: number | null = null;
    if (mapping.value >= 0) {
      reportedValue = numberValue(row[mapping.value]);
      if (reportedValue !== null && reportedValue < 0) {
        throw new Error(`Row ${rowIndex + 1}: reported market value is invalid.`);
      }
    }
    if (price !== null && reportedValue !== null && Math.abs(units * price - reportedValue) > 1) {
      throw new Error(
        `Row ${rowIndex + 1}: quantity × market price does not match the reported market value.`,
      );
    }

    seenIsins.add(isin);
    candidates.push({ isin, name, units, price, date, reportedValue });
    if (candidates.length > MAX_HOLDINGS) {
      throw new Error(`This workbook exceeds the ${MAX_HOLDINGS.toLocaleString()}-holding limit.`);
    }
  }

  if (candidates.length === 0) {
    throw new Error("No non-zero holdings were found in this workbook.");
  }
  return candidates;
}

export async function readBrokerHoldingsWorkbook(
  data: ArrayBuffer,
  fallbackDate: string,
): Promise<BrokerHoldingCandidate[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(data);

  for (const worksheet of workbook.worksheets) {
    const rows: unknown[][] = [];
    worksheet.eachRow({ includeEmpty: true }, (row) => {
      rows[row.number - 1] = Array.isArray(row.values) ? row.values.slice(1) : [];
    });

    try {
      return parseBrokerHoldingsRows(rows, fallbackDate);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("This workbook is not a supported")) {
        continue;
      }
      throw error;
    }
  }

  throw new Error(
    "This workbook is not a supported holdings export. Expected ISIN, security name, quantity, and market price columns.",
  );
}
