import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { insertGarment } from "../db/queries/garments";
import { insertPhoto } from "../db/queries/photos";
import { insertOutfit } from "../db/queries/outfits";
import { searchFashion } from "./search";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

function seedPhoto(originalName = "beach.jpg") {
  return insertPhoto({
    filename: `${originalName}-file`,
    originalName,
    mimeType: "image/jpeg",
    widthPx: 800,
    heightPx: 1200,
  });
}

function seedGarment(originalName: string | null, category: "shirt" | "pants" = "shirt") {
  return insertGarment({
    category,
    filename: `${originalName}-file`,
    originalName,
    mimeType: "image/png",
    representativeColorLabL: 50,
    representativeColorLabA: 0,
    representativeColorLabB: 0,
    representativeColorHex: "#777777",
  });
}

function seedOutfit(photoId: number, name: string, note: string | null = null) {
  return insertOutfit({
    photoId,
    name,
    shirtColorHex: "#111111",
    pantsColorHex: "#222222",
    note,
  });
}

describe("fashion search", () => {
  it("finds garments by file name, case-insensitively", () => {
    const garment = seedGarment("Linen-Shirt.png");

    expect(searchFashion("linen")).toEqual([
      {
        type: "garment",
        id: garment.id,
        label: "Linen-Shirt.png",
        subtitle: "shirt",
        href: "/fashion/wardrobe",
      },
    ]);
  });

  it("finds photos by file name, linking to the editor", () => {
    const photo = seedPhoto("Goa-Trip.jpg");

    expect(searchFashion("goa")).toEqual([
      expect.objectContaining({
        type: "fashion_photo",
        id: photo.id,
        href: `/fashion/photo-editor/${photo.id}`,
      }),
    ]);
  });

  it("finds outfits by name or note, linking to their photo", () => {
    const photo = seedPhoto();
    const outfit = seedOutfit(photo.id, "Weekend casual", "for brunch");

    expect(searchFashion("WEEKEND")).toEqual([
      expect.objectContaining({
        type: "outfit",
        id: outfit.id,
        href: `/fashion/photo-editor/${photo.id}`,
      }),
    ]);
    expect(searchFashion("brunch")).toHaveLength(1);
  });

  it("returns an empty array when nothing matches or the query is blank", () => {
    seedGarment("Linen-Shirt.png");

    expect(searchFashion("zzz")).toEqual([]);
    expect(searchFashion("  ")).toEqual([]);
  });

  it("caps garments at 8 and the query count does not grow with rows", () => {
    for (let i = 0; i < 2; i++) seedGarment(`tee-${i}.png`);
    const few = countQueries(() => searchFashion("tee"));
    for (let i = 2; i < 20; i++) seedGarment(`tee-${i}.png`);
    let results: ReturnType<typeof searchFashion> = [];
    const many = countQueries(() => {
      results = searchFashion("tee");
    });

    expect(many).toBe(few);
    expect(results).toHaveLength(8);
  });
});
