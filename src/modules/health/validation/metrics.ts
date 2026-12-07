import { z } from "zod";
import { HEALTH_METRIC_TYPES } from "../types";
import { firstValue } from "./fields";

const optionalText = firstValue(z.string().optional());

export const metricSchema = z.object({
  type: firstValue(z.enum(HEALTH_METRIC_TYPES)),
  date: firstValue(z.string({ error: "Date is required" }).min(1, "Date is required")),
  label: optionalText,
  value: firstValue(z.coerce.number().optional()),
  note: optionalText,
});
