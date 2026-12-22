"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import { clearLandmarkOverride, setLandmarkOverride } from "../../service/gym/landmarks";
import {
  setLandmarkOverrideSchema,
  clearLandmarkOverrideSchema,
} from "../../validation/gym/landmarks";

/** Form fields: `muscle`, `mev`, `mavLow`, `mavHigh`, `mrv` — weekly hard sets, each ≥ the one before. */
export const setLandmarkOverrideAction = defineFormAction(
  setLandmarkOverrideSchema,
  ({ muscle, ...landmark }) => {
    setLandmarkOverride(muscle, landmark);
  },
  { name: "health:set-landmark-override" },
);

export const clearLandmarkOverrideAction = defineAction(
  clearLandmarkOverrideSchema,
  ({ muscle }) => {
    clearLandmarkOverride(muscle);
  },
  { name: "health:clear-landmark-override" },
);
