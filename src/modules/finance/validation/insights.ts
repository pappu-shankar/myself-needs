import { z } from "zod";

/** A blank threshold means zero (and is then range-checked like any number). */
const threshold = (schema: z.ZodType<number>) => z.preprocess((v) => v ?? 0, schema);
const number = () => z.coerce.number();
const percent = () => threshold(number().min(0).max(100));

export const insightsSettingsSchema = z.object({
  creditUtilizationThresholdPercent: percent(),
  idleCashMonthsMultiple: threshold(number().min(0)),
  staleValuationDays: threshold(number().int().min(0)),
  recurringPileupThreshold: threshold(number().int().min(1)),
  budgetHeadroomPercent: percent(),
  ltcgApproachingPercent: percent(),
  goalDriftPercent: percent(),
  concentrationPercent: percent(),
  staleFxRateDays: threshold(number().int().min(0)),
});
