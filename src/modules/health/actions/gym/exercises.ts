"use server";

import type { z } from "zod";
import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import {
  createCustomExercise,
  removeCustomExercise,
  restoreCustomExercise,
  setExerciseFavorite,
  updateCustomExercise,
  updateExerciseNotes,
  type CustomExerciseInput,
  type RemoveExerciseOutcome,
} from "../../service/gym/exercises";
import {
  createCustomExerciseSchema,
  updateCustomExerciseSchema,
  updateExerciseNotesSchema,
  setExerciseFavoriteSchema,
  removeCustomExerciseSchema,
  restoreCustomExerciseSchema,
  type customExerciseFields,
} from "../../validation/gym/exercises";

export type CreateCustomExerciseState = ActionState<{ id: number }>;
export type UpdateCustomExerciseState = ActionState;
export type UpdateExerciseNotesState = ActionState;
export type RemoveCustomExerciseState = ActionState<{ outcome: RemoveExerciseOutcome }>;

function toInput(fields: z.output<z.ZodObject<typeof customExerciseFields>>): CustomExerciseInput {
  return { ...fields, equipment: fields.equipment ?? null, target: fields.target ?? null };
}

export const createCustomExerciseAction = defineFormAction(
  createCustomExerciseSchema,
  (input) => ({ id: createCustomExercise(toInput(input)).id }),
  { name: "health:gym-create-exercise" },
);

export const updateCustomExerciseAction = defineFormAction(
  updateCustomExerciseSchema,
  ({ id, ...input }) => {
    updateCustomExercise(id, toInput(input));
  },
  { name: "health:gym-update-exercise" },
);

/** Works for built-in and custom exercises alike; a blank note clears it. */
export const updateExerciseNotesAction = defineFormAction(
  updateExerciseNotesSchema,
  ({ id, notes }) => {
    updateExerciseNotes(id, notes ?? null);
  },
  { name: "health:gym-exercise-notes" },
);

export const setExerciseFavoriteAction = defineAction(
  setExerciseFavoriteSchema,
  ({ id, favorite }) => {
    setExerciseFavorite(id, favorite);
  },
  { name: "health:gym-favorite-exercise" },
);

/** Deletes a custom exercise, or archives it if routines or history still use it. */
export const removeCustomExerciseAction = defineAction(
  removeCustomExerciseSchema,
  ({ id }) => removeCustomExercise(id),
  { name: "health:gym-remove-exercise" },
);

export const restoreCustomExerciseAction = defineAction(
  restoreCustomExerciseSchema,
  ({ id }) => {
    restoreCustomExercise(id);
  },
  { name: "health:gym-restore-exercise" },
);
