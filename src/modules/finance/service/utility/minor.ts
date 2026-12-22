import { toMinor } from "@/lib/format";
import { amountDecimalsError } from "@/lib/validation";
import { DomainError } from "@/modules/core/errors";

/**
 * A typed amount → minor units of `currency`, refusing one with more decimals
 * than the currency has rather than rounding it away: ¥1.5 or ₹10.005 is a
 * typo, and storing ¥2 or ₹10.01 would change what the person said. Forms
 * accept up to three decimals (`zAmountAnyCurrency`) because the currency is
 * usually only known here, from the account or rule.
 */
export function toMinorIn(amount: number, currency: string): number {
  const problem = amountDecimalsError(amount, currency);
  if (problem) throw new DomainError(`${problem}.`);
  return toMinor(amount, currency);
}
