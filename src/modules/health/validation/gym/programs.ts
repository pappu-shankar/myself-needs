import { z } from "zod";
import {
  zCheckbox,
  zId,
  zIsoDate,
  zNumber,
  zOptionalText,
  zPositiveNumber,
  zText,
} from "@/lib/validation";
import { PROGRAM_KINDS } from "../../gym-types";

export const programFields = {
  name: zText("Name", 100),
  startDate: zIsoDate,
  weeks: zNumber,
  setRampPerWeek: zNumber.optional(),
  deloadFinalWeek: zCheckbox,
  notes: zOptionalText(1000),
};

export const createProgramSchema = z.object({
  ...programFields,
  kind: z.enum(PROGRAM_KINDS, { error: "Pick a program type" }),
});

export const updateProgramSchema = z.object({ id: zId, ...programFields });

export const endProgramSchema = z.object({ id: zId, status: z.enum(["completed", "archived"]) });

export const deleteProgramSchema = z.object({ id: zId });

export const setTrainingMaxSchema = z.object({
  exerciseId: zId,
  trainingMaxKg: zPositiveNumber,
  effectiveFrom: zIsoDate.optional(),
  note: zOptionalText(200),
});

export const deleteTrainingMaxSchema = z.object({ id: zId });
