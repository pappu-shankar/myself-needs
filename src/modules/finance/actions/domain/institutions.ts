"use server";

import { z } from "zod";
import { defineFormAction } from "@/modules/core/action/define-action";
import { zId } from "@/lib/validation";
import {
  createInstitution,
  editInstitution,
  deleteInstitution,
} from "../../service/domain/institutions";

const INSTITUTION_KINDS = ["bank", "broker", "amc", "insurer", "custodian", "other"] as const;

const addSchema = z.object({
  name: z.string().min(1, "Name is required"),
  kind: z.enum(INSTITUTION_KINDS),
  country: z.string().optional(),
  notes: z.string().optional(),
});

export const addInstitutionAction = defineFormAction(
  addSchema,
  (input) => {
    createInstitution(input);
  },
  { name: "finance:add-institution" },
);

const editSchema = z.object({
  id: zId,
  name: z.string().min(1, "Name is required").optional(),
  kind: z.enum(INSTITUTION_KINDS).optional(),
  country: z.string().optional(),
  notes: z.string().optional(),
});

export const editInstitutionAction = defineFormAction(
  editSchema,
  (input) => {
    editInstitution(input.id, {
      name: input.name,
      kind: input.kind,
      country: input.country,
      notes: input.notes,
    });
  },
  { name: "finance:edit-institution" },
);

export const deleteInstitutionAction = defineFormAction(
  z.object({ id: zId }),
  (input) => {
    deleteInstitution(input.id);
  },
  { name: "finance:delete-institution" },
);
