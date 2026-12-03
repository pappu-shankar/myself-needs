import { describe, it, expect } from "vitest";
import { detectTransferPairs } from "./transfer-detect";

function candidate(overrides: {
  date?: string;
  signedAmountMinor?: number;
  normalizedDescription?: string;
  description?: string;
}) {
  return {
    date: overrides.date ?? "2026-03-15",
    signedAmountMinor: overrides.signedAmountMinor ?? -500_00,
    normalizedDescription: overrides.normalizedDescription ?? "test txn",
    description: overrides.description ?? "Test Txn",
  };
}

describe("detectTransferPairs", () => {
  it("pairs two candidates with opposite signs, same absolute amount, same date", () => {
    const candidates = [
      candidate({ signedAmountMinor: -10_000, description: "NEFT to savings" }),
      candidate({ signedAmountMinor: 10_000, description: "NEFT from checking" }),
    ];

    const pairs = detectTransferPairs(candidates, "INR");

    expect(pairs).toHaveLength(1);
    expect(pairs[0].debitIndex).toBe(0);
    expect(pairs[0].creditIndex).toBe(1);
    expect(pairs[0].confidence).toBeGreaterThan(0);
  });

  it("does not pair candidates with different absolute amounts", () => {
    const candidates = [
      candidate({ signedAmountMinor: -10_000 }),
      candidate({ signedAmountMinor: 5_000 }),
    ];

    const pairs = detectTransferPairs(candidates, "INR");
    expect(pairs).toHaveLength(0);
  });

  it("does not pair candidates with the same sign", () => {
    const candidates = [
      candidate({ signedAmountMinor: -10_000, description: "NEFT out 1" }),
      candidate({ signedAmountMinor: -10_000, description: "NEFT out 2" }),
    ];

    const pairs = detectTransferPairs(candidates, "INR");
    expect(pairs).toHaveLength(0);
  });

  it("pairs candidates that are 1 day apart", () => {
    const candidates = [
      candidate({ date: "2026-03-15", signedAmountMinor: -10_000 }),
      candidate({ date: "2026-03-16", signedAmountMinor: 10_000 }),
    ];

    const pairs = detectTransferPairs(candidates, "INR");
    expect(pairs).toHaveLength(1);
    // Adjacent day has lower confidence than same day (no bonus 0.05)
    expect(pairs[0].confidence).toBeGreaterThan(0);
  });

  it("same-day pairs have higher confidence than adjacent-day pairs", () => {
    const sameDayCandidates = [
      candidate({ date: "2026-03-15", signedAmountMinor: -10_000 }),
      candidate({ date: "2026-03-15", signedAmountMinor: 10_000 }),
    ];

    const adjDayCandidates = [
      candidate({ date: "2026-03-15", signedAmountMinor: -10_000 }),
      candidate({ date: "2026-03-16", signedAmountMinor: 10_000 }),
    ];

    const sameDayPairs = detectTransferPairs(sameDayCandidates, "INR");
    const adjDayPairs = detectTransferPairs(adjDayCandidates, "INR");

    expect(sameDayPairs).toHaveLength(1);
    expect(adjDayPairs).toHaveLength(1);
    expect(sameDayPairs[0].confidence).toBeGreaterThan(adjDayPairs[0].confidence);
  });

  it("does not pair candidates 3+ days apart", () => {
    const candidates = [
      candidate({ date: "2026-03-15", signedAmountMinor: -10_000 }),
      candidate({ date: "2026-03-18", signedAmountMinor: 10_000 }),
    ];

    const pairs = detectTransferPairs(candidates, "INR");
    expect(pairs).toHaveLength(0);
  });

  it("boosts confidence when NEFT/UPI keywords are present", () => {
    const withKeywords = [
      candidate({ signedAmountMinor: -10_000, description: "NEFT transfer to savings 12345678" }),
      candidate({ signedAmountMinor: 10_000, description: "NEFT credit from checking 12345678" }),
    ];

    const withoutKeywords = [
      candidate({ signedAmountMinor: -10_000, description: "payment to vendor 99887766" }),
      candidate({ signedAmountMinor: 10_000, description: "credit from client 11223344" }),
    ];

    const kwPairs = detectTransferPairs(withKeywords, "INR");
    const noKwPairs = detectTransferPairs(withoutKeywords, "INR");

    expect(kwPairs).toHaveLength(1);
    expect(noKwPairs).toHaveLength(1);
    expect(kwPairs[0].confidence).toBeGreaterThan(noKwPairs[0].confidence);
  });

  it("boosts confidence when matching reference numbers are present", () => {
    const sharedRef = [
      candidate({ signedAmountMinor: -10_000, description: "Transfer ref 12345678" }),
      candidate({ signedAmountMinor: 10_000, description: "Credit ref 12345678" }),
    ];

    const differentRefs = [
      candidate({ signedAmountMinor: -10_000, description: "Transfer ref 12345678" }),
      candidate({ signedAmountMinor: 10_000, description: "Credit ref 87654321" }),
    ];

    const sharedPairs = detectTransferPairs(sharedRef, "INR");
    const diffPairs = detectTransferPairs(differentRefs, "INR");

    expect(sharedPairs).toHaveLength(1);
    expect(diffPairs).toHaveLength(1);
    expect(sharedPairs[0].confidence).toBeGreaterThan(diffPairs[0].confidence);
  });

  it("each candidate appears in at most one pair (greedy assignment)", () => {
    // One debit, two credits with the same amount — only one pair should form
    const candidates = [
      candidate({ signedAmountMinor: -10_000, description: "Debit NEFT" }),
      candidate({ signedAmountMinor: 10_000, description: "Credit NEFT A" }),
      candidate({ signedAmountMinor: 10_000, description: "Credit B" }),
    ];

    const pairs = detectTransferPairs(candidates, "INR");

    expect(pairs).toHaveLength(1);
    // The used set prevents the second credit from being paired
    const usedIndices = new Set([pairs[0].debitIndex, pairs[0].creditIndex]);
    expect(usedIndices.size).toBe(2);
  });

  it("returns an empty array when no candidates are provided", () => {
    const pairs = detectTransferPairs([], "INR");
    expect(pairs).toHaveLength(0);
  });

  it("skips zero-amount candidates (neither debit nor credit)", () => {
    const candidates = [candidate({ signedAmountMinor: 0 }), candidate({ signedAmountMinor: 0 })];

    const pairs = detectTransferPairs(candidates, "INR");
    expect(pairs).toHaveLength(0);
  });

  it("includes the reason string explaining the match", () => {
    const candidates = [
      candidate({ signedAmountMinor: -10_000, description: "UPI transfer ref 12345678" }),
      candidate({ signedAmountMinor: 10_000, description: "UPI credit ref 12345678" }),
    ];

    const pairs = detectTransferPairs(candidates, "INR");

    expect(pairs).toHaveLength(1);
    expect(pairs[0].reason).toContain("Same amount");
    expect(pairs[0].reason).toContain("transfer keyword");
    expect(pairs[0].reason).toContain("matching reference number");
  });
});
