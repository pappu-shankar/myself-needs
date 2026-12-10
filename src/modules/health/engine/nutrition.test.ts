import { describe, expect, it } from "vitest";
import { bmr, healthyWeightRange, idealWeights, katchMcArdle, macroSplit, tdee } from "./nutrition";

describe("bmr", () => {
  it("matches Mifflin–St Jeor for a man and a woman", () => {
    expect(bmr({ sex: "male", weightKg: 80, heightCm: 180, age: 30 })).toBe(1780);
    expect(bmr({ sex: "female", weightKg: 60, heightCm: 165, age: 30 })).toBe(1320);
  });
  it("is null on missing input", () => {
    expect(bmr({ sex: "male", weightKg: null, heightCm: 180, age: 30 })).toBeNull();
    expect(bmr({ sex: "male", weightKg: 80, heightCm: 180, age: 0 })).toBeNull();
  });
});

describe("katchMcArdle / tdee", () => {
  it("uses lean mass", () => {
    expect(katchMcArdle(80, 20)).toBe(Math.round(370 + 21.6 * 64));
    expect(katchMcArdle(80, null)).toBeNull();
    expect(katchMcArdle(80, 100)).toBeNull();
  });
  it("multiplies by the activity factor", () => {
    expect(tdee(1780, 1.55)).toBe(2759);
  });
});

describe("macroSplit", () => {
  it("gives 1.8 g/kg protein, 25% fat, the rest carbs", () => {
    expect(macroSplit(2500, 80)).toEqual({ proteinG: 144, fatG: 69, carbsG: 325 });
  });
  it("never returns negative carbs", () => {
    expect(macroSplit(800, 120)?.carbsG).toBe(0);
    expect(macroSplit(0, 80)).toBeNull();
  });
});

describe("idealWeights", () => {
  it("gives Devine 75.0 kg for a 180 cm man", () => {
    const w = idealWeights("male", 180);
    expect(w?.devine).toBe(75);
    expect(w?.robinson).toBe(72.6);
    expect(w?.miller).toBe(71.5);
    expect(w?.hamwi).toBe(77.3);
  });
  it("differs for women and is null without a height", () => {
    expect(idealWeights("female", 165)?.devine).toBe(56.9);
    expect(idealWeights("female", null)).toBeNull();
  });
});

describe("healthyWeightRange", () => {
  it("spans BMI 18.5 to 24.9", () => {
    expect(healthyWeightRange(180)).toEqual({ minKg: 59.9, maxKg: 80.7 });
    expect(healthyWeightRange(0)).toBeNull();
  });
});
