import { z } from "zod";
import { zId, zIsoDate, zNumber, zOptionalText } from "@/lib/validation";
import { MEASUREMENT_SITES, type MeasurementSite } from "../../gym-types";

export const siteFields = Object.fromEntries(
  MEASUREMENT_SITES.map((site) => [site, zNumber.optional()]),
) as Record<MeasurementSite, z.ZodOptional<typeof zNumber>>;

export const logBodyweightSchema = z.object({
  date: zIsoDate,
  weightKg: zNumber.refine((n) => n >= 20 && n <= 400, "Enter a weight between 20 and 400 kg"),
  note: zOptionalText(500),
});

export const addMeasurementsSchema = z.object({
  date: zIsoDate,
  note: zOptionalText(500),
  ...siteFields,
});

export const deleteMeasurementSchema = z.object({ id: zId });
