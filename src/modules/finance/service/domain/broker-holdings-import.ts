import { DomainError } from "@/modules/core/errors";
import { getDb } from "@/modules/core/db/client";
import type { BrokerHoldingCandidate } from "../../importers/broker-holdings-xlsx";
import { getAccountByIdRow } from "../../db/queries/domain/accounts";
import { listHoldings } from "../../db/queries/domain/investments";
import { updateImportBatchCounts } from "../../db/queries/domain/import";
import { createImportBatch } from "./import";
import {
  createHolding,
  createValuation,
  getCashFlowsForHolding,
  getValuationsForHolding,
} from "./investments";
import { toPriceScaled } from "../utility/units";

export interface BrokerHoldingsImportResult {
  created: number;
  updated: number;
  /** Positions already recorded at this price and date, so nothing was added. */
  unchanged: number;
  unpriced: number;
  skipped: Array<{ isin: string; name: string; reason: string }>;
}

function accountIsinKey(accountId: number, isin: string): string {
  return `${accountId}:${isin}`;
}

function toImportedUnits(units: number): number {
  const scaled = units * 1_000_000;
  if (!Number.isSafeInteger(Math.round(scaled)) || Math.abs(scaled - Math.round(scaled)) > 1e-6) {
    throw new DomainError("Holding quantities must have no more than six decimal places.");
  }
  return Math.round(scaled);
}

function unitsHeldAt(
  holding: { unitsScaled: number | null },
  cashFlows: Array<{ date: string; unitsScaled: number | null }>,
  asOfDate: string,
): number {
  return (
    (holding.unitsScaled ?? 0) +
    cashFlows.reduce(
      (total, flow) => (flow.date <= asOfDate ? total + (flow.unitsScaled ?? 0) : total),
      0,
    )
  );
}

export function importBrokerHoldings(input: {
  accountId: number;
  fileName: string;
  holdings: BrokerHoldingCandidate[];
}): BrokerHoldingsImportResult {
  const account = getAccountByIdRow(input.accountId);
  if (!account) throw new DomainError("The selected account no longer exists.");
  if (account.type !== "investment") {
    throw new DomainError("Choose an investment account for this holdings import.");
  }
  if (account.currency !== "INR") {
    throw new DomainError(
      "Broker holdings from these exports must be imported into an INR account.",
    );
  }

  const seenIsins = new Set<string>();
  for (const holding of input.holdings) {
    if (seenIsins.has(holding.isin)) {
      throw new DomainError(`The import contains ISIN ${holding.isin} more than once.`);
    }
    toImportedUnits(holding.units);
    seenIsins.add(holding.isin);
  }

  return getDb().transaction(() => {
    const dates = input.holdings.map((holding) => holding.date).sort();
    const batches = createImportBatch({
      accountId: account.id,
      fileName: input.fileName,
      fileType: "xlsx",
      institutionId: account.institutionId,
      periodStart: dates[0] ?? null,
      periodEnd: dates.at(-1) ?? null,
      parserUsed: "broker-holdings-xlsx",
      totalRows: input.holdings.length,
    });

    const existingByKey = new Map<string, ReturnType<typeof listHoldings>[number]>();
    for (const holding of listHoldings()) {
      if (holding.accountId === account.id && holding.isin) {
        existingByKey.set(accountIsinKey(account.id, holding.isin), holding);
      }
    }
    let created = 0;
    let updated = 0;
    let unpriced = 0;
    let unchanged = 0;
    const skipped: BrokerHoldingsImportResult["skipped"] = [];

    for (const candidate of input.holdings) {
      const key = accountIsinKey(account.id, candidate.isin);
      const existing = existingByKey.get(key);
      let holdingId: number;

      if (existing) {
        if (existing.currency !== account.currency) {
          skipped.push({
            isin: candidate.isin,
            name: candidate.name,
            reason: "The existing holding uses a different currency.",
          });
          continue;
        }

        const flows = getCashFlowsForHolding(existing.id);
        const currentUnits = unitsHeldAt(existing, flows, candidate.date);
        if (currentUnits !== toImportedUnits(candidate.units)) {
          skipped.push({
            isin: candidate.isin,
            name: candidate.name,
            reason:
              "The imported quantity differs from the recorded position. Import or reconcile its transactions first; the existing history was left unchanged.",
          });
          continue;
        }
        holdingId = existing.id;
      } else {
        const createdHolding = createHolding({
          type: "equity",
          name: candidate.name,
          accountId: account.id,
          institutionId: account.institutionId,
          currency: account.currency,
          unitsScaled: toImportedUnits(candidate.units),
          isin: candidate.isin,
          liquidity: "liquid",
        });
        holdingId = createdHolding.id;
        created++;
      }

      if (candidate.price === null) {
        unpriced++;
        if (existing) {
          skipped.push({
            isin: candidate.isin,
            name: candidate.name,
            reason: "No market price was available, so the existing position was left unchanged.",
          });
        }
        continue;
      }

      const priceScaled = toPriceScaled(candidate.price);
      const alreadyRecorded =
        existing &&
        getValuationsForHolding(holdingId).some(
          (valuation) => valuation.date === candidate.date && valuation.priceScaled === priceScaled,
        );
      if (alreadyRecorded) {
        unchanged++;
        continue;
      }

      createValuation({
        holdingId,
        date: candidate.date,
        priceScaled,
        priceCurrency: account.currency,
        source: "import",
        method: "statement_import",
        confidence: "reported",
        asOf: candidate.date,
        importBatchId: batches.id,
        externalRef: candidate.isin,
      });
      if (existing) updated++;
    }

    const committedRows = created + updated;
    updateImportBatchCounts(batches.id, {
      totalRows: input.holdings.length,
      committedRows,
      skippedRows: skipped.length,
      duplicateRows: 0,
      status: skipped.length > 0 ? "partial" : "committed",
    });

    return { created, updated, unchanged, unpriced, skipped };
  });
}
