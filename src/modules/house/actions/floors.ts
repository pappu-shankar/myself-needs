"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { createFloor, updateFloor } from "../service/floors";
import { floorSchema, floorUpdateSchema } from "../validation/floors";

export const addFloorAction = defineFormAction(
  floorSchema,
  (input) => {
    createFloor(input);
  },
  { idempotent: true },
);

export const updateFloorAction = defineFormAction(floorUpdateSchema, ({ id, ...entry }) => {
  updateFloor(id, entry);
});
