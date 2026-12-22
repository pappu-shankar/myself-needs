import { z } from "zod";
import { zId } from "@/lib/validation";

export const INSTITUTION_KINDS = [
  "bank",
  "broker",
  "amc",
  "insurer",
  "custodian",
  "other",
] as const;

export const addInstitutionSchema = z.object({
  name: z.string().min(1, "Name is required"),
  kind: z.enum(INSTITUTION_KINDS),
  country: z.string().optional(),
  notes: z.string().optional(),
});

export const editInstitutionSchema = z.object({
  id: zId,
  name: z.string().min(1, "Name is required").optional(),
  kind: z.enum(INSTITUTION_KINDS).optional(),
  country: z.string().optional(),
  notes: z.string().optional(),
});

export const institutionIdSchema = z.object({ id: zId });
