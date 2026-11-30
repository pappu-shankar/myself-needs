"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { createMedication, logMedicationDose } from "../service/medications";
import { addMedicationSchema, logDoseSchema } from "../validation/medications";

export type AddMedicationState = ActionState;

export const addMedicationAction = defineFormAction(addMedicationSchema, (input) => {
  createMedication({
    name: input.name,
    dosage: input.dosage ?? null,
    frequency: input.frequency ?? null,
    startDate: input.startDate,
    endDate: input.endDate ?? null,
    notes: input.notes ?? null,
  });
});

export type LogDoseState = ActionState;

export const logDoseAction = defineFormAction(logDoseSchema, (input) => {
  logMedicationDose(input.medicationId, input.date);
});
