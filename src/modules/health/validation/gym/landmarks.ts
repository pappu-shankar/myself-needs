import { z } from "zod";
import { MUSCLES } from "../../gym-types";

export const zSets = z.coerce
  .number({ error: "Enter a number of sets" })
  .int({ error: "Whole sets only" })
  .min(0, { error: "0–60 sets" })
  .max(60, { error: "0–60 sets" });

export const setLandmarkOverrideSchema = z
  .object({ muscle: z.enum(MUSCLES), mev: zSets, mavLow: zSets, mavHigh: zSets, mrv: zSets })
  .refine((l) => l.mev <= l.mavLow && l.mavLow <= l.mavHigh && l.mavHigh <= l.mrv, {
    message: "Landmarks must climb: MEV ≤ MAV low ≤ MAV high ≤ MRV",
  });

export const clearLandmarkOverrideSchema = z.object({ muscle: z.enum(MUSCLES) });
