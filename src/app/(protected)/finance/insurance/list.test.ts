import { describe, expect, it } from "vitest";
import { filterPolicies } from "./list";

const policies = [
  {
    id: 1,
    provider: "Acme",
    name: "Term",
    type: "term",
    renewalDate: "2027-02-01",
    archivedAt: null,
  },
  { id: 2, provider: "Beta", name: "Health", type: "health", renewalDate: null, archivedAt: null },
  {
    id: 3,
    provider: "Acme",
    name: "Old",
    type: "life",
    renewalDate: "2025-01-01",
    archivedAt: "2026-01-01",
  },
];

describe("filterPolicies", () => {
  it("hides archived policies, puts undated ones first and searches provider and name", () => {
    expect(
      filterPolicies(policies, { query: "", status: "active", sort: "renewal" }).map((p) => p.id),
    ).toEqual([2, 1]);
    expect(
      filterPolicies(policies, { query: "acme", status: "all", sort: "name" }).map((p) => p.id),
    ).toEqual([3, 1]);
  });
});
