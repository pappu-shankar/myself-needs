"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { createOpening, updateOpening } from "../service/openings";
import { openingSchema, openingUpdateSchema } from "../validation/openings";

export const addOpeningAction = defineFormAction(
  openingSchema,
  (input) => {
    createOpening(input);
  },
  { idempotent: true },
);

export const updateOpeningAction = defineFormAction(openingUpdateSchema, ({ id, ...entry }) => {
  updateOpening(id, entry);
});
