"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { createMedication, logMedicationDose } from "../service/medications";
import { addMedicationSchema, logDoseSchema } from "../validation/medications";

export type AddMedicationState = ActionState;

export const addMedicationAction = defineFormAction(
  addMedicationSchema,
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
  { idempotent: true },
);

export const logDoseAction = defineFormAction(logDoseSchema, (input) => {
  logMedicationDose(input.medicationId, input.date);
});

/** The same dose log for one-tap, instant-update callers (no FormData). */
export const logDoseInstantAction = defineAction(
  logDoseSchema,
  (input) => {
    logMedicationDose(input.medicationId, input.date);
  },
  { name: "mental:log-dose" },
);
