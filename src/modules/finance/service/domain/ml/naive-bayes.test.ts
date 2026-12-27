import { describe, expect, it } from "vitest";
import { predictNaiveBayes, trainNaiveBayes } from "./naive-bayes";
import { tokenize } from "./tokenize";

describe("tokenize", () => {
  it("keeps merchant words and their pairs, drops references and rail noise", () => {
    expect(tokenize("upi/swiggy/412345678901/okaxis")).toEqual(["swiggy"]);
    expect(tokenize("POS 4111XXXX1111 INDIAN OIL PUNE")).toEqual([
      "indian",
      "oil",
      "pune",
      "indian_oil",
      "oil_pune",
    ]);
    expect(tokenize("hdfc0001234 ord12 ab")).toEqual([]);
  });
});

describe("naive Bayes", () => {
  const model = trainNaiveBayes([
    { label: 1, tokens: ["swiggy"] },
    { label: 1, tokens: ["swiggy", "food"] },
    { label: 2, tokens: ["uber"] },
    { label: 2, tokens: ["uber", "ride"] },
    { label: 3, tokens: [] },
  ]);

  it("skips empty documents", () => {
    expect(model.documents).toBe(4);
    expect(model.labels.has(3)).toBe(false);
  });

  it("picks the label whose words match, with support", () => {
    const p = predictNaiveBayes(model, ["swiggy", "unknown"], [1, 2]);
    expect(p).toMatchObject({ label: 1, support: 2 });
    expect(p!.probability).toBeGreaterThan(0.6);
  });

  it("only scores the candidates it is given", () => {
    expect(predictNaiveBayes(model, ["swiggy"], [2])).toMatchObject({ label: 2, support: 0 });
    expect(predictNaiveBayes(model, ["swiggy"], [9])).toBeNull();
  });

  it("returns null when no word is known", () => {
    expect(predictNaiveBayes(model, ["zomato"], [1, 2])).toBeNull();
  });

  it("does not underflow on long inputs", () => {
    const p = predictNaiveBayes(model, Array(2000).fill("uber"), [1, 2]);
    expect(p?.label).toBe(2);
    expect(p!.probability).toBeCloseTo(1);
  });
});
