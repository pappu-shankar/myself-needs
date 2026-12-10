"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import {
  addSet,
  addWorkoutEntry,
  completeSet,
  deleteSet,
  deleteWorkout,
  discardWorkout,
  finishWorkout,
  removeWorkoutEntry,
  reorderWorkoutEntries,
  uncompleteSet,
  updateSet,
  updateWorkoutEntry,
  updateWorkoutMeta,
} from "../../service/gym/workouts";
import {
  addSetSchema,
  updateSetSchema,
  completeSetSchema,
  uncompleteSetSchema,
  deleteSetSchema,
  addWorkoutEntrySchema,
  removeWorkoutEntrySchema,
  reorderWorkoutEntriesSchema,
  updateWorkoutEntrySchema,
  finishWorkoutSchema,
  discardWorkoutSchema,
  deleteWorkoutSchema,
  updateWorkoutMetaSchema,
} from "../../validation/gym/workouts";

// ---------------------------------------------------------------------------
// Sets

export const addSetAction = defineAction(
  addSetSchema,
  ({ entryId, ...values }) => addSet(entryId, values),
  { name: "health:add-set" },
);

export const updateSetAction = defineAction(
  updateSetSchema,
  ({ setId, ...values }) => updateSet(setId, values),
  { name: "health:update-set" },
);

/** Marks a set done (with whatever values the user just entered). */
export const completeSetAction = defineAction(
  completeSetSchema,
  ({ setId, ...values }) => completeSet(setId, values),
  { name: "health:complete-set" },
);

export const uncompleteSetAction = defineAction(
  uncompleteSetSchema,
  ({ setId }) => uncompleteSet(setId),
  { name: "health:uncomplete-set" },
);

export const deleteSetAction = defineAction(
  deleteSetSchema,
  ({ setId }) => {
    deleteSet(setId);
  },
  { name: "health:delete-set" },
);

// ---------------------------------------------------------------------------
// Entries

export const addWorkoutEntryAction = defineAction(
  addWorkoutEntrySchema,
  ({ workoutId, exerciseId, ...opts }) => addWorkoutEntry(workoutId, exerciseId, opts),
  { name: "health:add-workout-entry" },
);

export const removeWorkoutEntryAction = defineAction(
  removeWorkoutEntrySchema,
  ({ entryId }) => {
    removeWorkoutEntry(entryId);
  },
  { name: "health:remove-workout-entry" },
);

/** `orderedIds` = every entry of the workout, in the new order. */
export const reorderWorkoutEntriesAction = defineAction(
  reorderWorkoutEntriesSchema,
  ({ workoutId, orderedIds }) => {
    reorderWorkoutEntries(workoutId, orderedIds);
  },
  { name: "health:reorder-workout-entries" },
);

export const updateWorkoutEntryAction = defineAction(
  updateWorkoutEntrySchema,
  ({ entryId, ...patch }) => updateWorkoutEntry(entryId, patch),
  { name: "health:update-workout-entry" },
);

export type FinishWorkoutState = ActionState<{ id: number }>;

/** Form fields: `workoutId`, optional `sessionRpe` (1–10) and `notes`. */
export const finishWorkoutAction = defineFormAction(
  finishWorkoutSchema,
  ({ workoutId, sessionRpe, notes }) => {
    const finished = finishWorkout(workoutId, { sessionRpe, notes });
    return { id: finished.id };
  },
  { name: "health:finish-workout" },
);

export const discardWorkoutAction = defineAction(
  discardWorkoutSchema,
  ({ workoutId }) => {
    discardWorkout(workoutId);
  },
  { name: "health:discard-workout" },
);

export const deleteWorkoutAction = defineAction(
  deleteWorkoutSchema,
  ({ workoutId }) => {
    deleteWorkout(workoutId);
  },
  { name: "health:delete-workout" },
);

export type UpdateWorkoutMetaState = ActionState;

/**
 * History edit form: `workoutId`, `name`, `date`, `notes`, `sessionRpe`. The
 * form carries every field, so a blank notes/RPE clears it.
 */
export const updateWorkoutMetaAction = defineFormAction(
  updateWorkoutMetaSchema,
  ({ workoutId, name, date, notes, sessionRpe }) => {
    updateWorkoutMeta(workoutId, {
      name,
      date,
      notes: notes ?? null,
      sessionRpe: sessionRpe ?? null,
    });
  },
  { name: "health:update-workout-meta" },
);
