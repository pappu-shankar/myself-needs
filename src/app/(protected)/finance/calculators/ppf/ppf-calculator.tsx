"use client";

import { useState } from "react";
import { toMinor } from "@/lib/format";
import { computePpfMaturity, toRateBps } from "@/modules/finance/contracts";
import {
  CALCULATOR_CURRENCY,
  CalculatorCard,
  FIELD_GRID,
  NumberField,
  Stat,
  money,
} from "../_components/calculator-fields";

const MIN_YEARS = 15;

export function PpfCalculator() {
  const [deposit, setDeposit] = useState(150000);
  const [annualRate, setAnnualRate] = useState(7.1);
  const [years, setYears] = useState(MIN_YEARS);

  // The scheme locks in for 15 years, so a shorter tenure is raised to 15.
  const result = computePpfMaturity(
    toMinor(deposit, CALCULATOR_CURRENCY),
    toRateBps(annualRate),
    Math.max(MIN_YEARS, Math.round(years)),
  );

  return (
    <CalculatorCard
      title="PPF"
      description="Public Provident Fund. Assumes one deposit at the start of each year and interest compounded annually."
    >
      <div className={FIELD_GRID}>
        <NumberField
          label="Yearly deposit"
          id="ppfDeposit"
          value={deposit}
          onChange={setDeposit}
          max={150000}
          hint="The yearly limit is 1,50,000."
        />
        <NumberField
          label="Interest rate %"
          id="ppfRate"
          value={annualRate}
          onChange={setAnnualRate}
          max={100}
          hint="The government revises this every quarter. Check the current rate."
        />
        <NumberField
          label="Years"
          id="ppfYears"
          value={years}
          onChange={setYears}
          min={MIN_YEARS}
          max={50}
          hint="Minimum 15 years."
        />
      </div>
      <div className={FIELD_GRID}>
        <Stat label="Maturity value" value={money(result.maturityMinor)} />
        <Stat label="Total invested" value={money(result.totalDepositedMinor)} />
        <Stat label="Interest earned" value={money(result.interestMinor)} />
      </div>
    </CalculatorCard>
  );
}
