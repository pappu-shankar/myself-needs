/**
 * The tax service, split by concern and re-exported here so callers keep one
 * import path: deductions (80C/80D), capital gains, and the regime comparison.
 * Statutory FX conversion is shared by all three (`tax-statutory-fx.ts`).
 */
export * from "./tax-deductions";
export * from "./capital-gains-lots";
export * from "./capital-gains";
export * from "./tax-regime";
