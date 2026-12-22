/** Land and plot area conversion. Pure and client-safe; every factor is square feet per unit. */

export const AREA_UNITS = [
  { id: "acre", label: "Acre", sqft: 43560 },
  { id: "cent", label: "Cent", sqft: 435.6 },
  { id: "guntha", label: "Guntha", sqft: 1089 },
  { id: "ground", label: "Ground (Tamil Nadu)", sqft: 2400 },
  { id: "sqyard", label: "Square yard (gaj)", sqft: 9 },
  { id: "sqm", label: "Square metre", sqft: 10.7639104167097 },
  { id: "hectare", label: "Hectare", sqft: 107639.104167097 },
  { id: "ankanam", label: "Ankanam", sqft: 72 },
  { id: "kuncham", label: "Kuncham", sqft: 4356 },
  { id: "sqft", label: "Square foot", sqft: 1 },
] as const;

export type AreaUnitId = (typeof AREA_UNITS)[number]["id"];

/** Converts to every unit, or null when the value is blank, negative or not finite. */
export function convertArea(
  value: number | null,
  from: AreaUnitId,
): Record<AreaUnitId, number> | null {
  if (value === null || !Number.isFinite(value) || value < 0) return null;
  const unit = AREA_UNITS.find((u) => u.id === from);
  if (!unit) return null;
  const sqft = value * unit.sqft;
  const out = {} as Record<AreaUnitId, number>;
  for (const u of AREA_UNITS) out[u.id] = sqft / u.sqft;
  return out;
}

/** Converts a user-typed bigha size (it varies by state) to square feet. */
export function bighaToSqft(bigha: number | null, sqftPerBigha: number | null): number | null {
  if (bigha === null || sqftPerBigha === null) return null;
  if (!Number.isFinite(bigha) || !Number.isFinite(sqftPerBigha)) return null;
  if (bigha < 0 || sqftPerBigha <= 0) return null;
  return bigha * sqftPerBigha;
}

/** Up to 4 decimals, no trailing zeros, thousands separators; "" for non-finite. */
export function formatNumber(n: number | null | undefined, maxDecimals = 4): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "";
  const rounded = Number(n.toFixed(maxDecimals));
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: maxDecimals }).format(
    Object.is(rounded, -0) ? 0 : rounded,
  );
}

/** Parses a typed number; blank or invalid gives null. */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(/,/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
