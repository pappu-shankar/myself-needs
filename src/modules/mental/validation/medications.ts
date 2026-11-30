import { z } from "zod";

export const addMedicationSchema = z.object({
  name: z.string({ error: "Name is required" }).min(1, "Name is required"),
  dosage: z.string().optional(),
  frequency: z.string().optional(),
  startDate: z.string({ error: "Start date is required" }).min(1, "Start date is required"),
  endDate: z.string().optional(),
  notes: z.string().optional(),
});

const INVALID_DOSE = "Invalid dose log";

export const logDoseSchema = z.object({
  medicationId: z.coerce.number({ error: INVALID_DOSE }).int(INVALID_DOSE),
  date: z.string({ error: INVALID_DOSE }).min(1, INVALID_DOSE),
});
