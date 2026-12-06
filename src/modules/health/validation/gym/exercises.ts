import { z } from "zod";
import { zCheckbox, zId, zOptionalText, zText } from "@/lib/validation";
import { BODY_PARTS, EXERCISE_MODES } from "../../gym-types";

/** Comma-separated text or repeated fields (multi-select / checkboxes). */
export const zTermList = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) =>
    value === undefined
      ? []
      : (Array.isArray(value) ? value : value.split(",")).map((v) => v.trim()),
  );

/** A textarea, one step per line. */
export const zSteps = z
  .string()
  .max(15_000, "Instructions are too long")
  .optional()
  .transform((value) => (value ? value.split(/\r?\n/) : []));

export const customExerciseFields = {
  name: zText("Name", 100),
  bodyPart: z.enum(BODY_PARTS, { error: "Pick a body part" }),
  equipment: zOptionalText(60),
  target: zOptionalText(60),
  secondaryMuscles: zTermList,
  defaultMode: z.enum(EXERCISE_MODES, { error: "Pick how it's logged" }).optional(),
  isBodyweight: zCheckbox,
  isUnilateral: zCheckbox,
  instructions: zSteps,
  notes: zOptionalText(2000),
};

export const createCustomExerciseSchema = z.object(customExerciseFields);

export const updateCustomExerciseSchema = z.object({ id: zId, ...customExerciseFields });

export const updateExerciseNotesSchema = z.object({ id: zId, notes: zOptionalText(2000) });

export const setExerciseFavoriteSchema = z.object({ id: zId, favorite: z.boolean() });

export const removeCustomExerciseSchema = z.object({ id: zId });

export const restoreCustomExerciseSchema = z.object({ id: zId });
