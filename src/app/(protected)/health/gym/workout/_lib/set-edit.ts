import type { WorkoutSet } from "@/modules/health";
import type { ExerciseMode, SetRecord } from "@/modules/health/contracts";
import type { SetValues } from "../_hooks/use-workout-sets";
import { requiredField, type FieldSpec, type SetField } from "./set-input";

/** Text typed into a set row's fields, by field, not yet saved. */
export type Edits = Partial<Record<SetField, string>>;

/** `prev` without the saved edits — unless the user has typed something newer since. */
export function dropSavedEdits(prev: Edits, saved: Edits): Edits {
  const next = { ...prev };
  for (const [field, text] of Object.entries(saved) as [SetField, string][]) {
    if (next[field] === text) delete next[field];
  }
  return next;
}

/**
 * Whether a parsed value matches what is stored. Weights compare as shown:
 * retyping "220.5" lb must not nudge a stored 100 kg.
 */
export function isUnchanged(
  spec: FieldSpec,
  parsed: number | null,
  set: Pick<WorkoutSet, SetField>,
): boolean {
  return spec.field === "weightKg"
    ? spec.format(parsed) === spec.format(set.weightKg)
    : parsed === set[spec.field];
}

/**
 * The values ✓ logs, with whatever is on screen: untouched fields send the
 * stored value as is (a round trip through the display unit would shift it by
 * a few grams), an empty field falls back to last session's value. `problems`
 * lists fields that don't parse, plus the required amount when it is missing.
 */
export function buildCompletion(input: {
  fields: readonly FieldSpec[];
  edits: Edits;
  set: Pick<WorkoutSet, SetField>;
  previous: Pick<SetRecord, SetField> | null;
  mode: ExerciseMode;
}): { values: SetValues; problems: Edits } {
  const { fields, edits, set, previous, mode } = input;
  const values: SetValues = {};
  const problems: Edits = {};
  for (const spec of fields) {
    const text = edits[spec.field];
    if (text === undefined) {
      values[spec.field] = set[spec.field] ?? previous?.[spec.field] ?? null;
      continue;
    }
    const parsed = spec.parse(text);
    if (!parsed.ok) {
      problems[spec.field] = parsed.error;
      continue;
    }
    values[spec.field] = parsed.value ?? previous?.[spec.field] ?? null;
  }
  const required = requiredField(mode);
  const hasAmount = values[required] != null || (mode === "cardio" && values.distanceKm != null);
  if (!problems[required] && !hasAmount) {
    problems[required] =
      mode === "reps" ? "Enter the reps you did first." : "Enter how long it took first.";
  }
  return { values, problems };
}

/** The weight the plate calculator should use: what is typed, else last time's. */
export function plateWeight(
  fields: readonly FieldSpec[],
  textOf: (spec: FieldSpec) => string,
  previous: Pick<SetRecord, "weightKg"> | null,
): number | null {
  const spec = fields.find((f) => f.field === "weightKg");
  const typed = spec ? spec.parse(textOf(spec)) : null;
  return typed?.ok && typed.value !== null ? typed.value : (previous?.weightKg ?? null);
}
