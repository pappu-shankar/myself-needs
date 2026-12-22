/**
 * The client-safe half of the `finance` module: types, constants and pure functions.
 * Nothing here may reach the database, Next.js server APIs or Node.
 */
export { numberCopies } from "./importers/identity";
export { parseStatement } from "./importers/parse-csv";
export type { ColumnMapping, ImportCandidate, StatementParseResult } from "./importers/types";
export {
  computeAmortizationSchedule,
  computeEmiAmount,
  computePrepaymentImpact,
  getCreditUtilization,
} from "./service/utility/loans";
export type { AmortizationRow } from "./service/utility/loans";
export {
  computeFdMaturity,
  computeGst,
  computePpfMaturity,
  computeRdMaturity,
  computeStepUpSipFutureValue,
  computeSwp,
} from "./service/utility/deposits";
export type { FdCompounding } from "./service/utility/deposits";
export {
  computeCagr,
  computeInflationAdjustedValue,
  computeIrr,
  computeLumpsumFutureValue,
  computeRealRateOfReturn,
  computeSipFutureValue,
  computeXirr,
} from "./service/utility/returns";
export {
  ACCOUNT_TYPES,
  ACCRUAL_TYPES,
  CASH_FLOW_TYPES,
  GOAL_KINDS,
  GOAL_PRIORITIES,
  INSURANCE_TYPES,
  INVESTMENT_TYPES,
  RECURRING_FREQUENCIES,
  STATUTORY_TAX_CURRENCY,
  TRANSACTION_TYPES,
  UNIT_PRICED_TYPES,
} from "./types";
export type {
  AccountType,
  CashFlowType,
  CategoryType,
  InvestmentType,
  TransactionType,
} from "./types";
export {
  PRICE_SCALE,
  formatUnits,
  fromRateBps,
  fromUnitsScaled,
  toRateBps,
} from "./service/utility/units";
