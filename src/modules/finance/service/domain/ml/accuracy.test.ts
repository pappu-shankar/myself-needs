import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { normalizeDescription } from "../../../importers/parse-csv";
import { upsertCategoryMapping } from "../../../db/queries/domain/import";
import { createAccount } from "../accounts";
import { createCategory } from "../categories";
import { createTransaction } from "../transactions";
import { suggestCategories } from "../categorize";
import { trainCategoryModel } from "./category-model";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

/**
 * Offline accuracy check on a seeded, statement-shaped history: twelve months
 * of narrations with fresh reference numbers on every row, a few merchants that
 * only ever appear after the split, an ambiguous merchant filed two ways, and
 * some mislabelled rows. Train on the first ten months, test on the last two.
 * The figures are printed (console.warn, the only level lint allows) so a
 * change to the tokeniser or the gate shows its effect in the test log.
 */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Kind = "expense" | "income";
const CATEGORIES: Record<string, { type: Kind; merchants: string[]; unseen?: string[] }> = {
  Dining: {
    type: "expense",
    merchants: ["SWIGGY", "ZOMATO", "DOMINOS PIZZA", "STARBUCKS COFFEE", "CHAI POINT"],
    unseen: ["THE BOWL COMPANY"],
  },
  Groceries: {
    type: "expense",
    merchants: ["BIGBASKET", "DMART", "BLINKIT", "ZEPTO", "MORE SUPERMARKET"],
  },
  Transport: {
    type: "expense",
    merchants: ["UBER RIDES", "OLA CABS", "RAPIDO", "IRCTC TICKET", "NAMMA METRO"],
  },
  Fuel: {
    type: "expense",
    merchants: ["INDIAN OIL", "HP PETROL PUMP", "BHARAT PETROLEUM", "SHELL FUEL"],
  },
  Utilities: {
    type: "expense",
    merchants: ["BESCOM ELECTRICITY", "AIRTEL POSTPAID", "JIO RECHARGE", "ACT FIBERNET"],
    unseen: ["BWSSB WATER"],
  },
  Shopping: { type: "expense", merchants: ["AMAZON", "FLIPKART", "MYNTRA", "AJIO", "DECATHLON"] },
  Entertainment: {
    type: "expense",
    merchants: ["NETFLIX.COM", "BOOKMYSHOW", "SPOTIFY", "PVR CINEMAS"],
  },
  Health: { type: "expense", merchants: ["APOLLO PHARMACY", "PRACTO", "MEDPLUS", "CULT FIT"] },
  Salary: { type: "income", merchants: ["ACME TECHNOLOGIES SALARY"] },
  Interest: { type: "income", merchants: ["SB INTEREST CREDIT"] },
  Refunds: { type: "income", merchants: ["AMAZON REFUND", "FLIPKART REFUND"] },
};
const CITIES = ["BANGALORE", "BENGALURU", "MUMBAI", "PUNE"];
const HANDLES = ["okaxis", "ybl", "okhdfcbank", "paytm"];

interface Row {
  date: string;
  description: string;
  category: string;
  type: Kind;
}

