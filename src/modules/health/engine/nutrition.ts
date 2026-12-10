import type { Sex } from "../gym-types";

/**
 * Calorie, macro and weight-range maths for the gym calculators. Pure and
 * client-safe. Heights in cm, masses in kg, energy in kcal.
 */

const round1 = (n: number) => Math.round(n * 10) / 10;
const positive = (n: number | null | undefined): n is number =>
  typeof n === "number" && Number.isFinite(n) && n > 0;

export const ACTIVITY_LEVELS = [
  { id: "sedentary", label: "Sedentary (desk job, little exercise)", factor: 1.2 },
  { id: "light", label: "Light (1–3 sessions a week)", factor: 1.375 },
  { id: "moderate", label: "Moderate (3–5 sessions a week)", factor: 1.55 },
  { id: "very", label: "Very active (6–7 sessions a week)", factor: 1.725 },
  { id: "extra", label: "Extra active (hard training plus a physical job)", factor: 1.9 },
] as const;
export type ActivityLevelId = (typeof ACTIVITY_LEVELS)[number]["id"];

export const GOALS = [
  { id: "lose", label: "Lose fat (−20%)", adjust: -0.2 },
  { id: "maintain", label: "Maintain", adjust: 0 },
  { id: "gain", label: "Build muscle (+10%)", adjust: 0.1 },
] as const;
export type GoalId = (typeof GOALS)[number]["id"];

/** Mifflin–St Jeor basal metabolic rate, kcal/day (rounded). Null on missing input. */
export function bmr(input: {
  sex: Sex;
  weightKg: number | null;
  heightCm: number | null;
  age: number | null;
}): number | null {
  const { sex, weightKg, heightCm, age } = input;
  if (!positive(weightKg) || !positive(heightCm) || !positive(age)) return null;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(base + (sex === "male" ? 5 : -161));
}

/** Katch–McArdle BMR from lean mass: 370 + 21.6 × lean kg. Null unless 0 < body fat < 100. */
export function katchMcArdle(weightKg: number | null, bodyFatPct: number | null): number | null {
  if (!positive(weightKg) || !positive(bodyFatPct) || bodyFatPct >= 100) return null;
  return Math.round(370 + 21.6 * weightKg * (1 - bodyFatPct / 100));
}

/** Total daily energy expenditure: BMR × activity factor, rounded. */
export function tdee(bmrKcal: number, factor: number): number {
  return Math.round(bmrKcal * factor);
}

export interface MacroSplit {
  proteinG: number;
  fatG: number;
  carbsG: number;
}

/**
 * Protein at 1.8 g/kg body weight, fat at 25 % of calories, carbohydrate the
 * remainder (4/4/9 kcal per gram). Carbs never go below zero. Whole grams.
 */
export function macroSplit(calories: number, weightKg: number): MacroSplit | null {
  if (!positive(calories) || !positive(weightKg)) return null;
  const protein = 1.8 * weightKg;
  const fat = (calories * 0.25) / 9;
  const carbs = Math.max(0, (calories - protein * 4 - fat * 9) / 4);
  return { proteinG: Math.round(protein), fatG: Math.round(fat), carbsG: Math.round(carbs) };
}

export interface IdealWeights {
  devine: number;
  robinson: number;
  miller: number;
  hamwi: number;
}

/**
 * Classic ideal-body-weight formulas on inches over 5 ft (never negative),
 * kg to 0.1. Devine M 50 + 2.3 / F 45.5 + 2.3; Robinson M 52 + 1.9 / F 49 + 1.7;
 * Miller M 56.2 + 1.41 / F 53.1 + 1.36; Hamwi M 48 + 2.7 / F 45.4 + 2.2.
 */
export function idealWeights(sex: Sex, heightCm: number | null): IdealWeights | null {
  if (!positive(heightCm)) return null;
  const over = Math.max(0, heightCm / 2.54 - 60);
  const m = sex === "male";
  return {
    devine: round1((m ? 50 : 45.5) + 2.3 * over),
    robinson: round1((m ? 52 : 49) + (m ? 1.9 : 1.7) * over),
    miller: round1((m ? 56.2 : 53.1) + (m ? 1.41 : 1.36) * over),
    hamwi: round1((m ? 48 : 45.4) + (m ? 2.7 : 2.2) * over),
  };
}

/** Weights for BMI 18.5–24.9 at this height, kg to 0.1. */
export function healthyWeightRange(
  heightCm: number | null,
): { minKg: number; maxKg: number } | null {
  if (!positive(heightCm)) return null;
  const m2 = (heightCm / 100) ** 2;
  return { minKg: round1(18.5 * m2), maxKg: round1(24.9 * m2) };
}
