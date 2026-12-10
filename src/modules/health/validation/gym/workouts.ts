import { z } from "zod";
import { zId, zIsoDate, zNumber, zOptionalText, zText } from "@/lib/validation";
import { EXERCISE_MODES, SET_KINDS, TRACKED_BY } from "../../gym-types";

/*
 * Live-session actions are called from event handlers with plain objects
 * (`defineAction`); finishing and editing a workout's details are forms
 * (`defineFormAction`). Range rules live in the service, whose DomainError
 * messages come back as `error`.
 */

/** A value the user can also clear: number = set, null = clear, absent = leave alone. */
export const zClearableNumber = z.number({ error: "Enter a number" }).nullable().optional();

export const setValues = {
  kind: z.enum(SET_KINDS).optional(),
  weightKg: zClearableNumber,
  reps: zClearableNumber,
  durationSec: zClearableNumber,
  distanceKm: zClearableNumber,
  rir: zClearableNumber,
  rpe: zClearableNumber,
};

// ---------------------------------------------------------------------------
// The workout

export const zSessionRpe = zNumber
  .refine((n) => n >= 1 && n <= 10, "Session RPE is 1–10")
  .optional();

export const addSetSchema = z.object({ entryId: zId, ...setValues });

export const updateSetSchema = z.object({ setId: zId, ...setValues });

export const completeSetSchema = z.object({
  setId: zId,
  ...setValues,
  trackedBy: z.enum(TRACKED_BY).optional(),
  romScore: zClearableNumber,
});

export const uncompleteSetSchema = z.object({ setId: zId });

export const deleteSetSchema = z.object({ setId: zId });

export const addWorkoutEntrySchema = z.object({
  workoutId: zId,
  exerciseId: zId,
  mode: z.enum(EXERCISE_MODES).optional(),
  perSide: z.boolean().optional(),
  supersetGroup: zClearableNumber,
  restSec: zClearableNumber,
  notes: z.string().nullable().optional(),
});

export const removeWorkoutEntrySchema = z.object({ entryId: zId });

export const reorderWorkoutEntriesSchema = z.object({
  workoutId: zId,
  orderedIds: z.array(zId).min(1),
});

export const updateWorkoutEntrySchema = z.object({
  entryId: zId,
  notes: z.string().nullable().optional(),
  restSec: zClearableNumber,
  supersetGroup: zClearableNumber,
});

export const finishWorkoutSchema = z.object({
  workoutId: zId,
  sessionRpe: zSessionRpe,
  notes: zOptionalText(2000),
});

export const discardWorkoutSchema = z.object({ workoutId: zId });

export const deleteWorkoutSchema = z.object({ workoutId: zId });

export const updateWorkoutMetaSchema = z.object({
  workoutId: zId,
  name: zText("Name"),
  date: zIsoDate,
  notes: zOptionalText(2000),
  sessionRpe: zSessionRpe,
});
