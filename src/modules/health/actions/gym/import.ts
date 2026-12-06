"use server";

import { defineAction } from "@/modules/core/action/define-action";
import { type GymBackupV1 } from "../../importers/backup";
import type { PlanFileV1 } from "../../importers/types";
import {
  exportBackup,
  exportPlanFile,
  importBackup,
  importPlanFile,
  importWeighIns,
  importWorkouts,
} from "../../service/gym/import";
import {
  importWorkoutsSchema,
  importWeighInsSchema,
  importPlanFileSchema,
  importBackupSchema,
  exportPlanFileSchema,
  exportBackupSchema,
} from "../../validation/gym/import";

/** One chunk of parsed workouts (<= 500 per call; send 200 or fewer). */
export const importWorkoutsAction = defineAction(
  importWorkoutsSchema,
  ({ source, workouts }) => importWorkouts(workouts, source),
  { name: "health:gym-import-workouts" },
);

/** One chunk of body weights (<= 20 000 per call). */
export const importWeighInsAction = defineAction(
  importWeighInsSchema,
  ({ weighIns }) => importWeighIns(weighIns),
  { name: "health:gym-import-weigh-ins" },
);

export const importPlanFileAction = defineAction(
  importPlanFileSchema,
  ({ plan }) => importPlanFile(plan as PlanFileV1),
  { name: "health:gym-import-plan" },
);

/** A backup, or one piece of a split backup (<= 500 workouts per call). */
export const importBackupAction = defineAction(
  importBackupSchema,
  ({ backup }) => importBackup(backup as GymBackupV1),
  { name: "health:gym-import-backup" },
);

export const exportPlanFileAction = defineAction(
  exportPlanFileSchema,
  ({ routineIds }) => exportPlanFile(routineIds),
  { name: "health:gym-export-plan", revalidate: false, readOnly: true },
);

export const exportBackupAction = defineAction(exportBackupSchema, () => exportBackup(), {
  name: "health:gym-export-backup",
  revalidate: false,
  readOnly: true,
});
