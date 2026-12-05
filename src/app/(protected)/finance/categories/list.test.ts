import { describe, expect, it } from "vitest";
import { filterCategories } from "./list";

const categories = [
  { id: 1, name: "Rent", type: "expense", archivedAt: null },
  { id: 2, name: "Salary", type: "income", archivedAt: null },
  { id: 3, name: "Old rent", type: "expense", archivedAt: "2026-01-01" },
];

describe("filterCategories", () => {
  it("hides archived categories by default and searches by name", () => {
    expect(
      filterCategories(categories, { query: "", status: "active", sort: "name" }).map((c) => c.id),
    ).toEqual([1, 2]);
    expect(
      filterCategories(categories, { query: "RENT", status: "all", sort: "newest" }).map(
        (c) => c.id,
      ),
    ).toEqual([3, 1]);
  });
});
