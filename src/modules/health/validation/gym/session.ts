import { z } from "zod";
import { zId, zIsoDate, zPositiveNumber } from "@/lib/validation";

export const startWorkoutSchema = z.object({
  routineId: zId.optional(),
  date: zIsoDate.optional(),
  bodyweightKg: zPositiveNumber.optional(),
});

export const addWarmupSetsSchema = z.object({ entryId: z.number().int().positive() });
