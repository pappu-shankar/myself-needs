/** Interior paint estimate. Pure and client-safe. All dimensions in feet. */

export const TIN_SIZES_LITRES = [20, 10, 4, 1] as const;

export interface PaintInput {
  length: number | null;
  width: number | null;
  height: number | null;
  doors: number | null;
  windows: number | null;
  doorSqft: number | null;
  windowSqft: number | null;
  coats: number | null;
  coverageSqftPerLitre: number | null;
  includeCeiling: boolean;
}

export interface PaintResult {
  wallAreaSqft: number;
  ceilingAreaSqft: number;
  deductionsSqft: number;
  paintableSqft: number;
  litres: number;
  tins: { size: number; count: number }[];
  tinLitresTotal: number;
}

const positive = (n: number | null): n is number => n !== null && Number.isFinite(n) && n > 0;
const nonNeg = (n: number | null): number => (n !== null && Number.isFinite(n) && n > 0 ? n : 0);

/** Greedy fill from the biggest tin, so the total is the fewest tins that cover the litres. */
export function suggestTins(litres: number): { size: number; count: number }[] {
  let left = Math.ceil(Number(litres.toFixed(9)));
  const out: { size: number; count: number }[] = [];
  for (const size of TIN_SIZES_LITRES) {
    const count = Math.floor(left / size);
    if (count > 0) {
      out.push({ size, count });
      left -= count * size;
    }
  }
  return out;
}

export function computePaint(input: PaintInput): PaintResult | null {
  const { length, width, height, coverageSqftPerLitre } = input;
  if (!positive(length) || !positive(width) || !positive(height)) return null;
  if (!positive(coverageSqftPerLitre)) return null;
  const coats = positive(input.coats) ? input.coats : 1;
  const wallAreaSqft = 2 * (length + width) * height;
  const ceilingAreaSqft = input.includeCeiling ? length * width : 0;
  const deductionsSqft =
    nonNeg(input.doors) * nonNeg(input.doorSqft) + nonNeg(input.windows) * nonNeg(input.windowSqft);
  const paintableSqft = Math.max(0, wallAreaSqft - deductionsSqft) + ceilingAreaSqft;
  const litres = (paintableSqft * coats) / coverageSqftPerLitre;
  const tins = suggestTins(litres);
  const tinLitresTotal = tins.reduce((s, t) => s + t.size * t.count, 0);
  return {
    wallAreaSqft,
    ceilingAreaSqft,
    deductionsSqft,
    paintableSqft,
    litres,
    tins,
    tinLitresTotal,
  };
}
