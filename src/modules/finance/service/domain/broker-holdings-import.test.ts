import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { listImportBatches } from "../../db/queries/domain/import";
import { listHoldings } from "../../db/queries/domain/investments";
import { createAccount } from "./accounts";
import { createCashFlow, createHolding, getValuationsForHolding } from "./investments";
import { importBrokerHoldings } from "./broker-holdings-import";
import { toPriceScaled, toUnitsScaled } from "../utility/units";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

const candidate = {
  isin: "INE002A01018",
  name: "Example Limited",
  units: 3,
  price: 220,
  date: "2026-10-10",
  reportedValue: 660,
};

function createInvestmentAccount() {
  return createAccount({
    name: "Upstox",
    type: "investment",
    currency: "INR",
    openingBalanceMinor: 0,
    institutionId: null,
  });
}

describe("broker holdings import", () => {
  it("adds nothing when the same snapshot is imported again", () => {
    const account = createInvestmentAccount();
    const input = { accountId: account.id, fileName: "holdings.xlsx", holdings: [candidate] };

    importBrokerHoldings(input);
    const again = importBrokerHoldings(input);

    expect(again).toEqual({ created: 0, updated: 0, unchanged: 1, unpriced: 0, skipped: [] });
    const [holding, ...others] = listHoldings();
    expect(others).toEqual([]);
    expect(getValuationsForHolding(holding.id)).toHaveLength(1);
  });

  it("creates an opening holding and a dated, traceable imported valuation", () => {
    const account = createInvestmentAccount();

    const result = importBrokerHoldings({
      accountId: account.id,
      fileName: "holdings.xlsx",
      holdings: [candidate],
    });

    expect(result).toEqual({ created: 1, updated: 0, unchanged: 0, unpriced: 0, skipped: [] });
    const batch = listImportBatches()[0];
    expect(batch).toMatchObject({
      accountId: account.id,
      fileName: "holdings.xlsx",
      fileType: "xlsx",
      committedRows: 1,
      status: "committed",
    });

    const [holding] = listHoldings();
    expect(holding).toMatchObject({
      accountId: account.id,
      name: candidate.name,
      unitsScaled: toUnitsScaled(candidate.units),
      isin: candidate.isin,
    });
    const valuation = getValuationsForHolding(holding.id)[0];
    expect(valuation).toMatchObject({
      date: candidate.date,
      priceScaled: toPriceScaled(candidate.price),
      source: "import",
      method: "statement_import",
      confidence: "reported",
      asOf: candidate.date,
      importBatchId: batch.id,
      externalRef: candidate.isin,
    });
  });

  it("refreshes a matching recorded position but skips quantity conflicts", () => {
    const account = createInvestmentAccount();
    const holding = createHolding({
      type: "equity",
      name: candidate.name,
      accountId: account.id,
      currency: "INR",
      unitsScaled: toUnitsScaled(2),
      isin: candidate.isin,
    });
    createCashFlow({
      holdingId: holding.id,
      date: "2026-10-01",
      amountMinor: -44_000,
      unitsScaled: toUnitsScaled(1),
      flowType: "contribution",
    });

    const result = importBrokerHoldings({
      accountId: account.id,
      fileName: "holdings.xlsx",
      holdings: [candidate],
    });

    expect(result).toMatchObject({ created: 0, updated: 1, unpriced: 0, skipped: [] });
    expect(getValuationsForHolding(holding.id)[0]).toMatchObject({
      priceScaled: toPriceScaled(candidate.price),
    });

    const mismatch = importBrokerHoldings({
      accountId: account.id,
      fileName: "changed.xlsx",
      holdings: [{ ...candidate, units: 4, date: "2026-10-11" }],
    });
    expect(mismatch).toMatchObject({
      created: 0,
      updated: 0,
      skipped: [{ isin: candidate.isin }],
    });
    expect(getValuationsForHolding(holding.id)).toHaveLength(1);
    expect(listImportBatches().find((batch) => batch.fileName === "changed.xlsx")?.status).toBe(
      "partial",
    );
  });

  it("refuses non-investment accounts and duplicate ISINs", () => {
    const account = createAccount({
      name: "Checking",
      type: "checking",
      currency: "INR",
      openingBalanceMinor: 0,
      institutionId: null,
    });

    expect(() =>
      importBrokerHoldings({
        accountId: account.id,
        fileName: "holdings.xlsx",
        holdings: [candidate],
      }),
    ).toThrow(/investment account/);

    const investment = createInvestmentAccount();
    expect(() =>
      importBrokerHoldings({
        accountId: investment.id,
        fileName: "holdings.xlsx",
        holdings: [candidate, candidate],
      }),
    ).toThrow(/more than once/);
  });
});
