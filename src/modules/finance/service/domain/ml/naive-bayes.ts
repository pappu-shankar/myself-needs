/**
 * Multinomial naive Bayes over word counts, with Laplace smoothing.
 *
 * Chosen because it trains in one pass (a few milliseconds for thousands of
 * rows), needs no model file or dependency, and its evidence is countable: a
 * suggestion can be refused when the winning label has barely seen the words.
 */

interface LabelStats {
  documents: number;
  tokenTotal: number;
  tokens: Map<string, number>;
}

export interface NaiveBayesModel {
  labels: Map<number, LabelStats>;
  vocabulary: Set<string>;
  documents: number;
}

export interface Prediction {
  label: number;
  /** Posterior over the candidate labels only, 0..1. */
  probability: number;
  /** The most times any of the input's words was seen under `label`. */
  support: number;
}

export function trainNaiveBayes(
  examples: Iterable<{ label: number; tokens: readonly string[] }>,
): NaiveBayesModel {
  const labels = new Map<number, LabelStats>();
  const vocabulary = new Set<string>();
  let documents = 0;
  for (const { label, tokens } of examples) {
    if (tokens.length === 0) continue;
    documents++;
    let stats = labels.get(label);
    if (!stats) {
      stats = { documents: 0, tokenTotal: 0, tokens: new Map() };
      labels.set(label, stats);
    }
    stats.documents++;
    stats.tokenTotal += tokens.length;
    for (const token of tokens) {
      stats.tokens.set(token, (stats.tokens.get(token) ?? 0) + 1);
      vocabulary.add(token);
    }
  }
  return { labels, vocabulary, documents };
}

/**
 * The most likely of `candidates` for these tokens, or null when none of the
 * tokens was ever seen. Words the model has never met are ignored rather than
 * smoothed in: they say nothing about any label, and counting them only pulls
 * every posterior towards the prior.
 */
export function predictNaiveBayes(
  model: NaiveBayesModel,
  tokens: readonly string[],
  candidates: Iterable<number>,
  alpha = 1,
): Prediction | null {
  const known = tokens.filter((t) => model.vocabulary.has(t));
  if (known.length === 0) return null;
  const vocabularySize = model.vocabulary.size;

  const scored: Array<{ label: number; logScore: number; support: number }> = [];
  for (const label of candidates) {
    const stats = model.labels.get(label);
    if (!stats) continue;
    const denominator = Math.log(stats.tokenTotal + alpha * vocabularySize);
    let logScore = Math.log(stats.documents / model.documents);
    let support = 0;
    for (const token of known) {
      const count = stats.tokens.get(token) ?? 0;
      if (count > support) support = count;
      logScore += Math.log(count + alpha) - denominator;
    }
    scored.push({ label, logScore, support });
  }
  if (scored.length === 0) return null;

  // Softmax in log space so long narrations do not underflow to zero.
  const best = scored.reduce((a, b) => (b.logScore > a.logScore ? b : a));
  const total = scored.reduce((sum, s) => sum + Math.exp(s.logScore - best.logScore), 0);
  return { label: best.label, probability: 1 / total, support: best.support };
}
