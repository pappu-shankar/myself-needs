"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import {
  createInstitution,
  editInstitution,
  deleteInstitution,
} from "../../service/domain/institutions";
import {
  addInstitutionSchema,
  editInstitutionSchema,
  institutionIdSchema,
} from "../../validation/institutions";

export const addInstitutionAction = defineFormAction(
  addInstitutionSchema,
  (input) => {
    createInstitution(input);
  },
  { name: "finance:add-institution", idempotent: true },
);

export const editInstitutionAction = defineFormAction(
  editInstitutionSchema,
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
  institutionIdSchema,
  (input) => {
    deleteInstitution(input.id);
  },
  { name: "finance:delete-institution" },
);
