import { describe, expect, it } from "vitest";
import { filterAccounts } from "./list";

const accounts = [
  { name: "Checking", type: "checking", balanceMinor: 100, archivedAt: null },
  { name: "Card", type: "credit_card", balanceMinor: -500, archivedAt: null },
  { name: "Old savings", type: "savings", balanceMinor: 900, archivedAt: "2026-01-01" },
];

describe("filterAccounts", () => {
  it("hides archived accounts by default and sorts by balance", () => {
    expect(
      filterAccounts(accounts, { query: "", status: "active", sort: "balance" }).map((a) => a.name),
    ).toEqual(["Checking", "Card"]);
    expect(
      filterAccounts(accounts, { query: "SAV", status: "all", sort: "name" }).map((a) => a.name),
    ).toEqual(["Old savings"]);
  });
});
