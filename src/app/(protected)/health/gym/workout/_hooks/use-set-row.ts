import { useState } from "react";
import type { WorkoutSet } from "@/modules/health";
import type { EffortScale, ExerciseMode, SetRecord } from "@/modules/health/contracts";
import type { FieldSpec, SetField } from "../_lib/set-input";
import { buildCompletion, dropSavedEdits, isUnchanged, type Edits } from "../_lib/set-edit";
import type { ActionResult, CompleteExtras, SetValues } from "./use-workout-sets";

export interface SetRowHandlers {
  onSave: (setId: number, values: SetValues) => Promise<ActionResult>;
  onComplete: (
    set: WorkoutSet,
    values: SetValues,
    extras?: CompleteExtras,
  ) => Promise<ActionResult>;
}

/**
 * The local state of one set row. Typing stays here; a field saves when it
 * loses focus (`commit`), ✓ logs the set with whatever is on screen
 * (`complete`), and an edit is dropped once saved unless something newer was
 * typed meanwhile.
 */
export function useSetRow({
  set,
  fields,
  mode,
  effortScale,
  previous,
  onSave,
  onComplete,
}: SetRowHandlers & {
  set: WorkoutSet;
  fields: readonly FieldSpec[];
  mode: ExerciseMode;
  effortScale: EffortScale;
  previous: SetRecord | null;
}) {
  const [edits, setEdits] = useState<Edits>({});
  const [fieldErrors, setFieldErrors] = useState<Edits>({});

  const textOf = (spec: FieldSpec) => edits[spec.field] ?? spec.format(set[spec.field]);

  function dropEdits(saved: Edits) {
    setEdits((prev) => dropSavedEdits(prev, saved));
  }

  function change(spec: FieldSpec, text: string) {
    setEdits((prev) => ({ ...prev, [spec.field]: text }));
    if (fieldErrors[spec.field]) {
      setFieldErrors((prev) => ({ ...prev, [spec.field]: undefined }));
    }
  }

  function commit(spec: FieldSpec) {
    const text = edits[spec.field];
    if (text === undefined) return;
    const parsed = spec.parse(text);
    if (!parsed.ok) {
      setFieldErrors((prev) => ({ ...prev, [spec.field]: parsed.error }));
      return;
    }
    if (isUnchanged(spec, parsed.value, set)) {
      dropEdits({ [spec.field]: text });
      return;
    }
    void onSave(set.id, { [spec.field]: parsed.value }).then((result) => {
      if (result.ok) dropEdits({ [spec.field]: text });
    });
  }

  function complete() {
    const { values, problems } = buildCompletion({ fields, edits, set, previous, mode });
    setFieldErrors(problems);
    if (Object.keys(problems).length > 0) return;
    const sent = { ...edits };
    void onComplete(set, values).then((result) => {
      if (result.ok) dropEdits(sent);
    });
  }

  function saveEffort(raw: string) {
    const value = raw === "" ? null : Number(raw);
    if (effortScale === "none") return;
    void onSave(
      set.id,
      effortScale === "rir" ? { rir: value, rpe: null } : { rpe: value, rir: null },
    );
  }

  return { textOf, fieldErrors, change, commit, complete, saveEffort };
}

export type { SetField };
