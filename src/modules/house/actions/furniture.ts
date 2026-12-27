"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { createFurniture, updateFurniture } from "../service/furniture";
import { furnitureSchema, furnitureUpdateSchema } from "../validation/furniture";

export const addFurnitureAction = defineFormAction(
  furnitureSchema,
  (input) => ({
    id: createFurniture(input).id,
  }),
  { idempotent: true },
);

export const updateFurnitureAction = defineFormAction(
  furnitureUpdateSchema,
  ({ id, ...entry }) => ({
    id: updateFurniture(id, entry).id,
  }),
);
