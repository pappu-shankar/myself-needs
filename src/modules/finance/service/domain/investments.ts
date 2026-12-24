import {
  getHoldingById,
  insertCashFlow,
  insertHolding,
  upsertValuation,
  listCashFlowsForHolding,
  listValuationsForHolding,
  updateHolding,
  deleteHoldingCascade,
  archiveHolding,
  holdingHasHistory,
  type NewCashFlow,
  type NewHolding,
  type NewValuation,
} from "../../db/queries/domain/investments";
import type { LifecycleScope } from "../../db/queries/lifecycle";
import { toRateBps } from "../utility/units";
import { DomainError } from "@/modules/core/errors";

export function createHolding(entry: NewHolding) {
  return insertHolding(entry);
}

export function editHolding(
  id: number,
  updates: {
    name?: string;
    accountId?: number | null;
    interestRate?: number;
    maturityDate?: string | null;
    schemeTemplateId?: number | null;
    isin?: string | null;
    externalCode?: string | null;
    notes?: string | null;
    is80cEligible?: boolean;
    linkedGoalId?: number | null;
  },
) {
  if (!getHoldingById(id)) throw new DomainError("Holding not found");
  const dbUpdates: Partial<NewHolding> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.accountId !== undefined) dbUpdates.accountId = updates.accountId;
  if (updates.interestRate !== undefined) dbUpdates.rateBps = toRateBps(updates.interestRate);
  if (updates.maturityDate !== undefined) dbUpdates.maturityDate = updates.maturityDate;
  if (updates.schemeTemplateId !== undefined) dbUpdates.schemeTemplateId = updates.schemeTemplateId;
  if (updates.isin !== undefined) dbUpdates.isin = updates.isin;
  if (updates.externalCode !== undefined) dbUpdates.externalCode = updates.externalCode;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
  if (updates.is80cEligible !== undefined) dbUpdates.is80cEligible = updates.is80cEligible;
  if (updates.linkedGoalId !== undefined) dbUpdates.linkedGoalId = updates.linkedGoalId;
  return updateHolding(id, dbUpdates);
}

/**
 * Deletes a holding, and **refuses** once it has cash flows or valuations: that
 * ledger is the record of what happened to the money and cannot be rebuilt.
 * Archiving hides the holding without losing it.
 */
export function deleteHoldingById(id: number) {
  if (!getHoldingById(id)) throw new DomainError("Holding not found");
  if (holdingHasHistory(id)) {
    throw new DomainError(
      "This holding has cash flows or valuations recorded, so it can't be deleted. Archive it instead.",
    );
  }
  return deleteHoldingCascade(id);
}

export function archiveHoldingById(id: number) {
  if (!getHoldingById(id)) throw new DomainError("Holding not found");
  return archiveHolding(id, new Date().toISOString());
}

export function unarchiveHoldingById(id: number) {
  if (!getHoldingById(id)) throw new DomainError("Holding not found");
  return archiveHolding(id, null);
}

export function getHolding(id: number) {
  return getHoldingById(id) ?? null;
}

/**
 * Low-level insert with the amount already signed per the ledger convention
 * (negative = money in/contributed, positive = money out/received). User input
 * goes through `recordCashFlow`, which derives the sign from the flow type.
 */
export function createCashFlow(entry: NewCashFlow) {
  return insertCashFlow(entry);
}

export function getCashFlowsForHolding(holdingId: number, scope: LifecycleScope = {}) {
  return listCashFlowsForHolding(holdingId, undefined, scope);
}

/** Records the price for a day; a second price for the same holding and day replaces the first. */
export function createValuation(entry: NewValuation) {
  return upsertValuation(entry);
}

export function getValuationsForHolding(holdingId: number) {
  return listValuationsForHolding(holdingId);
}

// The rest of the investments service, split by concern; re-exported so callers keep one import path.
export * from "./investment-cash-flows";
export * from "./holding-value";
export * from "./holding-portfolio";
