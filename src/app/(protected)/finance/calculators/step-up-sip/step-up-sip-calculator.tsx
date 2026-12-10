"use client";

import { useState } from "react";
import { toMinor } from "@/lib/format";
import { computeStepUpSipFutureValue, toRateBps } from "@/modules/finance/contracts";
import {
  CALCULATOR_CURRENCY,
  CalculatorCard,
  FIELD_GRID,
  NumberField,
  Stat,
  money,
} from "../_components/calculator-fields";

export function StepUpSipCalculator() {
  const [monthlyAmount, setMonthlyAmount] = useState(10000);
  const [stepUp, setStepUp] = useState(10);
  const [annualRate, setAnnualRate] = useState(12);
  const [years, setYears] = useState(10);

  const result = computeStepUpSipFutureValue(
    toMinor(monthlyAmount, CALCULATOR_CURRENCY),
    toRateBps(stepUp),
    toRateBps(annualRate),
    years,
  );

  return (
    <CalculatorCard
      title="Step-up SIP"
      description="A monthly investment that you raise by a fixed percentage once every year."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <NumberField
          label="Monthly amount"
          id="stepUpMonthly"
          value={monthlyAmount}
          onChange={setMonthlyAmount}
          max={100_000_000}
        />
        <NumberField
          label="Annual step-up %"
          id="stepUpPercent"
          value={stepUp}
          onChange={setStepUp}
          max={100}
        />
        <NumberField
          label="Expected annual rate %"
          id="stepUpRate"
          value={annualRate}
          onChange={setAnnualRate}
          max={100}
        />
        <NumberField label="Years" id="stepUpYears" value={years} onChange={setYears} max={60} />
      </div>
      <div className={FIELD_GRID}>
        <Stat label="Future value" value={money(result.futureValueMinor)} />
        <Stat label="Total invested" value={money(result.totalInvestedMinor)} />
        <Stat label="Total gain" value={money(result.totalGainMinor)} />
      </div>
    </CalculatorCard>
  );
}
