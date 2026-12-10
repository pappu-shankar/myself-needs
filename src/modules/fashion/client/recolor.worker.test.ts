import { describe, expect, it } from "vitest";
import { recolorPixels } from "./recolor.worker";
import { applyHueShift } from "./recolor-canvas";

const pixels = () => new Uint8ClampedArray([70, 130, 180, 255, 230, 126, 34, 255]);

describe("recolorPixels", () => {
  it("gives the same pixels as recoloring on the page, shirt then pants", () => {
    const shirt = new Uint8Array([1, 0]);
    const pants = new Uint8Array([0, 1]);
    const expected = applyHueShift(applyHueShift(pixels(), shirt, "#ff0000"), pants, "#00aa00");
    const { buffer } = pixels();
    const response = recolorPixels({
      id: 7,
      pixels: buffer,
      width: 2,
      height: 1,
      shirtMask: shirt,
      shirtHex: "#ff0000",
      pantsMask: pants,
      pantsHex: "#00aa00",
    });
    expect(response.id).toBe(7);
    expect(Array.from(new Uint8ClampedArray(response.pixels))).toEqual(Array.from(expected));
  });
});
