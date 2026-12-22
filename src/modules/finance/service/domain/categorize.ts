import { listCategoryMappings } from "../../db/queries/domain/import";
import { listCategories } from "../../db/queries/domain/categories";

// Types

export interface CategorySuggestion {
  categoryId: number;
  categoryName: string;
  categoryType: "income" | "expense";
  /** 0.0 to 1.0 */
  confidence: number;
  source: "history" | "keyword";
}

// Batch suggestions

/**
 * Suggests categories for a batch of descriptions in a single pass; the mappings
 * and categories are loaded once.
 *
 * Priority per item:
 * 1. Exact match on normalizedPayee in category_mappings (confidence 1.0, source 'history').
 * 2. Partial match: any saved normalizedPayee is a substring of this description
 *    (confidence 0.7, source 'history'). Longest match wins, then the higher hit count.
 * 3. null if no confident match.
 *
 * A category is only suggested when its type matches the sign (debit = expense,
 * credit = income) and it is not archived; the commit rejects anything else.
 */
export function suggestCategories(
  items: Array<{ normalizedDescription: string; sign: "debit" | "credit" }>,
): Map<number, CategorySuggestion | null> {
  const result = new Map<number, CategorySuggestion | null>();
  if (items.length === 0) return result;

  const allMappings = listCategoryMappings();
  // Archived categories are left out: the commit refuses them, so suggesting one
  // would only set the user up for a rejected import.
  const categoryById = new Map(listCategories().map((c) => [c.id, c]));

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
