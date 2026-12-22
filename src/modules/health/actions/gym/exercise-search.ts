"use server";

import { defineAction } from "@/modules/core/action/define-action";
import { listExercises } from "../../service/gym/exercises";
import { getTrainingMaxSuggestion } from "../../service/gym/analytics";
import {
  searchExercisesSchema,
  suggestTrainingMaxSchema,
} from "../../validation/gym/exercise-search";

export interface ExerciseSearchResult {
  id: number;
  name: string;
  bodyPart: string;
  equipment: string;
  target: string;
  defaultMode: "reps" | "time" | "cardio";
  isBodyweight: boolean;
  isFavorite: boolean;
  isCustom: boolean;
}

/** Read-only search for the exercise picker (routine editor, live workout). */
export const searchExercisesAction = defineAction(
  searchExercisesSchema,
  (input) => {
    const page = listExercises({ ...input, limit: input.limit ?? 30 });
    return {
      total: page.total,
      rows: page.rows.map((e): ExerciseSearchResult => ({
        id: e.id,
        name: e.name,
        bodyPart: e.bodyPart,
        equipment: e.equipment,
        target: e.target,
        defaultMode: e.defaultMode,
        isBodyweight: e.isBodyweight,
        isFavorite: e.isFavorite,
        isCustom: e.isCustom,
      })),
    };
  },
  { name: "health:search-exercises", revalidate: false, readOnly: true },
);

/** A training-max suggestion for any lift, e.g. one just picked in the programs page. */
export const suggestTrainingMaxAction = defineAction(
  suggestTrainingMaxSchema,
  ({ exerciseId }) => getTrainingMaxSuggestion(exerciseId),
  { name: "health:suggest-training-max", revalidate: false, readOnly: true },
);
