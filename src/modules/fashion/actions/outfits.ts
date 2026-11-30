"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { deleteOutfit, saveOutfit } from "../service/outfits";
import { deleteOutfitSchema, saveOutfitSchema } from "../validation/outfits";

export type SaveOutfitState = ActionState<{ outfitId: number }>;

export const saveOutfitAction = defineFormAction(saveOutfitSchema, (input) => {
  const created = saveOutfit({ ...input, note: input.note ?? null });
  return { outfitId: created.id };
});

export type DeleteOutfitState = ActionState;

export const deleteOutfitAction = defineFormAction(deleteOutfitSchema, ({ id }) => {
  deleteOutfit(id);
});
