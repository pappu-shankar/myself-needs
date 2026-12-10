import { z } from "zod";
import { zIsoDate, zOptionalText } from "@/lib/validation";

export const zRating = z.coerce
  .number({ error: "Pick 1–5" })
  .int({ error: "Pick 1–5" })
  .min(1, { error: "Pick 1–5" })
  .max(5, { error: "Pick 1–5" });

export const upsertReadinessCheckinSchema = z.object({
  date: zIsoDate,
  sleepQuality: zRating,
  energy: zRating,
  soreness: zRating,
  stress: zRating,
  motivation: zRating,
  note: zOptionalText(500),
});
