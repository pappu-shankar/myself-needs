// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TransferPair {
  /** Index of the debit candidate. */
  debitIndex: number;
  /** Index of the credit candidate. */
  creditIndex: number;
  /** Confidence score (0.0–1.0). */
  confidence: number;
  /** Why we think it's a transfer. */
  reason: string;
}

// ---------------------------------------------------------------------------
// Transfer keywords and helpers
// ---------------------------------------------------------------------------

const TRANSFER_KEYWORDS = [
  "neft",
  "imps",
  "upi",
  "rtgs",
  "transfer",
  "trf",
  "fund transfer",
  "self transfer",
  "own account",
  "internal transfer",
] as const;

/** Returns 1 if the date strings (YYYY-MM-DD) are the same day, or within 1 day. */
function withinOneDay(dateA: string, dateB: string): boolean {
  const a = new Date(dateA + "T00:00:00Z");
  const b = new Date(dateB + "T00:00:00Z");
  return Math.abs(a.getTime() - b.getTime()) <= 86_400_000; // 1 day in ms
}

/** Extract anything that looks like a reference number (sequence of 8+ digits). */
function extractRefs(text: string): string[] {
  const matches = text.match(/\d{8,}/g);
  return matches ?? [];
}

/** Whether the description contains any transfer keyword. */
function hasTransferKeyword(text: string): boolean {
  const lower = text.toLowerCase();
  return TRANSFER_KEYWORDS.some((kw) => lower.includes(kw));
}

// ---------------------------------------------------------------------------
// Detection
// ---------------------------------------------------------------------------

/**
 * Detects potential internal transfers within a set of import candidates from
 * a single account. Looks for pairs that are likely opposite legs of the same
 * movement.
 *
 * Rules:
 * 1. Opposite signs (one debit, one credit).
 * 2. Same date or within 1 day.
 * 3. Same absolute amount (same currency — candidates are from one account).
 * 4. Description hints: NEFT/IMPS/UPI/transfer keywords, matching reference numbers.
 * 5. Each candidate appears in at most one pair.
 * 6. Higher confidence for matching references or transfer keywords.
 */
export function detectTransferPairs(
  candidates: Array<{
    date: string;
    signedAmountMinor: number;
    normalizedDescription: string;
    description: string;
  }>,
  _accountCurrency: string,
): TransferPair[] {
  const pairs: TransferPair[] = [];
  const used = new Set<number>();

  // Separate into debits (negative) and credits (positive)
  const debits: number[] = [];
  const credits: number[] = [];
  for (let i = 0; i < candidates.length; i++) {
    if (candidates[i].signedAmountMinor < 0) debits.push(i);
    else if (candidates[i].signedAmountMinor > 0) credits.push(i);
  }

  // Score each potential pairing and collect the best
  interface ScoredPair {
    debitIndex: number;
    creditIndex: number;
    score: number;
    reason: string;
  }
  const scored: ScoredPair[] = [];

  for (const di of debits) {
    const debit = candidates[di];
    const debitAbs = Math.abs(debit.signedAmountMinor);
    const debitRefs = extractRefs(debit.description);

    for (const ci of credits) {
      const credit = candidates[ci];
      const creditAbs = Math.abs(credit.signedAmountMinor);

      // Must have the same absolute amount
      if (debitAbs !== creditAbs) continue;

      // Must be within 1 day
      if (!withinOneDay(debit.date, credit.date)) continue;

      // Score the match
      let score = 0.4; // base: same amount + same/adjacent day
      const reasons: string[] = ["Same amount, same/adjacent date"];

      // Check for matching reference numbers
      const creditRefs = extractRefs(credit.description);
      const sharedRef = debitRefs.some((r) => creditRefs.includes(r));
      if (sharedRef) {
        score += 0.4;
        reasons.push("matching reference number");
      }

      // Check for transfer keywords in either description
      const debitHasKeyword = hasTransferKeyword(debit.description);
      const creditHasKeyword = hasTransferKeyword(credit.description);
      if (debitHasKeyword || creditHasKeyword) {
        score += 0.2;
        reasons.push("transfer keyword detected");
      }

      // Same day is slightly more confident than adjacent day
      if (debit.date === credit.date) {
        score += 0.05;
      }

      scored.push({
        debitIndex: di,
        creditIndex: ci,
        score: Math.min(score, 1.0),
        reason: reasons.join("; "),
      });
    }
  }

  // Greedy assignment: sort by score descending, assign each candidate at most once
  scored.sort((a, b) => b.score - a.score);

  for (const s of scored) {
    if (used.has(s.debitIndex) || used.has(s.creditIndex)) continue;
    used.add(s.debitIndex);
    used.add(s.creditIndex);
    pairs.push({
      debitIndex: s.debitIndex,
      creditIndex: s.creditIndex,
      confidence: s.score,
      reason: s.reason,
    });
  }

  return pairs;
}
