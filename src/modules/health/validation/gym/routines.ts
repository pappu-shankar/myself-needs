import { z } from "zod";
import { zCheckbox, zId, zNumber, zOptionalText, zText } from "@/lib/validation";
import { EXERCISE_MODES, LOADING_SCHEMES, PROGRESSION_POLICIES } from "../../gym-types";

export const routineFields = {
  name: zText("Name", 100),
  notes: zOptionalText(1000),
  progressionPolicy: z.enum(PROGRESSION_POLICIES, { error: "Pick a progression rule" }).optional(),
};

export const nullableNumber = z.number().nullable().optional();

export const createRoutineSchema = z.object(routineFields);

export const updateRoutineSchema = z.object({ id: zId, ...routineFields });

export const duplicateRoutineSchema = z.object({ id: zId });

export const archiveRoutineSchema = z.object({ id: zId });

export const restoreRoutineSchema = z.object({ id: zId });

export const deleteRoutineSchema = z.object({ id: zId });

export const addRoutineEntrySchema = z.object({ routineId: zId, exerciseId: zId });

export const updateRoutineEntrySchema = z.object({
  id: zId,
  mode: z.enum(EXERCISE_MODES, { error: "Pick how it's logged" }),
  sets: zNumber,
  reps: zNumber.optional(),
  repsMin: zNumber.optional(),
  weightKg: zNumber.optional(),
  durationSec: zNumber.optional(),
  distanceKm: zNumber.optional(),
  restSec: zNumber.optional(),
  perSide: zCheckbox,
  isBodyweight: zCheckbox,
  progressionPolicy: z.union([z.enum(PROGRESSION_POLICIES), z.literal("inherit")]).optional(),
  incrementKg: zNumber.optional(),
  targetRpe: zNumber.optional(),
  scheme: z.enum(LOADING_SCHEMES).optional(),
  notes: zOptionalText(500),
});

export const patchRoutineEntrySchema = z.object({
  id: zId,
  patch: z.object({
    mode: z.enum(EXERCISE_MODES).optional(),
    sets: z.number().optional(),
    reps: nullableNumber,
    repsMin: nullableNumber,
    weightKg: nullableNumber,
    durationSec: nullableNumber,
    distanceKm: nullableNumber,
    restSec: nullableNumber,
    perSide: z.boolean().optional(),
    isBodyweight: z.boolean().optional(),
    progressionPolicy: z.enum(PROGRESSION_POLICIES).nullable().optional(),
    incrementKg: nullableNumber,
    targetRpe: nullableNumber,
    scheme: z.enum(LOADING_SCHEMES).optional(),
    notes: z.string().max(500).nullable().optional(),
  }),
});

export const removeRoutineEntrySchema = z.object({ id: zId });

export const reorderRoutineEntriesSchema = z.object({
  routineId: zId,
  entryIds: z.array(zId).max(500),
});

export const linkSupersetSchema = z.object({ entryId: zId });

export const unlinkSupersetSchema = z.object({ entryId: zId });

export const applyTemplateSchema = z.object({
  key: z.string().min(1).max(40),
  assignWeek: z.boolean(),
});
