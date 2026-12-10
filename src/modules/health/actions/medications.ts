"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { createMedication, logMedicationDose } from "../service/medications";
import { logDoseSchema, medicationSchema } from "../validation/medications";

export type AddMedicationState = ActionState;

export const addMedicationAction = defineFormAction(
  medicationSchema,
  (input) => {
    createMedication({
      name: input.name,
      dosage: input.dosage ?? null,
      frequency: input.frequency ?? null,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      notes: input.notes ?? null,
    });
  },
  { name: "health:add-medication" },
);

export type LogDoseState = ActionState;

export const logDoseAction = defineFormAction(
  logDoseSchema,
  ({ medicationId, date }) => {
    logMedicationDose(medicationId, date);
  },
  { name: "health:log-dose" },
);

/** The same dose log for one-tap, instant-update callers (no FormData). */
export const logDoseInstantAction = defineAction(
  logDoseSchema,
  (input) => {
    logMedicationDose(input.medicationId, input.date);
  },
  { name: "health:log-dose" },
);
