"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  bmi,
  bmiCategory,
  formatWeight,
  healthyWeightRange,
  type BmiCategory,
  type WeightUnit,
} from "@/modules/health/contracts";
import { ResultTile, useHeightInput } from "./body-inputs";
import { parsePositive, typedToKg } from "./tool-utils";

const CATEGORY_LABELS: Record<BmiCategory, string> = {
  underweight: "Underweight",
  normal: "Normal weight",
  overweight: "Overweight",
  obese: "Obese",
};

export function BmiCalculator({ unit }: { unit: WeightUnit }) {
  const [weight, setWeight] = useState(unit === "lb" ? "175" : "80");
  const { heightCm, fields } = useHeightInput("bmiHeight");

  const weightKg = typedToKg(parsePositive(weight), unit);
  const value = bmi(weightKg, heightCm);
  const range = healthyWeightRange(heightCm);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:max-w-md">
        <FormField label={`Weight (${unit})`} htmlFor="bmiWeight">
          <Input
            type="number"
            step="any"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="tabular-nums"
          />
        </FormField>
        {fields}
      </div>
      {value !== null ? (
        <div aria-live="polite" className="flex flex-col gap-3">
          <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ResultTile label="BMI" value={value.toFixed(1)} />
            <ResultTile label="WHO category" value={CATEGORY_LABELS[bmiCategory(value)]} />
            {range && (
              <ResultTile
                label="Healthy range (BMI 18.5–24.9)"
                value={`${formatWeight(range.minKg, unit)} – ${formatWeight(range.maxKg, unit)}`}
              />
            )}
          </dl>
          <p className="text-sm text-muted-foreground">
            BMI ignores muscle, so it often reads muscular lifters as overweight. The WHO also
            suggests lower cut-offs for Asian adults: 23 for overweight and 27.5 for obese.
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter your weight and height.</p>
      )}
    </div>
  );
}
