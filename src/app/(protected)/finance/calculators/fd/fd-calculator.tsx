"use client";

import { useState } from "react";
import { toMinor } from "@/lib/format";
import { computeFdMaturity, toRateBps, type FdCompounding } from "@/modules/finance/contracts";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import {
  CALCULATOR_CURRENCY,
  CalculatorCard,
  NumberField,
  Stat,
  money,
} from "../_components/calculator-fields";

const COMPOUNDING: ReadonlyArray<{ value: FdCompounding; label: string }> = [
  { value: 12, label: "Monthly" },
  { value: 4, label: "Quarterly" },
  { value: 2, label: "Half-yearly" },
  { value: 1, label: "Yearly" },
  { value: 0, label: "At maturity (simple interest)" },
];

export function FdCalculator() {
  const [principal, setPrincipal] = useState(500000);
  const [annualRate, setAnnualRate] = useState(7);
  const [years, setYears] = useState(5);
  const [months, setMonths] = useState(0);
  const [compounding, setCompounding] = useState<FdCompounding>(4);

  const result = computeFdMaturity(
    toMinor(principal, CALCULATOR_CURRENCY),
    toRateBps(annualRate),
    Math.round(years) * 12 + Math.round(months),
    compounding,
  );

  return (
    <CalculatorCard
      title="Fixed deposit"
      description="What a fixed deposit pays at maturity for the rate, tenure and compounding you choose."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <NumberField
          label="Principal"
          id="fdPrincipal"
          value={principal}
          onChange={setPrincipal}
          max={100_000_000_000}
        />
        <NumberField
          label="Annual interest rate %"
          id="fdRate"
          value={annualRate}
          onChange={setAnnualRate}
          max={100}
        />
        <NumberField
          label="Tenure (years)"
          id="fdYears"
          value={years}
          onChange={setYears}
          max={50}
        />
        <NumberField
          label="Tenure (extra months)"
          id="fdMonths"
          value={months}
          onChange={setMonths}
          max={11}
        />
        <FormField label="Compounding" htmlFor="fdCompounding">
          <NativeSelect
            value={compounding}
            onChange={(e) => setCompounding(Number(e.target.value) as FdCompounding)}
          >
            {COMPOUNDING.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Stat label="Maturity value" value={money(result.maturityMinor)} />
        <Stat label="Interest earned" value={money(result.interestMinor)} />
      </div>
    </CalculatorCard>
  );
}
