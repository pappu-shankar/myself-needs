import { z } from "zod";

export const addSchemeTemplateSchema = z.object({
  name: z.string({ error: "Name is required" }).min(1, "Name is required"),
  lockInMonths: z.coerce.number().int().positive().optional(),
  interestRate: z.coerce.number().optional(),
  notes: z.string().optional(),
});
