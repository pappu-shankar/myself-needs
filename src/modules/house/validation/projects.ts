import { z } from "zod";
import { zId } from "@/lib/validation";
import { ROOF_TYPES } from "../types";
import { zName, zNullableString, zNullableNumber } from "./fields";

export const projectSchema = z.object({
  name: zName,
  notes: zNullableString,
  roofType: z.enum(ROOF_TYPES),
  roofPitchDegrees: zNullableNumber,
});

export const projectUpdateSchema = projectSchema.extend({ id: zId });
