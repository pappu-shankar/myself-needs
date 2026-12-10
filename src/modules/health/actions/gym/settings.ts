"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { fromDisplayWeight } from "../../engine/units";
import { updateGymSettings } from "../../service/gym/settings";
import { updateGymSettingsSchema, patchGymSettingsSchema } from "../../validation/gym/settings";

export type UpdateGymSettingsState = ActionState;

/**
 * The gym settings form. It posts every field: blanks clear the optional body
 * facts, unchecked boxes are false, no equipment ticked means "everything".
 */
export const updateGymSettingsAction = defineFormAction(
  updateGymSettingsSchema,
  ({ inputUnit, ...input }) => {
    const toKg = (value: number) => Math.round(fromDisplayWeight(value, inputUnit) * 1000) / 1000;
    updateGymSettings({
      ...input,
      sex: input.sex ?? null,
      heightCm: input.heightCm ?? null,
      goalWeightKg: input.goalWeightKg === undefined ? null : toKg(input.goalWeightKg),
      barWeightKg: toKg(input.barWeightKg),
      platesKg: input.platesKg.map(toKg),
    });
  },
  { name: "health:gym-update-settings" },
);

/** Single-setting saves from elsewhere (a toggle, the equipment picker): only given fields change. */
export const patchGymSettingsAction = defineAction(
  patchGymSettingsSchema,
  (patch) => {
    updateGymSettings(patch);
  },
  { name: "health:gym-patch-settings" },
);
