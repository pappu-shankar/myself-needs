"use client";

import { useState } from "react";
import { toMinor } from "@/lib/format";
import { computeRdMaturity, toRateBps } from "@/modules/finance/contracts";
import {
  CALCULATOR_CURRENCY,
  CalculatorCard,
  FIELD_GRID,
  NumberField,
  Stat,
  money,
} from "../_components/calculator-fields";

export function RdCalculator() {
  const [deposit, setDeposit] = useState(10000);
  const [annualRate, setAnnualRate] = useState(6.5);
  const [months, setMonths] = useState(36);

  const result = computeRdMaturity(
    toMinor(deposit, CALCULATOR_CURRENCY),
    toRateBps(annualRate),
    Math.round(months),
  );

  return (
    <CalculatorCard
      title="Recurring deposit"
      description="A fixed deposit made every month. Interest is compounded quarterly, as Indian banks do."
    >
      <div className={FIELD_GRID}>
        <NumberField
          label="Monthly deposit"
          id="rdDeposit"
          value={deposit}
          onChange={setDeposit}
          max={1_000_000_000}
        />
        <NumberField
          label="Annual interest rate %"
          id="rdRate"
          value={annualRate}
          onChange={setAnnualRate}
          max={100}
        />
        <NumberField label="Months" id="rdMonths" value={months} onChange={setMonths} max={600} />
      </div>
      <div className={FIELD_GRID}>
        <Stat label="Maturity value" value={money(result.maturityMinor)} />
        <Stat label="Total deposited" value={money(result.totalDepositedMinor)} />
        <Stat label="Interest earned" value={money(result.interestMinor)} />
      </div>
    </CalculatorCard>
  );
}
