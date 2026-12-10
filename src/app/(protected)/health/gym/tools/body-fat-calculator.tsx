"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  bodyFatCategory,
  formatWeight,
  navyBodyFat,
  type BodyFatCategory,
  type Sex,
  type WeightUnit,
} from "@/modules/health/contracts";
import { ResultTile, SexField, useHeightInput } from "./body-inputs";
import { parsePositive, typedToKg } from "./tool-utils";

const CATEGORY_LABELS: Record<BodyFatCategory, string> = {
  essential: "Essential fat",
  athletes: "Athletic",
  fitness: "Fit",
  average: "Average",
  obese: "Obese",
};

function CmInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <FormField label={label} htmlFor={id}>
      <Input
        type="number"
        step="any"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="tabular-nums"
      />
    </FormField>
  );
}

export function BodyFatCalculator({ unit }: { unit: WeightUnit }) {
  const [sex, setSex] = useState<Sex>("male");
  const { heightCm, fields } = useHeightInput("bfHeight");
  const [weight, setWeight] = useState(unit === "lb" ? "175" : "80");
  const [neck, setNeck] = useState("38");
  const [waist, setWaist] = useState("85");
  const [hips, setHips] = useState("95");

  const pct = navyBodyFat({
    sex,
    heightCm,
    neckCm: parsePositive(neck),
    waistCm: parsePositive(waist),
    hipsCm: parsePositive(hips),
  });
  const weightKg = typedToKg(parsePositive(weight), unit);
  const fatKg = pct !== null && weightKg !== null ? (weightKg * pct) / 100 : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:max-w-md">
        <SexField id="bfSex" value={sex} onChange={setSex} />
        {fields}
        <CmInput id="bfNeck" label="Neck (cm)" value={neck} onChange={setNeck} />
        <CmInput
          id="bfWaist"
          label={sex === "male" ? "Waist at the navel (cm)" : "Waist, narrowest point (cm)"}
          value={waist}
          onChange={setWaist}
        />
        {sex === "female" && (
          <CmInput id="bfHips" label="Hips, widest point (cm)" value={hips} onChange={setHips} />
        )}
        <FormField label={`Body weight (${unit}, optional)`} htmlFor="bfWeight">
          <Input
            type="number"
            step="any"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="tabular-nums"
          />
        </FormField>
      </div>
      {pct !== null ? (
        <div aria-live="polite" className="flex flex-col gap-3">
          <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ResultTile label="Body fat" value={`${pct.toFixed(1)}%`} />
            <ResultTile label="Category (ACE)" value={CATEGORY_LABELS[bodyFatCategory(sex, pct)]} />
            {fatKg !== null && weightKg !== null && (
              <>
                <ResultTile label="Fat mass" value={formatWeight(fatKg, unit)} />
                <ResultTile label="Lean mass" value={formatWeight(weightKg - fatKg, unit)} />
              </>
            )}
          </dl>
          <p className="text-sm text-muted-foreground">
            The US Navy tape method is accurate to a few percentage points at best.
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Enter height, neck and waist{sex === "female" ? " and hips" : ""}. The waist must be
          larger than the neck.
        </p>
      )}
    </div>
  );
}
