import type { CategorySuggestion } from "./statement-types";

/**
 * A suggested category and where it came from. A rule is the user's own
 * earlier choice for this exact payee; a learned one is a guess from words in
 * their history, so it says so and is worth a second look.
 */
export function SuggestedCategory({ suggestion }: { suggestion: CategorySuggestion }) {
  const learned = suggestion.source === "model";
  return (
    <span className="normal-case">
      {suggestion.categoryName}
      <span className="text-muted-foreground">
        {learned ? " · learned from your history" : " · rule"}
      </span>
      <span className="sr-only"> ({Math.round(suggestion.confidence * 100)}% confidence)</span>
    </span>
  );
}