function seededHistory(): Row[] {
  const random = mulberry32(58);
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const digits = (n: number) => Array.from({ length: n }, () => Math.floor(random() * 10)).join("");
  const narrate = (merchant: string) =>
    pick([
      () => `UPI/${merchant}/${digits(12)}/${pick(HANDLES)}`,
      () => `POS ${digits(4)}XXXXXX${digits(4)} ${merchant} ${pick(CITIES)}`,
      () => `${merchant} ${pick(CITIES)} REF${digits(8)}`,
      () => `NEFT-${digits(10)}-${merchant}`,
    ])();
  const names = Object.keys(CATEGORIES);
  const rows: Row[] = [];
  for (let month = 1; month <= 12; month++) {
    const mm = String(month).padStart(2, "0");
    // Fixed monthly rows a payee rule handles well: same narration every time.
    rows.push({
      date: `2025-${mm}-01`,
      description: "SB INTEREST CREDIT",
      category: "Interest",
      type: "income",
    });
    rows.push({
      date: `2025-${mm}-28`,
      description: "ACME TECHNOLOGIES SALARY",
      category: "Salary",
      type: "income",
    });
    for (let n = 0; n < 60; n++) {
      const name = pick(names.filter((c) => CATEGORIES[c].type === "expense" || random() < 0.15));
      const spec = CATEGORIES[name];
      const late = month > 10;
      const merchant =
        late && spec.unseen && random() < 0.3 ? pick(spec.unseen) : pick(spec.merchants);
      let category = name;
      // Amazon Fresh orders are filed as groceries some of the time.
      if (merchant === "AMAZON" && random() < 0.2) category = "Groceries";
      // A few rows are simply mis-filed, the way real history is.
      if (random() < 0.03) {
        category = pick(names.filter((c) => CATEGORIES[c].type === spec.type));
      }
      const day = String(1 + Math.floor(random() * 27)).padStart(2, "0");
      rows.push({
        date: `2025-${mm}-${day}`,
        description: narrate(merchant),
        category,
        type: spec.type,
      });
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}

describe("learned categorisation accuracy (seeded history)", () => {
  it("beats payee rules alone on held-out months and is never worse", () => {
    const account = createAccount({ name: "Savings", type: "checking", currency: "INR" });
    const ids = new Map(
      Object.entries(CATEGORIES).map(([name, spec]) => [
        name,
        createCategory({ name, type: spec.type }).id,
      ]),
    );
    const history = seededHistory();
    const train = history.filter((r) => r.date < "2025-11-01");
    const test = history.filter((r) => r.date >= "2025-11-01");

    // Rules exactly as an import commit leaves them: one mapping per normalised narration.
    for (const row of train)
      upsertCategoryMapping(normalizeDescription(row.description), ids.get(row.category)!);
    const items = test.map((r) => ({
      normalizedDescription: normalizeDescription(r.description),
      sign: (r.type === "expense" ? "debit" : "credit") as "debit" | "credit",
    }));
    const score = (suggestions: ReturnType<typeof suggestCategories>) =>
      test.filter((r, i) => suggestions.get(i)?.categoryId === ids.get(r.category)).length /
      test.length;

    const rulesOnly = score(suggestCategories(items));

    for (const row of train) {
      createTransaction({
        type: row.type,
        accountId: account.id,
        categoryId: ids.get(row.category)!,
        amountMinor: 10_000,
        date: row.date,
        note: row.description,
      });
    }
    const blended = suggestCategories(items);
    const withModel = score(blended);

    const learned = test.flatMap((r, i) => {
      const s = blended.get(i);
      return s?.source === "model" ? [s.categoryId === ids.get(r.category)] : [];
    });
    const precision = learned.filter(Boolean).length / learned.length;

    console.warn(
      `[F-58] held-out top-1: rules only ${(rulesOnly * 100).toFixed(1)}%, ` +
        `rules + model ${(withModel * 100).toFixed(1)}% (${test.length} rows; ` +
        `model filled ${learned.length}, ${(precision * 100).toFixed(1)}% correct)`,
    );
    expect(withModel).toBeGreaterThanOrEqual(rulesOnly);
    expect(withModel).toBeGreaterThan(rulesOnly + 0.3);
    // The gate is for precision: a learned suggestion is applied to the row.
    expect(precision).toBeGreaterThan(0.85);
  });

  it("trains on 5,000 rows in about 50 ms (loose bound for slow machines)", () => {
    const rows = seededHistory();
    const big = Array.from({ length: 5000 }, (_, i) => ({
      note: rows[i % rows.length].description,
      categoryId: i % 11,
    }));
    // Median of a few runs: the first one also pays for JIT warm-up.
    const times = Array.from({ length: 5 }, () => {
      const start = performance.now();
      expect(trainCategoryModel(big).documents).toBe(5000);
      return performance.now() - start;
    }).sort((a, b) => a - b);
    const median = times[2];
    console.warn(
      `[F-58] trained on 5,000 rows: median ${median.toFixed(1)} ms, worst ${times.at(-1)!.toFixed(1)} ms`,
    );
    // Target is 50 ms; the assertion leaves room for a loaded CI machine.
    expect(median).toBeLessThan(150);
  });
});
