"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import {
  AREA_UNITS,
  bighaToSqft,
  convertArea,
  formatNumber,
  type AreaUnitId,
} from "@/modules/house/contracts";
import { CalcCard, FIELD_GRID, NumberField, Result, Results, fmt, num } from "../calc-ui";

export function AreaConverter() {
  const [value, setValue] = useState("1");
  const [unit, setUnit] = useState<AreaUnitId>("acre");
  const [bigha, setBigha] = useState("");
  const [sqftPerBigha, setSqftPerBigha] = useState("");

  const converted = convertArea(num(value), unit);
  const bighaSqft = bighaToSqft(num(bigha), num(sqftPerBigha));
  const bighaConverted = convertArea(bighaSqft, "sqft");

  return (
    <div className="flex flex-col gap-6">
      <CalcCard
        title="Land and plot area"
        description="Type a value in any unit and every other unit updates. For example, 1 acre is 100 cents."
      >
        <div className={FIELD_GRID}>
          <NumberField label="Value" id="areaValue" value={value} onChange={setValue} />
          <FormField label="Unit" htmlFor="areaUnit">
            <NativeSelect
              id="areaUnit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as AreaUnitId)}
            >
              {AREA_UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
        {converted ? (
          <Results>
            {AREA_UNITS.map((u) => (
              <Result key={u.id} label={u.label} value={fmt(converted[u.id], undefined, 4)} />
            ))}
          </Results>
        ) : (
          <p className="text-sm text-muted-foreground">Enter a number to see the conversions.</p>
        )}
        <p className="text-xs text-muted-foreground">
          Based on 1 acre = 43,560 sq ft = 100 cents = 40 gunthas. Bigha, biswa and katha differ
          from state to state, so they are left out of the list. Use the field below with your local
          size.
        </p>
      </CalcCard>
      <CalcCard
        title="Bigha (your local size)"
        description="Enter how many square feet one bigha is where you are."
      >
        <div className={FIELD_GRID}>
          <NumberField label="Bigha" id="bighaCount" value={bigha} onChange={setBigha} />
          <NumberField
            label="Sq ft per bigha"
            id="bighaSqft"
            value={sqftPerBigha}
            onChange={setSqftPerBigha}
          />
        </div>
        {bighaConverted && bighaSqft !== null ? (
          <Results>
            <Result label="Square feet" value={fmt(bighaSqft, "sq ft", 4)} />
            <Result label="Cents" value={fmt(bighaConverted.cent, "cents", 4)} />
            <Result label="Acres" value={fmt(bighaConverted.acre, "acres", 4)} />
            <Result label="Square metres" value={`${formatNumber(bighaConverted.sqm, 4)} sq m`} />
          </Results>
        ) : null}
      </CalcCard>
    </div>
  );
}
