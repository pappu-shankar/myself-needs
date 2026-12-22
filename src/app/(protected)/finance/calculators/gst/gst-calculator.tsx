"use client";

import { useState } from "react";
import { toMinor } from "@/lib/format";
import { computeGst, toRateBps } from "@/modules/finance/contracts";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import {
  CALCULATOR_CURRENCY,
  CalculatorCard,
  NumberField,
  Stat,
  money,
} from "../_components/calculator-fields";

const PRESETS = [5, 12, 18, 28];

export function GstCalculator() {
  const [amount, setAmount] = useState(10000);
  const [rate, setRate] = useState(18);
  const [mode, setMode] = useState<"add" | "remove">("add");

  const result = computeGst(toMinor(amount, CALCULATOR_CURRENCY), toRateBps(rate), mode);

  return (
    <CalculatorCard
      title="GST"
      description="Add GST to a price, or take it out of a price that already includes it."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Mode" htmlFor="gstMode">
          <NativeSelect value={mode} onChange={(e) => setMode(e.target.value as "add" | "remove")}>
            <option value="add">Add GST (amount is before GST)</option>
            <option value="remove">Remove GST (amount includes GST)</option>
          </NativeSelect>
        </FormField>
        <NumberField
          label={mode === "add" ? "Amount before GST" : "Amount including GST"}
          id="gstAmount"
          value={amount}
          onChange={setAmount}
          max={100_000_000_000}
        />
        <NumberField
          label="GST rate % (custom)"
          id="gstRate"
          value={rate}
          onChange={setRate}
          max={100}
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Common rates</span>
          <div role="group" aria-label="GST rate presets" className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <Button
                key={preset}
                type="button"
                size="sm"
                variant={rate === preset ? "default" : "outline"}
                aria-pressed={rate === preset}
                onClick={() => setRate(preset)}
              >
                {preset}%
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Stat label="Amount before GST" value={money(result.baseMinor)} />
        <Stat label="GST" value={money(result.gstMinor)} />
        <Stat label={`CGST (${rate / 2}%)`} value={money(result.cgstMinor)} />
        <Stat label={`SGST (${rate / 2}%)`} value={money(result.sgstMinor)} />
        <Stat label="Total including GST" value={money(result.totalMinor)} />
      </div>
    </CalculatorCard>
  );
}
