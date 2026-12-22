import { normalizeDescription } from "../../../importers/parse-csv";
import { listCategorisedNarrations, vaultRevision } from "../../../db/queries/domain/ml";
import { predictNaiveBayes, trainNaiveBayes, type NaiveBayesModel } from "./naive-bayes";
import { tokenize } from "./tokenize";

/**
 * A category model learned from this vault's own categorised transactions.
 *
 * Trained on demand, never stored: it is a function of the ledger, so keeping
 * it on disk would only be a second copy of the user's data to protect.
 */

/** Most recent rows to learn from. Bounds training time on a large vault
 * (about 10 ms per 5,000 rows) and lets old habits age out. */
const MAX_TRAINING_ROWS = 20_000;
/** Below this the model has not seen enough to beat "no suggestion". */
const MIN_TRAINING_ROWS = 20;
/** Posterior the winner needs. High on purpose: the import review applies a
 * suggestion as the row's category, and a committed row becomes a payee rule. */
const MIN_PROBABILITY = 0.8;
/** The winning category must have seen one of the row's words at least this often. */
const MIN_SUPPORT = 2;
/** Shown below an exact rule's 1.0, so a learned guess never reads as certain. */
const MAX_CONFIDENCE = 0.95;

/**
 * Keyed on the vault connection object, not on a user or vault id: an entry
 * can only be reached from inside that vault's own request scope, and it is
 * garbage-collected with the connection when the vault is closed or locked.
 * This is the one sanctioned exception to "no module-level maps of vault
 * data" (docs/rules/coding.md), and the reason it is a WeakMap.
 */
const cache = new WeakMap<object, { revision: number; model: NaiveBayesModel }>();

/** Exported for the timing test; callers use `predictCategory`. */
export function trainCategoryModel(
  rows: ReadonlyArray<{ note: string; categoryId: number }>,
): NaiveBayesModel {
  return trainNaiveBayes(
    rows.map((row) => ({
      label: row.categoryId,
      tokens: tokenize(normalizeDescription(row.note)),
    })),
  );
}

function currentModel(): NaiveBayesModel {
  const { key, revision } = vaultRevision();
  const hit = cache.get(key);
  if (hit && hit.revision === revision) return hit.model;
  const model = trainCategoryModel(listCategorisedNarrations(MAX_TRAINING_ROWS));
  cache.set(key, { revision, model });
  return model;
}

export interface LearnedCategory {
  categoryId: number;
  confidence: number;
}

/**
 * Returns one predictor per call so a batch trains (or reads the cache) once.
 * `candidates` are the live categories of the row's type; the model never
 * picks anything outside them, so archived or wrong-type categories cannot be
 * suggested even if history is full of them.
 */
export function categoryPredictor(): (
  normalizedDescription: string,
  candidates: readonly number[],
) => LearnedCategory | null {
  const model = currentModel();
  if (model.documents < MIN_TRAINING_ROWS) return () => null;
  return (normalizedDescription, candidates) => {
    const tokens = tokenize(normalizedDescription);
    if (tokens.length === 0) return null;
    const prediction = predictNaiveBayes(model, tokens, candidates);
    if (
      !prediction ||
      prediction.probability < MIN_PROBABILITY ||
      prediction.support < MIN_SUPPORT
    ) {
      return null;
    }
    return {
      categoryId: prediction.label,
      confidence: Math.round(Math.min(prediction.probability, MAX_CONFIDENCE) * 100) / 100,
    };
  };
}
