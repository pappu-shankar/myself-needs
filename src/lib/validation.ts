import { z } from "zod";
import { HEX_COLOR_PATTERN } from "./hex-color";
import { currencyDecimals } from "./format";

/** The most decimals any ISO 4217 currency in use has (KWD, BHD, OMR). */
const MAX_CURRENCY_DECIMALS = 3;

/**
 * Shared Zod building blocks for Server Action inputs. FormData arrives as
 * strings with blanks already turned into `undefined` (see `formDataToObject`),
 * so "required" means "present" and optional fields simply use `.optional()`.
 */

export const zId = z.coerce
  .number({ error: "Missing or invalid id" })
  .int({ error: "Missing or invalid id" })
  .positive({ error: "Missing or invalid id" });

export const zIsoDate = z.iso.date({ error: "Enter a valid date" });

/** Any finite number (negatives allowed). */
export const zNumber = z.coerce
  .number({ error: "Enter a number" })
  .refine(Number.isFinite, "Enter a number");

export const zPositiveNumber = zNumber.refine((n) => n > 0, "Must be more than zero");

/**
 * Whether `n` has no more than `decimals` decimal places. Compared as the
 * nearest double to the rounded decimal, so 1234.56 passes for two places even
 * though it is not exact in binary, and it holds for large amounts too.
 */
function hasAtMostDecimals(n: number, decimals: number): boolean {
  return Number(n.toFixed(decimals)) === n;
}

/**
 * Why `amount` is not a valid amount of `currency`, or null when it is: a JPY
 * amount is whole yen, an INR one has at most two decimals, a KWD one three.
 * For actions that learn the currency from a record (the account, the rule)
 * after the form is parsed.
 */
export function amountDecimalsError(amount: number, currency: string): string | null {
  const decimals = currencyDecimals(currency);
  if (hasAtMostDecimals(amount, decimals)) return null;
  return decimals === 0
    ? `${currency} amounts are whole numbers`
    : `${currency} amounts use at most ${decimals} decimal place${decimals === 1 ? "" : "s"}`;
}

/** Money in a currency known when the schema is built: finite, in its own decimals. */
export function zAmountIn(currency: string) {
  return zNumber.superRefine((n, ctx) => {
    const message = amountDecimalsError(n, currency);
    if (message) ctx.addIssue({ code: "custom", message });
  });
}

/** Money in rupees: finite, at most two decimal places. */
export const zAmount = zNumber.refine(
  (n) => hasAtMostDecimals(n, 2),
  "Use at most two decimal places",
);

export const zPositiveAmount = zAmount.refine((n) => n > 0, "Must be more than zero");

/**
 * Money whose currency the action looks up (the account's, the rule's): finite,
 * with no more decimals than any currency has (three, e.g. KWD). The action then
 * checks the currency's own decimals with `amountDecimalsError`.
 */
export const zAmountAnyCurrency = zNumber.refine(
  (n) => hasAtMostDecimals(n, MAX_CURRENCY_DECIMALS),
  `Use at most ${MAX_CURRENCY_DECIMALS} decimal places`,
);

export const zPositiveAmountAnyCurrency = zAmountAnyCurrency.refine(
  (n) => n > 0,
  "Must be more than zero",
);

/** Percentage entered as a number like 7.5 (not 0.075). */
export const zPercent = zNumber.refine((n) => n >= 0 && n <= 100, "Must be between 0 and 100");

/** Required free text, trimmed. */
export function zText(label: string, max = 200) {
  return z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);
}

/** Optional free text, trimmed; blank becomes undefined. */
export function zOptionalText(max = 1000) {
  return z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .optional()
    .transform((value) => (value ? value : undefined));
}

/** HTML checkbox: present ("on") = true, absent = false. */
export const zCheckbox = z
  .union([z.literal("on"), z.literal("true"), z.boolean()])
  .optional()
  .transform((value) => value === "on" || value === "true" || value === true);

/** A `#rrggbb` colour, either case. */
export function zHexColor(message = "Pick a colour in #rrggbb format") {
  return z.string({ error: message }).regex(HEX_COLOR_PATTERN, message);
}
