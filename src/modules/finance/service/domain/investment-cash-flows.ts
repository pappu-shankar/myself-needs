/** Cash flows on a holding: recording what the user typed (with the ledger sign
 * derived from the flow type) and voiding or correcting a flow. */

import {
  getCashFlowById,
  getHoldingById,
  insertCashFlow,
  listCashFlowsForHolding,
  markCashFlowVoided,
  setCashFlowSupersededBy,
} from "../../db/queries/domain/investments";
import { UNIT_PRICED_TYPES, type CashFlowType } from "../../types";
import { formatUnits } from "../utility/units";
import { todayIso } from "@/lib/dates";
import { DomainError } from "@/modules/core/errors";
import { getDb } from "@/modules/core/db/client";
import { unitsHeldScaled } from "./holding-valuation-math";

// Recording cash flows from user input

/** Flow types that put money into the holding — stored negative. Everything else is money received — stored positive. */
const MONEY_IN_FLOWS = new Set<CashFlowType>(["contribution"]);

/** Flow types that change a unit-priced holding's unit count, and in which direction. */
const UNIT_DIRECTION: Partial<Record<CashFlowType, 1 | -1>> = {
  contribution: 1,
  redemption: -1,
  maturity: -1,
};

/** The stored ledger sign for a positive amount the user typed, in minor units. */
export function signedAmountMinor(flowType: CashFlowType, amountMinor: number): number {
  const magnitude = Math.abs(amountMinor);
  return MONEY_IN_FLOWS.has(flowType) ? -magnitude : magnitude;
}

export interface CashFlowInputFromUser {
  holdingId: number;
  date: string;
  flowType: CashFlowType;
  /** Always positive, in the holding's currency's minor units — the sign is derived from `flowType`. */
  amountMinor: number;
  /** Always positive, scaled by `UNITS_SCALE` — the direction is derived from `flowType`. Required for buys/sells of unit-priced holdings. */
  unitsScaled?: number;
}

/**
 * Records a cash flow the user entered: they type positive numbers, and the
 * stored signs come from the flow type, so an 80C total, FIFO gains or XIRR
 * can never be broken by a wrongly-typed minus sign.
 *
 * The currency is taken from the holding rather than from the input: a flow in
 * a currency the holding is not denominated in cannot be valued (see
 * `missing: "currency"`), so there is no way to enter one here.
 */
export function recordCashFlow(input: CashFlowInputFromUser) {
  const holding = getHoldingById(input.holdingId);
  if (!holding) throw new DomainError("Holding not found");
  if (!(input.amountMinor > 0)) throw new DomainError("Amount must be more than zero");

  const direction = UNIT_DIRECTION[input.flowType];
  let unitsScaled: number | null = null;

  if (UNIT_PRICED_TYPES.has(holding.type) && direction) {
    if (input.unitsScaled === undefined || !(input.unitsScaled > 0)) {
      throw new DomainError(
        input.flowType === "contribution"
          ? "Enter how many units this bought"
          : "Enter how many units this sold or redeemed",
      );
    }
    unitsScaled = direction * input.unitsScaled;

    if (direction < 0) {
      const held = unitsHeldScaled(holding, listCashFlowsForHolding(holding.id, input.date));
      // Exact integer comparison: units are scaled integers now, so the old
      // float epsilon that let a hair-over sell through is gone.
      if (held !== null && input.unitsScaled > held) {
        throw new DomainError(`Only ${formatUnits(held)} units were held on ${input.date}`);
      }
    }
  }

  return insertCashFlow({
    holdingId: input.holdingId,
    date: input.date,
    flowType: input.flowType,
    amountMinor: signedAmountMinor(input.flowType, input.amountMinor),
    currency: holding.currency,
    unitsScaled,
  });
}
// Void and correct a cash flow (decision 17: ledger rows are immutable)

/**
 * Without a stated reason a reversed flow is just a gap in a return series
 * nobody can account for later, so the reason is enforced in the service and
 * not only in the form schema.
 */
function requireFlowReason(reason: string): string {
  const trimmed = reason.trim();
  if (trimmed === "") throw new DomainError("Say why this cash flow is being reversed.");
  return trimmed;
}

/** The flow, voided or not — for a detail view and for the correction trail. */
export function getCashFlow(id: number) {
  return getCashFlowById(id) ?? null;
}

export interface CashFlowCorrectionTrail {
  row: NonNullable<ReturnType<typeof getCashFlowById>>;
  /** Set when the flow was corrected rather than only reversed. */
  replacement: NonNullable<ReturnType<typeof getCashFlowById>> | null;
}

/** A flow together with whatever replaced it, so the trail reads forward from
 * the mistake to the fix in one call. */
export function getCashFlowCorrectionTrail(id: number): CashFlowCorrectionTrail | null {
  const row = getCashFlowById(id);
  if (!row) return null;
  const replacement =
    row.supersededById === null ? null : (getCashFlowById(row.supersededById) ?? null);
  return { row, replacement };
}

/**
 * Reverses a cash flow that should not have been recorded. Every return and
 * valuation path already excludes voided flows, so XIRR, the FIFO cost basis
 * and the units held all move back together rather than one of them lagging.
 */
export function voidCashFlow(id: number, reason: string) {
  const stated = requireFlowReason(reason);
  const existing = getCashFlowById(id);
  if (!existing) throw new DomainError("That cash flow no longer exists.");
  if (existing.voidedAt !== null)
    throw new DomainError("That cash flow has already been reversed.");
  const voided = markCashFlowVoided(id, todayIso(), stated);
  // Lost the race against a concurrent void: the first reason stands.
  if (!voided) throw new DomainError("That cash flow has already been reversed.");
  return voided;
}

export interface CashFlowCorrection {
  voided: NonNullable<ReturnType<typeof markCashFlowVoided>>;
  replacement: ReturnType<typeof insertCashFlow>;
}

/**
 * Corrects a cash flow: voids the original and records `replacement` in its
 * place, with the voided row pointing forward at the new one.
 *
 * The replacement goes through `recordCashFlow`, so the sign still comes from
 * the flow type, the currency still comes from the holding, and a sell is
 * still checked against the units actually held — a correction cannot bypass a
 * rule a fresh entry would have hit. Because the void lands first inside the
 * same DB transaction, that units check sees the corrected world: redeeming
 * the units the voided flow had claimed is allowed again.
 *
 * `replacement` is a user-level input with no id of its own, so there is no
 * way for a correction to point at itself, and `getCashFlowById` is scoped to
 * the caller's vault, so there is no way for it to point into another.
 */
export function correctCashFlow(
  id: number,
  replacement: CashFlowInputFromUser,
  reason: string,
): CashFlowCorrection {
  const stated = requireFlowReason(reason);
  const original = getCashFlowById(id);
  if (!original) throw new DomainError("That cash flow no longer exists.");
  if (original.supersededById !== null) {
    throw new DomainError(
      "That cash flow has already been corrected. Correct its replacement instead, so the trail stays one chain.",
    );
  }
  if (original.voidedAt !== null) {
    throw new DomainError("That cash flow was already reversed, so there is nothing to correct.");
  }

  return getDb().transaction(() => {
    const voided = markCashFlowVoided(id, todayIso(), stated);
    if (!voided) throw new DomainError("That cash flow has already been reversed.");
    const created = recordCashFlow(replacement);
    const linked = setCashFlowSupersededBy(id, created.id);
    if (!linked) throw new DomainError("That cash flow has already been corrected.");
    return { voided: linked, replacement: created };
  });
}
