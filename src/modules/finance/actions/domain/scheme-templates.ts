"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { addSchemeTemplateSchema } from "../../validation/scheme-templates";
import { createSchemeTemplate } from "../../service/domain/scheme-templates";

export type AddSchemeTemplateState = ActionState;

export const addSchemeTemplateAction = defineFormAction(
  addSchemeTemplateSchema,
  (input) => {
    createSchemeTemplate({
      name: input.name,
      lockInMonths: input.lockInMonths ?? null,
      interestRate: input.interestRate ?? null,
      notes: input.notes ?? null,
    });
  },
  { name: "finance:add-scheme-template", idempotent: true },
);
