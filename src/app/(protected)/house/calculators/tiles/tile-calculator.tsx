"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { TILE_PRESETS, computeTiles, toFeet, type LengthUnit } from "@/modules/house/contracts";
import { CalcCard, FIELD_GRID, NumberField, Result, Results, fmt, num } from "../calc-ui";

export function TileCalculator() {
  const [unit, setUnit] = useState<LengthUnit>("ft");
  const [length, setLength] = useState("12");
  const [width, setWidth] = useState("10");
  const [preset, setPreset] = useState<string>("2x2ft");
  const [customLength, setCustomLength] = useState("");
  const [customWidth, setCustomWidth] = useState("");
  const [customUnit, setCustomUnit] = useState<"ft" | "mm">("mm");
  const [wastage, setWastage] = useState("10");
  const [price, setPrice] = useState("");
  const [perBox, setPerBox] = useState("");

  const presetTile = TILE_PRESETS.find((t) => t.id === preset);
  const toFt = (n: number | null) =>
    n === null ? null : customUnit === "mm" ? toFeet(n / 1000, "m") : n;
  const tileLengthFt = presetTile ? presetTile.lengthFt : toFt(num(customLength));
  const tileWidthFt = presetTile ? presetTile.widthFt : toFt(num(customWidth));

  const result = computeTiles({
    roomLength: num(length),
    roomWidth: num(width),
    roomUnit: unit,
    tileLengthFt,
    tileWidthFt,
    wastagePercent: num(wastage),
    pricePerTile: num(price),
    tilesPerBox: num(perBox),
  });

  return (
    <CalcCard
      title="Floor tiles"
      description="Tiles needed for a rectangular room, with wastage for cuts and breakage."
    >
      <div className={FIELD_GRID}>
        <FormField label="Room units" htmlFor="tileUnit">
          <NativeSelect
            id="tileUnit"
            value={unit}
            onChange={(e) => setUnit(e.target.value as LengthUnit)}
          >
            <option value="ft">Feet</option>
            <option value="m">Metres</option>
          </NativeSelect>
        </FormField>
        <span className="hidden sm:block" />
        <NumberField
          label={`Room length (${unit})`}
          id="tileLength"
          value={length}
          onChange={setLength}
        />
        <NumberField
          label={`Room width (${unit})`}
          id="tileWidth"
          value={width}
          onChange={setWidth}
        />
        <FormField label="Tile size" htmlFor="tilePreset">
          <NativeSelect id="tilePreset" value={preset} onChange={(e) => setPreset(e.target.value)}>
            {TILE_PRESETS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
            <option value="custom">Custom</option>
          </NativeSelect>
        </FormField>
        <NumberField label="Wastage %" id="tileWastage" value={wastage} onChange={setWastage} />
        {!presetTile && (
          <>
            <FormField label="Custom tile unit" htmlFor="tileCustomUnit">
              <NativeSelect
                id="tileCustomUnit"
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as "ft" | "mm")}
              >
                <option value="mm">Millimetres</option>
                <option value="ft">Feet</option>
              </NativeSelect>
            </FormField>
            <span className="hidden sm:block" />
            <NumberField
              label={`Tile length (${customUnit})`}
              id="tileCustomLength"
              value={customLength}
              onChange={setCustomLength}
            />
            <NumberField
              label={`Tile width (${customUnit})`}
              id="tileCustomWidth"
              value={customWidth}
              onChange={setCustomWidth}
            />
          </>
        )}
        <NumberField
          label="Price per tile (optional)"
          id="tilePrice"
          value={price}
          onChange={setPrice}
        />
        <NumberField
          label="Tiles per box (optional)"
          id="tilePerBox"
          value={perBox}
          onChange={setPerBox}
        />
      </div>
      {result ? (
        <Results>
          <Result
            label="Room area"
            value={`${fmt(result.areaSqft, "sq ft")} (${fmt(result.areaSqm, "sq m")})`}
          />
          <Result label="Tiles without wastage" value={fmt(result.tilesExact, "tiles", 1)} />
          <Result label="Tiles to buy (with wastage)" value={fmt(result.tilesNeeded, "tiles", 0)} />
          {result.boxes !== null && <Result label="Boxes" value={fmt(result.boxes, "boxes", 0)} />}
          {result.cost !== null && (
            <Result label="Estimated cost" value={fmt(result.cost, undefined, 2)} />
          )}
        </Results>
      ) : (
        <p className="text-sm text-muted-foreground">
          Enter the room size and a tile size to see the estimate.
        </p>
      )}
    </CalcCard>
  );
}
