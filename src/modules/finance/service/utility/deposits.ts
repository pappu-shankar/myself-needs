import { applyRatio } from "./returns";

/**
 * Pure maths for the step-up SIP, SWP, FD, RD, PPF and GST calculators. Same
 * conventions as `returns.ts`: amounts are integer minor units, rates are
 * integer basis points, and a float growth factor crosses back to money only
 * through `applyRatio` (one rounding).
 */

const BPS_PER_UNIT = 10_000;

export interface StepUpSipResult {
  futureValueMinor: number;
  totalInvestedMinor: number;
  totalGainMinor: number;
}

/**
 * Step-up SIP: the monthly amount is raised by `stepUpBps` once every 12
 * months. Each instalment lands at the start of its month and compounds
 * monthly at `annualRateBps / 12`, like the plain SIP calculator.
 */
export function computeStepUpSipFutureValue(
  monthlyAmountMinor: number,
  stepUpBps: number,
  annualRateBps: number,
  years: number,
): StepUpSipResult {
  const months = Math.round(years * 12);
  const monthlyRate = annualRateBps / 12 / BPS_PER_UNIT;
  const step = 1 + stepUpBps / BPS_PER_UNIT;
  let investedFactor = 0;
  let futureFactor = 0;
  for (let m = 0; m < months; m++) {
    const amountFactor = Math.pow(step, Math.floor(m / 12));
    investedFactor += amountFactor;
    futureFactor += amountFactor * Math.pow(1 + monthlyRate, months - m);
  }
  const totalInvestedMinor = applyRatio(monthlyAmountMinor, investedFactor);
  const futureValueMinor = applyRatio(monthlyAmountMinor, futureFactor);
  return {
    futureValueMinor,
    totalInvestedMinor,
    totalGainMinor: futureValueMinor - totalInvestedMinor,
  };
}

export interface SwpResult {
  remainingMinor: number;
  totalWithdrawnMinor: number;
  /** 1-based month in which the corpus could no longer cover the full withdrawal, or null. */
  depletedInMonth: number | null;
}

/**
 * Systematic withdrawal plan: each month the balance earns `annualRateBps / 12`
 * and then the withdrawal is taken at month end. If the balance cannot cover a
 * full withdrawal, what is left is withdrawn and the plan stops.
 */
export function computeSwp(
  corpusMinor: number,
  monthlyWithdrawalMinor: number,
  annualRateBps: number,
  years: number,
): SwpResult {
  const months = Math.round(years * 12);
  const monthlyRate = annualRateBps / 12 / BPS_PER_UNIT;
  let balance = corpusMinor;
  let withdrawn = 0;
  for (let m = 1; m <= months; m++) {
    balance += applyRatio(balance, monthlyRate);
    if (balance < monthlyWithdrawalMinor) {
      withdrawn += balance;
      return { remainingMinor: 0, totalWithdrawnMinor: withdrawn, depletedInMonth: m };
    }
    balance -= monthlyWithdrawalMinor;
    withdrawn += monthlyWithdrawalMinor;
  }
  return { remainingMinor: balance, totalWithdrawnMinor: withdrawn, depletedInMonth: null };
}

/** Times per year interest is added to a fixed deposit; `0` is simple interest paid at maturity. */
export type FdCompounding = 0 | 1 | 2 | 4 | 12;

export interface MaturityResult {
  maturityMinor: number;
  interestMinor: number;
}

/** Fixed deposit maturity for a tenure in months. */
export function computeFdMaturity(
  principalMinor: number,
  annualRateBps: number,
  tenureMonths: number,
  compounding: FdCompounding,
): MaturityResult {
  const rate = annualRateBps / BPS_PER_UNIT;
  const t = tenureMonths / 12;
  const factor =
    compounding === 0 ? 1 + rate * t : Math.pow(1 + rate / compounding, compounding * t);
  const maturityMinor = applyRatio(principalMinor, factor);
  return { maturityMinor, interestMinor: maturityMinor - principalMinor };
}

/**
 * Recurring deposit maturity with quarterly compounding, as Indian banks
 * quote it: the instalment deposited `k` months before maturity grows by
 * `(1 + r/4)^(k/3)`.
 */
export function computeRdMaturity(
  monthlyDepositMinor: number,
  annualRateBps: number,
  months: number,
): MaturityResult & { totalDepositedMinor: number } {
  const quarterly = annualRateBps / 4 / BPS_PER_UNIT;
  let factor = 0;
  for (let k = 1; k <= months; k++) factor += Math.pow(1 + quarterly, k / 3);
  const totalDepositedMinor = monthlyDepositMinor * months;
  const maturityMinor = applyRatio(monthlyDepositMinor, factor);
  return { maturityMinor, interestMinor: maturityMinor - totalDepositedMinor, totalDepositedMinor };
}

/**
 * PPF maturity: a deposit at the start of each year, interest compounded
 * annually on the yearly balance. (The real scheme credits interest on the
 * lowest balance between the 5th and month end; this is the usual
 * simplification.)
 */
export function computePpfMaturity(
  yearlyDepositMinor: number,
  annualRateBps: number,
  years: number,
): MaturityResult & { totalDepositedMinor: number } {
  const rate = annualRateBps / BPS_PER_UNIT;
  let factor = 0;
  for (let k = 1; k <= years; k++) factor += Math.pow(1 + rate, k);
  const totalDepositedMinor = yearlyDepositMinor * years;
  const maturityMinor = applyRatio(yearlyDepositMinor, factor);
  return { maturityMinor, interestMinor: maturityMinor - totalDepositedMinor, totalDepositedMinor };
}

export interface GstResult {
  baseMinor: number;
  gstMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  totalMinor: number;
}

/**
 * GST on an amount. `add`: `amountMinor` is the price before GST. `remove`:
 * it is the price including GST. CGST gets the rounded-down half so CGST and
 * SGST always add up to the GST.
 */
export function computeGst(
  amountMinor: number,
  gstRateBps: number,
  mode: "add" | "remove",
): GstResult {
  let baseMinor: number;
  let gstMinor: number;
  let totalMinor: number;
  if (mode === "add") {
    baseMinor = amountMinor;
    gstMinor = applyRatio(amountMinor, gstRateBps / BPS_PER_UNIT);
    totalMinor = baseMinor + gstMinor;
  } else {
    totalMinor = amountMinor;
    baseMinor = applyRatio(amountMinor, BPS_PER_UNIT / (BPS_PER_UNIT + gstRateBps));
    gstMinor = totalMinor - baseMinor;
  }
  const cgstMinor = Math.floor(gstMinor / 2);
  return { baseMinor, gstMinor, cgstMinor, sgstMinor: gstMinor - cgstMinor, totalMinor };
}
