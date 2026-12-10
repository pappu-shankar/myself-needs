/** Concrete volume and material estimate (nominal mixes). Pure and client-safe. */

export const CONCRETE_GRADES = [
  { id: "M10", label: "M10 (1:3:6)", cement: 1, sand: 3, aggregate: 6 },
  { id: "M15", label: "M15 (1:2:4)", cement: 1, sand: 2, aggregate: 4 },
  { id: "M20", label: "M20 (1:1.5:3)", cement: 1, sand: 1.5, aggregate: 3 },
  { id: "M25", label: "M25 (1:1:2)", cement: 1, sand: 1, aggregate: 2 },
] as const;

export type ConcreteGradeId = (typeof CONCRETE_GRADES)[number]["id"];

export const DRY_VOLUME_FACTOR = 1.54;
export const CEMENT_BAG_M3 = 0.035;
export const CEMENT_BAG_KG = 50;
export const SAND_T_PER_M3 = 1.6;
export const AGGREGATE_T_PER_M3 = 1.5;
export const CUFT_PER_M3 = 35.3146667215;
const M_PER_FT = 0.3048;
const M_PER_INCH = 0.0254;

export type ThicknessUnit = "mm" | "in" | "ft" | "m";

export interface ConcreteInput {
  /** Length and width in feet. */
  lengthFt: number | null;
  widthFt: number | null;
  thickness: number | null;
  thicknessUnit: ThicknessUnit;
  grade: ConcreteGradeId;
}

export interface ConcreteResult {
  volumeM3: number;
  volumeCuFt: number;
  dryVolumeM3: number;
  cementBags: number;
  cementKg: number;
  sandM3: number;
  sandTonnes: number;
  aggregateM3: number;
  aggregateTonnes: number;
}

const positive = (n: number | null): n is number => n !== null && Number.isFinite(n) && n > 0;

export function thicknessToMetres(value: number, unit: ThicknessUnit): number {
  switch (unit) {
    case "mm":
      return value / 1000;
    case "in":
      return value * M_PER_INCH;
    case "ft":
      return value * M_PER_FT;
    default:
      return value;
  }
}

export function computeConcrete(input: ConcreteInput): ConcreteResult | null {
  const { lengthFt, widthFt, thickness } = input;
  if (!positive(lengthFt) || !positive(widthFt) || !positive(thickness)) return null;
  const grade = CONCRETE_GRADES.find((g) => g.id === input.grade);
  if (!grade) return null;
  const volumeM3 =
    lengthFt * M_PER_FT * widthFt * M_PER_FT * thicknessToMetres(thickness, input.thicknessUnit);
  const dryVolumeM3 = volumeM3 * DRY_VOLUME_FACTOR;
  const parts = grade.cement + grade.sand + grade.aggregate;
  const cementM3 = (dryVolumeM3 * grade.cement) / parts;
  const sandM3 = (dryVolumeM3 * grade.sand) / parts;
  const aggregateM3 = (dryVolumeM3 * grade.aggregate) / parts;
  const cementBags = cementM3 / CEMENT_BAG_M3;
  return {
    volumeM3,
    volumeCuFt: volumeM3 * CUFT_PER_M3,
    dryVolumeM3,
    cementBags,
    cementKg: cementBags * CEMENT_BAG_KG,
    sandM3,
    sandTonnes: sandM3 * SAND_T_PER_M3,
    aggregateM3,
    aggregateTonnes: aggregateM3 * AGGREGATE_T_PER_M3,
  };
}
