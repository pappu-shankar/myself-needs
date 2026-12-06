"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import {
  addRoutineEntry,
  archiveRoutine,
  createRoutine,
  deleteRoutine,
  duplicateRoutine,
  linkSuperset,
  removeRoutineEntry,
  reorderRoutineEntries,
  restoreRoutine,
  unlinkSuperset,
  updateRoutine,
  updateRoutineEntry,
} from "../../service/gym/routines";
import { applyTemplate } from "../../service/gym/templates";
import {
  createRoutineSchema,
  updateRoutineSchema,
  duplicateRoutineSchema,
  archiveRoutineSchema,
  restoreRoutineSchema,
  deleteRoutineSchema,
  addRoutineEntrySchema,
  updateRoutineEntrySchema,
  patchRoutineEntrySchema,
  removeRoutineEntrySchema,
  reorderRoutineEntriesSchema,
  linkSupersetSchema,
  unlinkSupersetSchema,
  applyTemplateSchema,
} from "../../validation/gym/routines";

export type CreateRoutineState = ActionState<{ id: number }>;
export type UpdateRoutineState = ActionState;
export type DuplicateRoutineState = ActionState<{ id: number }>;
export type AddRoutineEntryState = ActionState<{ id: number }>;
export type UpdateRoutineEntryState = ActionState;
export type ApplyTemplateState = ActionState<{ routineIds: number[] }>;

export const createRoutineAction = defineFormAction(
  createRoutineSchema,
  (input) => ({ id: createRoutine({ ...input, notes: input.notes ?? null }).id }),
  { name: "health:gym-create-routine" },
);

export const updateRoutineAction = defineFormAction(
  updateRoutineSchema,
  ({ id, ...input }) => {
    updateRoutine(id, { ...input, notes: input.notes ?? null });
  },
  { name: "health:gym-update-routine" },
);

export const duplicateRoutineAction = defineAction(
  duplicateRoutineSchema,
  ({ id }) => ({ id: duplicateRoutine(id).id }),
  { name: "health:gym-duplicate-routine" },
);

export const archiveRoutineAction = defineAction(
  archiveRoutineSchema,
  ({ id }) => {
    archiveRoutine(id);
  },
  { name: "health:gym-archive-routine" },
);

export const restoreRoutineAction = defineAction(
  restoreRoutineSchema,
  ({ id }) => {
    restoreRoutine(id);
  },
  { name: "health:gym-restore-routine" },
);

/** Hard delete; logged workouts keep their own copy of the name. */
export const deleteRoutineAction = defineAction(
  deleteRoutineSchema,
  ({ id }) => {
    deleteRoutine(id);
  },
  { name: "health:gym-delete-routine" },
);

/** Appends an exercise with its default prescription (form with hidden ids, or FormData from a picker). */
export const addRoutineEntryAction = defineFormAction(
  addRoutineEntrySchema,
  ({ routineId, exerciseId }) => ({ id: addRoutineEntry(routineId, exerciseId).id }),
  { name: "health:gym-add-routine-entry" },
);

/**
 * The full entry editor. Every field is posted: a blank number clears it,
 * unchecked boxes are false, progression "inherit" (or blank) follows the routine.
 */
export const updateRoutineEntryAction = defineFormAction(
  updateRoutineEntrySchema,
  ({ id, progressionPolicy, scheme, ...fields }) => {
    updateRoutineEntry(id, {
      mode: fields.mode,
      sets: fields.sets,
      reps: fields.reps ?? null,
      repsMin: fields.repsMin ?? null,
      weightKg: fields.weightKg ?? null,
      durationSec: fields.durationSec ?? null,
      distanceKm: fields.distanceKm ?? null,
      restSec: fields.restSec ?? null,
      perSide: fields.perSide,
      isBodyweight: fields.isBodyweight,
      progressionPolicy:
        progressionPolicy === undefined || progressionPolicy === "inherit"
          ? null
          : progressionPolicy,
      incrementKg: fields.incrementKg ?? null,
      targetRpe: fields.targetRpe ?? null,
      scheme: scheme ?? "standard",
      notes: fields.notes ?? null,
    });
  },
  { name: "health:gym-update-routine-entry" },
);

/** Inline edits (a sets stepper, a mode toggle): only the fields given change; null clears. */
export const patchRoutineEntryAction = defineAction(
  patchRoutineEntrySchema,
  ({ id, patch }) => {
    updateRoutineEntry(id, patch);
  },
  { name: "health:gym-patch-routine-entry" },
);

export const removeRoutineEntryAction = defineAction(
  removeRoutineEntrySchema,
  ({ id }) => {
    removeRoutineEntry(id);
  },
  { name: "health:gym-remove-routine-entry" },
);

/** `entryIds` must be exactly the routine's entries in their new order. */
export const reorderRoutineEntriesAction = defineAction(
  reorderRoutineEntriesSchema,
  ({ routineId, entryIds }) => {
    reorderRoutineEntries(routineId, entryIds);
  },
  { name: "health:gym-reorder-routine" },
);

/** Pairs the entry with the one after it. */
export const linkSupersetAction = defineAction(
  linkSupersetSchema,
  ({ entryId }) => {
    linkSuperset(entryId);
  },
  { name: "health:gym-link-superset" },
);

export const unlinkSupersetAction = defineAction(
  unlinkSupersetSchema,
  ({ entryId }) => {
    unlinkSuperset(entryId);
  },
  { name: "health:gym-unlink-superset" },
);

/** Creates a starter program's routines; `assignWeek` also replaces the weekly plan. */
export const applyTemplateAction = defineAction(
  applyTemplateSchema,
  ({ key, assignWeek }) => applyTemplate(key, { assignWeek }),
  { name: "health:gym-apply-template" },
);
