"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { todayIso } from "@/lib/dates";
import { createProgram, deleteProgram, endProgram } from "../../service/gym/programs";
import { deleteTrainingMax, setTrainingMax } from "../../service/gym/training-maxes";
import {
  createProgramSchema,
  endProgramSchema,
  deleteProgramSchema,
  setTrainingMaxSchema,
  deleteTrainingMaxSchema,
} from "../../validation/gym/programs";

export type CreateProgramState = ActionState<{ id: number }>;
export type SetTrainingMaxState = ActionState<{ id: number }>;

/** Starting a program completes whichever one was active. */
export const createProgramAction = defineFormAction(
  createProgramSchema,
  (input) => ({
    id: createProgram({
      ...input,
      setRampPerWeek: input.setRampPerWeek ?? 0,
      notes: input.notes ?? null,
    }).id,
  }),
  { name: "health:gym-create-program", idempotent: true },
);

export const endProgramAction = defineAction(
  endProgramSchema,
  ({ id, status }) => {
    endProgram(id, status);
  },
  { name: "health:gym-end-program" },
);

export const deleteProgramAction = defineAction(
  deleteProgramSchema,
  ({ id }) => {
    deleteProgram(id);
  },
  { name: "health:gym-delete-program" },
);

/** Effective date defaults to today; the same lift and date again replaces the value. */
export const setTrainingMaxAction = defineFormAction(
  setTrainingMaxSchema,
  (input) => ({
    id: setTrainingMax({
      exerciseId: input.exerciseId,
      trainingMaxKg: input.trainingMaxKg,
      effectiveFrom: input.effectiveFrom ?? todayIso(),
      note: input.note ?? null,
    }).id,
  }),
  { name: "health:gym-set-training-max" },
);

export const deleteTrainingMaxAction = defineAction(
  deleteTrainingMaxSchema,
  ({ id }) => {
    deleteTrainingMax(id);
  },
  { name: "health:gym-delete-training-max" },
);
