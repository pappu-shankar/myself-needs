"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { createStair, updateStair } from "../service/stairs";
import { stairSchema, stairUpdateSchema } from "../validation/stairs";

export const addStairAction = defineFormAction(
  stairSchema,
  (input) => {
    createStair(input);
  },
  { idempotent: true },
);

export const updateStairAction = defineFormAction(stairUpdateSchema, ({ id, ...entry }) => {
  updateStair(id, entry);
});
