"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import {
  CONCRETE_GRADES,
  computeConcrete,
  toFeet,
  type ConcreteGradeId,
  type LengthUnit,
  type ThicknessUnit,
} from "@/modules/house/contracts";
import { CalcCard, FIELD_GRID, NumberField, Result, Results, fmt, num } from "../calc-ui";

export function ConcreteCalculator() {
  const [unit, setUnit] = useState<LengthUnit>("ft");
  const [length, setLength] = useState("10");
  const [width, setWidth] = useState("10");
  const [thickness, setThickness] = useState("150");
  const [thicknessUnit, setThicknessUnit] = useState<ThicknessUnit>("mm");
  const [grade, setGrade] = useState<ConcreteGradeId>("M20");

  const l = num(length);
  const w = num(width);
  const result = computeConcrete({
    lengthFt: l === null ? null : toFeet(l, unit),
    widthFt: w === null ? null : toFeet(w, unit),
    thickness: num(thickness),
    thicknessUnit,
    grade,
  });

  return (
    <CalcCard
      title="Concrete slab or footing"
      description="Volume and the cement, sand and aggregate for a nominal mix."
    >
      <div className={FIELD_GRID}>
        <FormField label="Length and width units" htmlFor="concUnit">
          <NativeSelect
            id="concUnit"
            value={unit}
            onChange={(e) => setUnit(e.target.value as LengthUnit)}
          >
            <option value="ft">Feet</option>
            <option value="m">Metres</option>
          </NativeSelect>
        </FormField>
        <FormField label="Grade (cement : sand : aggregate)" htmlFor="concGrade">
          <NativeSelect
            id="concGrade"
            value={grade}
            onChange={(e) => setGrade(e.target.value as ConcreteGradeId)}
          >
            {CONCRETE_GRADES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <NumberField
          label={`Length (${unit})`}
          id="concLength"
          value={length}
          onChange={setLength}
        />
        <NumberField label={`Width (${unit})`} id="concWidth" value={width} onChange={setWidth} />
        <NumberField
          label="Thickness"
          id="concThickness"
          value={thickness}
          onChange={setThickness}
        />
        <FormField label="Thickness unit" htmlFor="concThicknessUnit">
          <NativeSelect
            id="concThicknessUnit"
            value={thicknessUnit}
            onChange={(e) => setThicknessUnit(e.target.value as ThicknessUnit)}
          >
            <option value="mm">Millimetres</option>
            <option value="in">Inches</option>
            <option value="ft">Feet</option>
            <option value="m">Metres</option>
          </NativeSelect>
        </FormField>
      </div>
      {result ? (
        <Results>
          <Result
            label="Volume"
            value={`${fmt(result.volumeM3, "m³", 3)} (${fmt(result.volumeCuFt, "cu ft", 1)})`}
          />
          <Result
            label="Cement (50 kg bags)"
            value={`${fmt(Math.ceil(result.cementBags), "bags", 0)} (${fmt(result.cementKg, "kg", 0)})`}
          />
          <Result
            label="Sand"
            value={`${fmt(result.sandM3, "m³", 3)} (about ${fmt(result.sandTonnes, "t", 2)})`}
          />
          <Result
            label="Aggregate"
            value={`${fmt(result.aggregateM3, "m³", 3)} (about ${fmt(result.aggregateTonnes, "t", 2)})`}
          />
        </Results>
      ) : (
        <p className="text-sm text-muted-foreground">
          Enter the length, width and thickness to see the estimate.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Estimate only. Dry volume = wet volume x 1.54; each material is its share of the mix ratio;
        one 50 kg cement bag = 0.035 m³; sand about 1.6 t/m³, aggregate about 1.5 t/m³. Add extra
        for spillage and uneven ground, and follow your engineer for structural work.
      </p>
    </CalcCard>
  );
}
