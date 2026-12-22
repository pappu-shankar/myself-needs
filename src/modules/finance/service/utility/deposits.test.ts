import { describe, expect, it } from "vitest";
import {
  computeFdMaturity,
  computeGst,
  computePpfMaturity,
  computeRdMaturity,
  computeStepUpSipFutureValue,
  computeSwp,
} from "./deposits";
import { computeSipFutureValue } from "./returns";

describe("computeStepUpSipFutureValue", () => {
  it("equals the plain SIP when the step-up is zero", () => {
    const plain = computeSipFutureValue(1_000_000, 1200, 10);
    expect(computeStepUpSipFutureValue(1_000_000, 0, 1200, 10)).toEqual(plain);
  });

  it("invests 100 then 110 a month over two years at 0% growth", () => {
    // 12 x 100 + 12 x 110 = 2520 rupees.
    const r = computeStepUpSipFutureValue(10_000, 1000, 0, 2);
    expect(r.totalInvestedMinor).toBe(252_000);
    expect(r.futureValueMinor).toBe(252_000);
    expect(r.totalGainMinor).toBe(0);
  });

  it("returns zeros for zero years", () => {
    expect(computeStepUpSipFutureValue(10_000, 1000, 1200, 0).futureValueMinor).toBe(0);
  });
});

describe("computeSwp", () => {
  it("leaves the corpus untouched when interest equals the withdrawal", () => {
    // 1% a month on 1000 rupees is 10 rupees, withdrawn at month end.
    const r = computeSwp(100_000, 1_000, 1200, 1);
    expect(r.remainingMinor).toBe(100_000);
    expect(r.totalWithdrawnMinor).toBe(12_000);
    expect(r.depletedInMonth).toBeNull();
  });

  it("runs out in month 3 at 0% growth with 250 withdrawn from 600", () => {
    const r = computeSwp(60_000, 25_000, 0, 1);
    expect(r.depletedInMonth).toBe(3);
    expect(r.totalWithdrawnMinor).toBe(60_000);
    expect(r.remainingMinor).toBe(0);
  });
});

describe("computeFdMaturity", () => {
  it("compounds yearly: 1000 at 10% for 2 years is 1210", () => {
    expect(computeFdMaturity(100_000, 1000, 24, 1)).toEqual({
      maturityMinor: 121_000,
      interestMinor: 21_000,
    });
  });

  it("simple interest: 1000 at 10% for 18 months is 1150", () => {
    expect(computeFdMaturity(100_000, 1000, 18, 0).maturityMinor).toBe(115_000);
  });

  it("quarterly: 1000 at 8% for 1 year is 1000 x 1.02^4", () => {
    expect(computeFdMaturity(100_000, 800, 12, 4).maturityMinor).toBe(108_243);
  });
});

describe("computeRdMaturity", () => {
  it("returns the deposits when the rate is 0", () => {
    expect(computeRdMaturity(50_000, 0, 12)).toEqual({
      maturityMinor: 600_000,
      interestMinor: 0,
      totalDepositedMinor: 600_000,
    });
  });

  it("matches the hand sum for 3 months at 4%", () => {
    // 1.01^(1/3) + 1.01^(2/3) + 1.01 = 3.0199779 on a 1000 deposit.
    const r = computeRdMaturity(100_000, 400, 3);
    expect(r.maturityMinor).toBe(301_998);
    expect(r.interestMinor).toBe(1_998);
  });
});

describe("computePpfMaturity", () => {
  it("deposits at the start of each year: 1000 at 10% for 2 years is 2310", () => {
    expect(computePpfMaturity(100_000, 1000, 2)).toEqual({
      maturityMinor: 231_000,
      interestMinor: 31_000,
      totalDepositedMinor: 200_000,
    });
  });
});

describe("computeGst", () => {
  it("adds 18% to 100", () => {
    expect(computeGst(10_000, 1800, "add")).toEqual({
      baseMinor: 10_000,
      gstMinor: 1_800,
      cgstMinor: 900,
      sgstMinor: 900,
      totalMinor: 11_800,
    });
  });

  it("removes 18% from 118", () => {
    expect(computeGst(11_800, 1800, "remove")).toEqual({
      baseMinor: 10_000,
      gstMinor: 1_800,
      cgstMinor: 900,
      sgstMinor: 900,
      totalMinor: 11_800,
    });
  });

  it("keeps CGST + SGST equal to GST on an odd paisa", () => {
    const r = computeGst(10_100, 500, "add"); // 505 paise
    expect(r.gstMinor).toBe(505);
    expect(r.cgstMinor + r.sgstMinor).toBe(505);
  });
});
