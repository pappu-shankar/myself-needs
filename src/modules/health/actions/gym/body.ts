"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { MEASUREMENT_SITES } from "../../gym-types";
import { logBodyweight } from "../../service/gym/vitals";
import { addMeasurements, deleteMeasurement } from "../../service/gym/measurements";
import {
  logBodyweightSchema,
  addMeasurementsSchema,
  deleteMeasurementSchema,
} from "../../validation/gym/body";

export type LogBodyweightState = ActionState;

/** Form fields: `date`, `weightKg` (20–400), optional `note`. */
export const logBodyweightAction = defineFormAction(
  logBodyweightSchema,
  ({ date, weightKg, note }) => {
    logBodyweight(date, weightKg, note);
  },
  { name: "health:log-bodyweight" },
);

export type AddMeasurementsState = ActionState;

/**
 * Form fields: `date`, optional `note`, and one optional number input per
 * site, named by its `MeasurementSite` key (`waist`, `body_fat_pct` …). Blank
 * sites are skipped; the service checks each value's range.
 */
export const addMeasurementsAction = defineFormAction(
  addMeasurementsSchema,
  (input) => {
    const entries = MEASUREMENT_SITES.flatMap((site) => {
      const value = input[site];
      return value === undefined ? [] : [{ site, value }];
    });
    addMeasurements({ date: input.date, entries, note: input.note });
  },
  { name: "health:add-measurements", idempotent: true },
);

export const deleteMeasurementAction = defineAction(
  deleteMeasurementSchema,
  ({ id }) => {
    deleteMeasurement(id);
  },
  { name: "health:delete-measurement" },
);
