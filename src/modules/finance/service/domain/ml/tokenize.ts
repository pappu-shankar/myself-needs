/**
 * Turns a bank narration into the words a category can be learned from.
 *
 * Statement text is mostly noise around one or two merchant words:
 * `UPI/SWIGGY/412345678901/ok axis bank`. Digits carry reference numbers that
 * never repeat, so they are dropped whole; rail and bank boilerplate is common
 * to every category, so it only dilutes the evidence. Adjacent-word pairs are
 * kept as well, so "indian oil" and "indian railways" are told apart.
 */

const NOISE = new Set([
  // Payment rails and narration boilerplate
  "upi",
  "neft",
  "imps",
  "rtgs",
  "nach",
  "ach",
  "ecs",
  "pos",
  "atm",
  "txn",
  "ref",
  "refno",
  "utr",
  "payment",
  "paid",
  "pay",
  "purchase",
  "transfer",
  "debit",
  "credit",
  "card",
  "ecom",
  "online",
  "via",
  "from",
  "for",
  "the",
  "and",
  "bank",
  "ltd",
  "pvt",
  "private",
  "limited",
  "india",
  "www",
  "com",
  // UPI handle suffixes
  "okaxis",
  "okhdfcbank",
  "okicici",
  "oksbi",
  "ybl",
  "ibl",
  "axl",
  "apl",
]);

const MIN_WORD_LENGTH = 3;

/** Lowercase merchant-ish words plus `a_b` bigrams; empty when nothing useful is left. */
export function tokenize(text: string): string[] {
  const words = text
    .toLowerCase()
    // A word with a digit in it is a reference (`hdfc0001234`, `ord12`), never a merchant.
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= MIN_WORD_LENGTH && !/\p{N}/u.test(w) && !NOISE.has(w));
  const tokens = [...words];
  for (let i = 1; i < words.length; i++) tokens.push(`${words[i - 1]}_${words[i]}`);
  return tokens;
}
