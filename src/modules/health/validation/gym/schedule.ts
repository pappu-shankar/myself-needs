import { z } from "zod";
import { zId, zIsoDate, zOptionalText } from "@/lib/validation";

export const zWeekday = z.coerce
  .number({ error: "Pick a day of the week" })
  .int({ error: "Pick a day of the week" })
  .min(0, { error: "Pick a day of the week" })
  .max(6, { error: "Pick a day of the week" });

/** A blank (or "rest") routine select means no routine. */
export const zRoutineChoice = z
  .union([z.literal("rest"), zId])
  .optional()
  .transform((value) => (value === undefined || value === "rest" ? null : value));

export const setWeekdayRoutineSchema = z.object({ weekday: zWeekday, routineId: zRoutineChoice });

export const setScheduleOverrideSchema = z.object({
  date: zIsoDate,
  routineId: zRoutineChoice,
  note: zOptionalText(200),
});

export const clearScheduleOverrideSchema = z.object({ date: zIsoDate });
