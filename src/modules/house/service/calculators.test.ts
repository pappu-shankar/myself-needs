import { describe, expect, it } from "vitest";
import { bighaToSqft, convertArea, formatNumber, parseNumber } from "./area";
import { computeTiles, TILE_PRESETS } from "./tiles";
import { computePaint, suggestTins } from "./paint";
import { computeConcrete } from "./concrete";

describe("area", () => {
  it("1 acre = 100 cent = 40 guntha = 43560 sq ft", () => {
    const r = convertArea(1, "acre")!;
    expect(r.cent).toBeCloseTo(100, 9);
    expect(r.guntha).toBeCloseTo(40, 9);
    expect(r.sqft).toBeCloseTo(43560, 6);
  });
  it("1 cent = 435.6 sq ft = 40.4686 sq m", () => {
    const r = convertArea(1, "cent")!;
    expect(r.sqft).toBeCloseTo(435.6, 9);
    expect(r.sqm).toBeCloseTo(40.4686, 3);
  });
  it("1 ground = 5.5096 cents", () => {
    expect(convertArea(1, "ground")!.cent).toBeCloseTo(5.5096, 4);
  });
  it("returns null for blank or bad input", () => {
    expect(convertArea(null, "acre")).toBeNull();
    expect(convertArea(Number.NaN, "acre")).toBeNull();
    expect(convertArea(-1, "acre")).toBeNull();
  });
  it("bigha uses the typed size", () => {
    expect(bighaToSqft(2, 27000)).toBe(54000);
    expect(bighaToSqft(2, null)).toBeNull();
    expect(bighaToSqft(2, 0)).toBeNull();
  });
  it("formats and parses sensibly", () => {
    expect(formatNumber(100.00000001)).toBe("100");
    expect(formatNumber(5.50964)).toBe("5.5096");
    expect(formatNumber(Number.NaN)).toBe("");
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("1,200.5")).toBe(1200.5);
    expect(parseNumber("abc")).toBeNull();
  });
});

describe("tiles", () => {
  const base = {
    roomLength: 10,
    roomWidth: 12,
    roomUnit: "ft" as const,
    tileLengthFt: 2,
    tileWidthFt: 2,
    wastagePercent: 10,
    pricePerTile: null,
    tilesPerBox: null,
  };
  it("computes area, tiles with wastage, boxes and cost", () => {
    const r = computeTiles({ ...base, pricePerTile: 50, tilesPerBox: 4 })!;
    expect(r.areaSqft).toBe(120);
    expect(r.tilesExact).toBe(30);
    expect(r.tilesNeeded).toBe(33);
    expect(r.boxes).toBe(9);
    expect(r.cost).toBe(1650);
  });
  it("handles metres and presets", () => {
    const p = TILE_PRESETS.find((t) => t.id === "600mm")!;
    const r = computeTiles({
      ...base,
      roomLength: 3,
      roomWidth: 3,
      roomUnit: "m",
      tileLengthFt: p.lengthFt,
      tileWidthFt: p.widthFt,
      wastagePercent: 0,
    })!;
    expect(r.areaSqm).toBeCloseTo(9, 6);
    expect(r.tilesNeeded).toBe(25);
  });
  it("returns null without valid sizes", () => {
    expect(computeTiles({ ...base, roomLength: null })).toBeNull();
    expect(computeTiles({ ...base, tileWidthFt: 0 })).toBeNull();
  });
});

describe("paint", () => {
  it("computes walls, deductions, litres and tins", () => {
    const r = computePaint({
      length: 12,
      width: 10,
      height: 10,
      doors: 1,
      windows: 2,
      doorSqft: 21,
      windowSqft: 15,
      coats: 2,
      coverageSqftPerLitre: 100,
      includeCeiling: false,
    })!;
    expect(r.wallAreaSqft).toBe(440);
    expect(r.deductionsSqft).toBe(51);
    expect(r.paintableSqft).toBe(389);
    expect(r.litres).toBeCloseTo(7.78, 2);
    expect(r.tins).toEqual([{ size: 4, count: 2 }]);
  });
  it("adds the ceiling", () => {
    const r = computePaint({
      length: 10,
      width: 10,
      height: 10,
      doors: 0,
      windows: 0,
      doorSqft: 21,
      windowSqft: 15,
      coats: 1,
      coverageSqftPerLitre: 100,
      includeCeiling: true,
    })!;
    expect(r.paintableSqft).toBe(500);
  });
  it("suggests whole tins", () => {
    expect(suggestTins(23.2)).toEqual([
      { size: 20, count: 1 },
      { size: 4, count: 1 },
    ]);
    expect(suggestTins(0)).toEqual([]);
  });
  it("returns null on blank input", () => {
    expect(
      computePaint({
        length: null,
        width: 1,
        height: 1,
        doors: 0,
        windows: 0,
        doorSqft: 21,
        windowSqft: 15,
        coats: 2,
        coverageSqftPerLitre: 100,
        includeCeiling: false,
      }),
    ).toBeNull();
  });
});

describe("concrete", () => {
  it("estimates a 10 x 10 ft, 150 mm M20 slab", () => {
    const r = computeConcrete({
      lengthFt: 10,
      widthFt: 10,
      thickness: 150,
      thicknessUnit: "mm",
      grade: "M20",
    })!;
    expect(r.volumeM3).toBeCloseTo(1.3935, 3);
    expect(r.volumeCuFt).toBeCloseTo(49.21, 1);
    // 1.3935 * 1.54 = 2.146; cement share 1/5.5
    expect(r.cementBags).toBeCloseTo(11.15, 1);
    expect(r.sandM3).toBeCloseTo(0.585, 2);
    expect(r.aggregateM3).toBeCloseTo(1.17, 2);
    expect(r.sandTonnes).toBeCloseTo(r.sandM3 * 1.6, 9);
  });
  it("returns null on blank or zero input", () => {
    expect(
      computeConcrete({
        lengthFt: 10,
        widthFt: null,
        thickness: 5,
        thicknessUnit: "in",
        grade: "M10",
      }),
    ).toBeNull();
    expect(
      computeConcrete({
        lengthFt: 10,
        widthFt: 10,
        thickness: 0,
        thicknessUnit: "in",
        grade: "M10",
      }),
    ).toBeNull();
  });
});
