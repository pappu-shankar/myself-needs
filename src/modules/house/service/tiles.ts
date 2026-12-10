/** Floor tile estimate. Pure and client-safe. Dimensions are in the chosen length unit. */

export type LengthUnit = "ft" | "m";

export const TILE_PRESETS = [
  { id: "2x2ft", label: "2 x 2 ft", widthFt: 2, lengthFt: 2 },
  { id: "2x4ft", label: "2 x 4 ft", widthFt: 2, lengthFt: 4 },
  { id: "600mm", label: "600 x 600 mm", widthFt: 0.6 / 0.3048, lengthFt: 0.6 / 0.3048 },
  { id: "800mm", label: "800 x 800 mm", widthFt: 0.8 / 0.3048, lengthFt: 0.8 / 0.3048 },
  { id: "300mm", label: "300 x 300 mm", widthFt: 0.3 / 0.3048, lengthFt: 0.3 / 0.3048 },
] as const;

export const SQFT_PER_SQM = 10.7639104167097;
export const FT_PER_M = 1 / 0.3048;

export function toFeet(value: number, unit: LengthUnit): number {
  return unit === "m" ? value * FT_PER_M : value;
}

export interface TileInput {
  roomLength: number | null;
  roomWidth: number | null;
  roomUnit: LengthUnit;
  /** Tile side lengths in feet. */
  tileLengthFt: number | null;
  tileWidthFt: number | null;
  wastagePercent: number | null;
  pricePerTile: number | null;
  tilesPerBox: number | null;
}

export interface TileResult {
  areaSqft: number;
  areaSqm: number;
  tilesExact: number;
  tilesNeeded: number;
  boxes: number | null;
  cost: number | null;
}

const positive = (n: number | null): n is number => n !== null && Number.isFinite(n) && n > 0;

export function computeTiles(input: TileInput): TileResult | null {
  const { roomLength, roomWidth, tileLengthFt, tileWidthFt } = input;
  if (!positive(roomLength) || !positive(roomWidth)) return null;
  if (!positive(tileLengthFt) || !positive(tileWidthFt)) return null;
  const areaSqft = toFeet(roomLength, input.roomUnit) * toFeet(roomWidth, input.roomUnit);
  const wastage =
    input.wastagePercent !== null && Number.isFinite(input.wastagePercent)
      ? Math.max(0, input.wastagePercent)
      : 0;
  const tilesExact = areaSqft / (tileLengthFt * tileWidthFt);
  // Guard float noise so an exact fit is not rounded up a whole tile.
  const tilesNeeded = Math.ceil(Number((tilesExact * (1 + wastage / 100)).toFixed(9)));
  const boxes = positive(input.tilesPerBox) ? Math.ceil(tilesNeeded / input.tilesPerBox) : null;
  const cost =
    input.pricePerTile !== null && Number.isFinite(input.pricePerTile) && input.pricePerTile >= 0
      ? tilesNeeded * input.pricePerTile
      : null;
  return { areaSqft, areaSqm: areaSqft / SQFT_PER_SQM, tilesExact, tilesNeeded, boxes, cost };
}
