import { getCategoryMapping, listCategoryMappings } from "../../db/queries/domain/import";
import { getCategoryByIdRow, listCategories } from "../../db/queries/domain/categories";

// Types

export interface CategorySuggestion {
  categoryId: number;
  categoryName: string;
  categoryType: "income" | "expense";
  /** 0.0 to 1.0 */
  confidence: number;
  source: "history" | "keyword";
}

// Single suggestion

/**
 * Suggests a category for a single transaction description.
 *
 * Priority:
 * 1. Exact match on normalizedPayee in category_mappings (confidence 1.0, source 'history').
 * 2. Partial match: any saved normalizedPayee is a substring of this description
 *    (confidence 0.7, source 'history'). Longest match wins.
 * 3. null if no confident match.
 *
 * A category is only suggested when its type matches `transactionSign`
 * (debit = expense, credit = income); the commit rejects any other pairing.
 */
export function suggestCategory(
  normalizedDescription: string,
  transactionSign: "debit" | "credit",
): CategorySuggestion | null {
  const desc = normalizedDescription.trim().toLowerCase();
  if (!desc) return null;
  // A refund from a known merchant is a credit: it cannot take the expense category.
  const expectedType = transactionSign === "debit" ? "expense" : "income";

  const exact = getCategoryMapping(desc);
  if (exact) {
    const category = getCategoryByIdRow(exact.categoryId);
    if (category && category.type === expectedType) {
      return {
        categoryId: category.id,
        categoryName: category.name,
        categoryType: category.type,
        confidence: 1.0,
        source: "history",
      };
    }
  }

  const allMappings = listCategoryMappings();
  let bestMatch: { categoryId: number; payeeLength: number; hitCount: number } | null = null;

  for (const mapping of allMappings) {
    const payee = mapping.normalizedPayee.trim().toLowerCase();
    if (payee && desc.includes(payee)) {
      // Prefer longer payee matches (more specific) and higher hit count
      if (
        !bestMatch ||
        payee.length > bestMatch.payeeLength ||
        (payee.length === bestMatch.payeeLength && mapping.hitCount > bestMatch.hitCount)
      ) {
        bestMatch = {
          categoryId: mapping.categoryId,
          payeeLength: payee.length,
          hitCount: mapping.hitCount,
        };
      }
    }
  }

  if (bestMatch) {
    const category = getCategoryByIdRow(bestMatch.categoryId);
    if (category && category.type === expectedType) {
      return {
        categoryId: category.id,
        categoryName: category.name,
        categoryType: category.type,
        confidence: 0.7,
        source: "history",
      };
    }
  }

  return null;
}

// Batch suggestions

/**
 * Suggests categories for a batch of descriptions in a single pass. More
 * efficient than calling `suggestCategory` per item because the mappings and
 * categories are loaded once.
 */
export function suggestCategories(
  items: Array<{ normalizedDescription: string; sign: "debit" | "credit" }>,
): Map<number, CategorySuggestion | null> {
  const result = new Map<number, CategorySuggestion | null>();
  if (items.length === 0) return result;

  const allMappings = listCategoryMappings();
  const allCategories = listCategories({ includeArchived: true });
  const categoryById = new Map(allCategories.map((c) => [c.id, c]));

  const payeeLookup = new Map(allMappings.map((m) => [m.normalizedPayee.trim().toLowerCase(), m]));

  for (let i = 0; i < items.length; i++) {
    const desc = items[i].normalizedDescription.trim().toLowerCase();
    const expectedType = items[i].sign === "debit" ? "expense" : "income";

    if (!desc) {
      result.set(i, null);
      continue;
    }

    const exact = payeeLookup.get(desc);
    if (exact) {
      const category = categoryById.get(exact.categoryId);
      if (category && category.type === expectedType) {
        result.set(i, {
          categoryId: category.id,
          categoryName: category.name,
          categoryType: category.type,
          confidence: 1.0,
          source: "history",
        });
        continue;
      }
    }

    let bestMatch: { categoryId: number; payeeLength: number; hitCount: number } | null = null;
    for (const mapping of allMappings) {
      const payee = mapping.normalizedPayee.trim().toLowerCase();
      if (payee && desc.includes(payee)) {
        if (
          !bestMatch ||
          payee.length > bestMatch.payeeLength ||
          (payee.length === bestMatch.payeeLength && mapping.hitCount > bestMatch.hitCount)
        ) {
          bestMatch = {
            categoryId: mapping.categoryId,
            payeeLength: payee.length,
            hitCount: mapping.hitCount,
          };
        }
      }
    }

    if (bestMatch) {
      const category = categoryById.get(bestMatch.categoryId);
      if (category && category.type === expectedType) {
        result.set(i, {
          categoryId: category.id,
          categoryName: category.name,
          categoryType: category.type,
          confidence: 0.7,
          source: "history",
        });
        continue;
      }
    }

    result.set(i, null);
  }

  return result;
}
