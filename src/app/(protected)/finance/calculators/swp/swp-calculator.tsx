"use client";

import { useState } from "react";
import { toMinor } from "@/lib/format";
import { computeSwp, toRateBps } from "@/modules/finance/contracts";
import {
  CALCULATOR_CURRENCY,
  CalculatorCard,
  FIELD_GRID,
  NumberField,
  Stat,
  money,
} from "../_components/calculator-fields";

export function SwpCalculator() {
  const [corpus, setCorpus] = useState(5000000);
  const [withdrawal, setWithdrawal] = useState(30000);
  const [annualRate, setAnnualRate] = useState(8);
  const [years, setYears] = useState(15);

  const result = computeSwp(
    toMinor(corpus, CALCULATOR_CURRENCY),
    toMinor(withdrawal, CALCULATOR_CURRENCY),
    toRateBps(annualRate),
    years,
  );
  const depleted = result.depletedInMonth;

  return (
    <CalculatorCard
      title="SWP"
      description="Systematic withdrawal plan: a fixed amount taken out every month from an invested corpus. Interest is added monthly and the withdrawal is taken at month end."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <NumberField
          label="Starting corpus"
          id="swpCorpus"
          value={corpus}
          onChange={setCorpus}
          max={100_000_000_000}
        />
        <NumberField
          label="Monthly withdrawal"
          id="swpWithdrawal"
          value={withdrawal}
          onChange={setWithdrawal}
          max={1_000_000_000}
        />
        <NumberField
          label="Expected annual rate %"
          id="swpRate"
          value={annualRate}
          onChange={setAnnualRate}
          max={100}
        />
        <NumberField label="Years" id="swpYears" value={years} onChange={setYears} max={60} />
      </div>
      <div className={FIELD_GRID}>
        <Stat label="Remaining corpus" value={money(result.remainingMinor)} />
        <Stat label="Total withdrawn" value={money(result.totalWithdrawnMinor)} />
        <Stat
          label="Corpus lasts"
          value={depleted === null ? "Through the whole tenure" : `Runs out in month ${depleted}`}
        />
      </div>
    </CalculatorCard>
  );
}
