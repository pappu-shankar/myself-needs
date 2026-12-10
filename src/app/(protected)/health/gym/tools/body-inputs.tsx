"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { SEXES, type Sex } from "@/modules/health/contracts";
import { parsePositive } from "./tool-utils";

const CM_PER_IN = 2.54;

export function SexField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: Sex;
  onChange: (sex: Sex) => void;
}) {
  return (
    <FormField label="Sex" htmlFor={id}>
      <NativeSelect value={value} onChange={(e) => onChange(e.target.value as Sex)}>
        {SEXES.map((s) => (
          <option key={s} value={s}>
            {s === "male" ? "Male" : "Female"}
          </option>
        ))}
      </NativeSelect>
    </FormField>
  );
}

/**
 * Height typed in cm, or in feet and inches. Returns the height in cm (null
 * while blank/invalid) and the fields to render.
 */
export function useHeightInput(id: string, initialCm = "175") {
  const [mode, setMode] = useState<"cm" | "ftin">("cm");
  const [cm, setCm] = useState(initialCm);
  const [ft, setFt] = useState("5");
  const [inch, setInch] = useState("9");

  let heightCm: number | null;
  if (mode === "cm") {
    heightCm = parsePositive(cm);
  } else {
    const f = parsePositive(ft);
    const i = inch.trim() === "" ? 0 : Number(inch);
    heightCm = f !== null && Number.isFinite(i) && i >= 0 ? (f * 12 + i) * CM_PER_IN : null;
  }

  const fields = (
    <>
      <FormField label="Height unit" htmlFor={`${id}Mode`}>
        <NativeSelect value={mode} onChange={(e) => setMode(e.target.value as "cm" | "ftin")}>
          <option value="cm">Centimetres</option>
          <option value="ftin">Feet and inches</option>
        </NativeSelect>
      </FormField>
      {mode === "cm" ? (
        <FormField label="Height (cm)" htmlFor={id}>
          <Input
            type="number"
            step="any"
            inputMode="decimal"
            value={cm}
            onChange={(e) => setCm(e.target.value)}
            className="tabular-nums"
          />
        </FormField>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Height (ft)" htmlFor={id}>
            <Input
              type="number"
              step="1"
              inputMode="numeric"
              value={ft}
              onChange={(e) => setFt(e.target.value)}
              className="tabular-nums"
            />
          </FormField>
          <FormField label="Height (in)" htmlFor={`${id}In`}>
            <Input
              type="number"
              step="any"
              inputMode="decimal"
              value={inch}
              onChange={(e) => setInch(e.target.value)}
              className="tabular-nums"
            />
          </FormField>
        </div>
      )}
    </>
  );
  return { heightCm, fields };
}

/** One labelled result tile. */
export function ResultTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="m-0 mt-1 text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
