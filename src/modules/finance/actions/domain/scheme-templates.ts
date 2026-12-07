"use server";

import { z } from "zod";
import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { createSchemeTemplate } from "../../service/domain/scheme-templates";

export type AddSchemeTemplateState = ActionState;

export const addSchemeTemplateAction = defineFormAction(
  z.object({
    name: z.string({ error: "Name is required" }).min(1, "Name is required"),
    lockInMonths: z.coerce.number().int().positive().optional(),
    interestRate: z.coerce.number().optional(),
    notes: z.string().optional(),
  }),
  (input) => {
    createSchemeTemplate({
      name: input.name,
      lockInMonths: input.lockInMonths ?? null,
      interestRate: input.interestRate ?? null,
      notes: input.notes ?? null,
    });
  },
  { name: "finance:add-scheme-template" },
);
