import { z } from "zod";
import { MUSCLES } from "../../gym-types";

export const searchExercisesSchema = z.object({
  query: z.string().max(100).optional(),
  bodyPart: z.string().max(40).optional(),
  equipment: z.string().max(40).optional(),
  muscle: z.enum(MUSCLES).optional(),
  favoritesOnly: z.boolean().optional(),
  ownedEquipmentOnly: z.boolean().optional(),
  limit: z.number().int().min(1).max(50).optional(),
  offset: z.number().int().min(0).optional(),
});

export const suggestTrainingMaxSchema = z.object({ exerciseId: z.number().int().positive() });
