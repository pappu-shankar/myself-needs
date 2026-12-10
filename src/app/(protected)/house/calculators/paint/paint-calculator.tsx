"use client";

import { useState } from "react";
import { Choice } from "@/components/ui/checkbox";
import { computePaint } from "@/modules/house/contracts";
import { CalcCard, FIELD_GRID, NumberField, Result, Results, fmt, num } from "../calc-ui";

export function PaintCalculator() {
  const [length, setLength] = useState("12");
  const [width, setWidth] = useState("10");
  const [height, setHeight] = useState("10");
  const [doors, setDoors] = useState("1");
  const [windows, setWindows] = useState("2");
  const [doorSqft, setDoorSqft] = useState("21");
  const [windowSqft, setWindowSqft] = useState("15");
  const [coats, setCoats] = useState("2");
  const [coverage, setCoverage] = useState("100");
  const [ceiling, setCeiling] = useState(false);

  const result = computePaint({
    length: num(length),
    width: num(width),
    height: num(height),
    doors: num(doors),
    windows: num(windows),
    doorSqft: num(doorSqft),
    windowSqft: num(windowSqft),
    coats: num(coats),
    coverageSqftPerLitre: num(coverage),
    includeCeiling: ceiling,
  });

  return (
    <CalcCard
      title="Interior paint"
      description="Litres of paint for the walls of one room, less doors and windows."
    >
      <div className={FIELD_GRID}>
        <NumberField
          label="Room length (ft)"
          id="paintLength"
          value={length}
          onChange={setLength}
        />
        <NumberField label="Room width (ft)" id="paintWidth" value={width} onChange={setWidth} />
        <NumberField
          label="Wall height (ft)"
          id="paintHeight"
          value={height}
          onChange={setHeight}
        />
        <NumberField label="Coats" id="paintCoats" value={coats} onChange={setCoats} />
        <NumberField label="Doors" id="paintDoors" value={doors} onChange={setDoors} />
        <NumberField
          label="Door size (sq ft)"
          id="paintDoorSqft"
          value={doorSqft}
          onChange={setDoorSqft}
        />
        <NumberField label="Windows" id="paintWindows" value={windows} onChange={setWindows} />
        <NumberField
          label="Window size (sq ft)"
          id="paintWindowSqft"
          value={windowSqft}
          onChange={setWindowSqft}
        />
        <NumberField
          label="Coverage (sq ft per litre)"
          id="paintCoverage"
          value={coverage}
          onChange={setCoverage}
          hint="Check the tin. Around 100 is typical for one coat."
        />
      </div>
      <Choice
        label="Include the ceiling"
        checked={ceiling}
        onChange={(e) => setCeiling(e.target.checked)}
      />
      {result ? (
        <>
          <Results>
            <Result label="Wall area" value={fmt(result.wallAreaSqft, "sq ft")} />
            <Result label="Doors and windows" value={`- ${fmt(result.deductionsSqft, "sq ft")}`} />
            {ceiling && <Result label="Ceiling" value={fmt(result.ceilingAreaSqft, "sq ft")} />}
            <Result label="Paintable area" value={fmt(result.paintableSqft, "sq ft")} />
            <Result label="Paint needed" value={fmt(result.litres, "litres")} />
          </Results>
          <p className="text-sm">
            Tin hint:{" "}
            {result.tins.length === 0
              ? "none needed"
              : result.tins.map((t) => `${t.count} x ${t.size} L`).join(" + ")}{" "}
            ({fmt(result.tinLitresTotal, "L", 0)} in total).
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Enter the room size, wall height and coverage to see the estimate.
        </p>
      )}
    </CalcCard>
  );
}
