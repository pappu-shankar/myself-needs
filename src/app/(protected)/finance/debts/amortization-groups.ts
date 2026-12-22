import type { AmortizationRow } from "@/modules/finance/contracts";

export interface AmortizationYear {
  /** 1 for EMIs 1–12, 2 for 13–24, and so on. */
  year: number;
  firstPeriod: number;
  lastPeriod: number;
  interestMinor: number;
  principalMinor: number;
  /** Balance left after the year's last EMI. */
  closingBalanceMinor: number;
  rows: AmortizationRow[];
}

/** The schedule in twelve-EMI years, so a phone can fold a long loan year by year. */
export function groupByYear(rows: readonly AmortizationRow[]): AmortizationYear[] {
  const years: AmortizationYear[] = [];
  for (const row of rows) {
    const year = Math.floor((row.period - 1) / 12) + 1;
    let current = years.at(-1);
    if (!current || current.year !== year) {
      current = {
        year,
        firstPeriod: row.period,
        lastPeriod: row.period,
        interestMinor: 0,
        principalMinor: 0,
        closingBalanceMinor: row.closingBalanceMinor,
        rows: [],
      };
      years.push(current);
    }
    current.lastPeriod = row.period;
    current.interestMinor += row.interestMinor;
    current.principalMinor += row.principalMinor;
    current.closingBalanceMinor = row.closingBalanceMinor;
    current.rows.push(row);
  }
  return years;
}
