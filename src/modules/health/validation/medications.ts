import { z } from "zod";
import { firstValue } from "./fields";

const requiredText = (message: string) => firstValue(z.string({ error: message }).min(1, message));
const optionalText = firstValue(z.string().optional());

export const medicationSchema = z.object({
  name: requiredText("Name is required"),
  dosage: optionalText,
  frequency: optionalText,
  startDate: requiredText("Start date is required"),
  endDate: optionalText,
  notes: optionalText,
});

const INVALID_DOSE = "Invalid dose log";

export const logDoseSchema = z.object({
  medicationId: firstValue(z.coerce.number({ error: INVALID_DOSE }).int({ error: INVALID_DOSE })),
  date: requiredText(INVALID_DOSE),
});
