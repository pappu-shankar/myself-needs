"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { createWallStyle, updateWallStyle } from "../service/wall-styles";
import { wallStyleSchema, wallStyleUpdateSchema } from "../validation/wall-styles";

export const addWallStyleAction = defineFormAction(
  wallStyleSchema,
  (input) => {
    createWallStyle(input);
  },
  { idempotent: true },
);

export const updateWallStyleAction = defineFormAction(wallStyleUpdateSchema, ({ id, ...entry }) => {
  updateWallStyle(id, entry);
});
