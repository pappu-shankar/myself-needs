"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  ACTIVITY_LEVELS,
  GOALS,
  bmr,
  katchMcArdle,
  macroSplit,
  tdee,
  type ActivityLevelId,
  type GoalId,
  type Sex,
  type WeightUnit,
} from "@/modules/health/contracts";
import { ResultTile, SexField, useHeightInput } from "./body-inputs";
import { parsePositive, typedToKg } from "./tool-utils";

const kcal = (n: number) => `${n.toLocaleString("en-US")} kcal`;

export function CaloriesCalculator({ unit }: { unit: WeightUnit }) {
  const [age, setAge] = useState("30");
  const [sex, setSex] = useState<Sex>("male");
  const { heightCm, fields } = useHeightInput("calHeight");
  const [weight, setWeight] = useState(unit === "lb" ? "175" : "80");
  const [activity, setActivity] = useState<ActivityLevelId>("moderate");
  const [goal, setGoal] = useState<GoalId>("maintain");
  const [bodyFat, setBodyFat] = useState("");

  const weightKg = typedToKg(parsePositive(weight), unit);
  const ageYears = parsePositive(age);
  const mifflin = bmr({ sex, weightKg, heightCm, age: ageYears });
  const katch = katchMcArdle(weightKg, parsePositive(bodyFat));
  const base = katch ?? mifflin;
  const factor = ACTIVITY_LEVELS.find((a) => a.id === activity)?.factor ?? 1.2;
  const adjust = GOALS.find((g) => g.id === goal)?.adjust ?? 0;
  const maintenance = base !== null ? tdee(base, factor) : null;
  const target = maintenance !== null ? Math.round(maintenance * (1 + adjust)) : null;
  const macros = target !== null && weightKg !== null ? macroSplit(target, weightKg) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:max-w-md">
        <FormField label="Age (years)" htmlFor="calAge">
          <Input
            type="number"
            step="1"
            inputMode="numeric"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="tabular-nums"
          />
        </FormField>
        <SexField id="calSex" value={sex} onChange={setSex} />
        {fields}
        <FormField label={`Weight (${unit})`} htmlFor="calWeight">
          <Input
            type="number"
            step="any"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="tabular-nums"
          />
        </FormField>
        <FormField
          label="Body fat % (optional)"
          htmlFor="calBodyFat"
          hint="With a body-fat figure the Katch-McArdle formula is used instead."
        >
          <Input
            type="number"
            step="any"
            inputMode="decimal"
            value={bodyFat}
            onChange={(e) => setBodyFat(e.target.value)}
            className="tabular-nums"
          />
        </FormField>
        <FormField label="Activity level" htmlFor="calActivity">
          <NativeSelect
            value={activity}
            onChange={(e) => setActivity(e.target.value as ActivityLevelId)}
          >
            {ACTIVITY_LEVELS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Goal" htmlFor="calGoal">
          <NativeSelect value={goal} onChange={(e) => setGoal(e.target.value as GoalId)}>
            {GOALS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      {base !== null && maintenance !== null && target !== null ? (
        <div aria-live="polite" className="flex flex-col gap-3">
          <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ResultTile
              label={katch !== null ? "BMR (Katch-McArdle)" : "BMR (Mifflin-St Jeor)"}
              value={kcal(base)}
            />
            <ResultTile label="TDEE (maintenance)" value={kcal(maintenance)} />
            <ResultTile label="Target calories" value={kcal(target)} />
          </dl>
          {macros && (
            <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <ResultTile label="Protein" value={`${macros.proteinG} g`} />
              <ResultTile label="Fat" value={`${macros.fatG} g`} />
              <ResultTile label="Carbs" value={`${macros.carbsG} g`} />
            </dl>
          )}
          <p className="text-sm text-muted-foreground">
            Protein is 1.8 g per kg of body weight, fat is 25% of calories and carbs fill the rest
            (4 / 9 / 4 kcal per gram of protein / fat / carbs). Treat these as a starting point and
            adjust from your weight trend after a few weeks.
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter your age, height and weight.</p>
      )}
    </div>
  );
}
