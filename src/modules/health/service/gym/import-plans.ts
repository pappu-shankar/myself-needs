import { DomainError } from "@/modules/core/errors";
import type { ExerciseMode } from "../../gym-types";
import { PLAN_FILE_FORMAT } from "../../importers/plan-file";
import type { PlanFileEntry, PlanFileExercise, PlanFileV1 } from "../../importers/types";
import {
  inTransaction,
  insertRoutineTree,
  listRoutineNames,
  listRoutinesForExport,
  listWeekSchedule,
  setWeekdayIfEmpty,
} from "../../db/queries/gym/import";
import { ExerciseIndex, lower, routineEntryFields } from "./import-shared";

/** Shareable plan files: routines plus the weekly schedule (import.ts describes the whole flow). */

export interface ImportPlanResult {
  routinesCreated: number;
  exercisesCreated: number;
}

export function toPlanExercise(row: {
  catalogKey: string | null;
  name: string;
  bodyPart: string;
  equipment: string;
  target: string;
  secondaryMuscles: string[];
  defaultMode: ExerciseMode;
  isBodyweight: boolean;
  isUnilateral: boolean;
}): PlanFileExercise {
  return {
    catalogKey: row.catalogKey,
    name: row.name,
    bodyPart: row.bodyPart,
    equipment: row.equipment,
    target: row.target,
    secondaryMuscles: row.secondaryMuscles,
    defaultMode: row.defaultMode,
    isBodyweight: row.isBodyweight,
    isUnilateral: row.isUnilateral,
  };
}

export function readRoutines(routineIds?: readonly number[]) {
  const { routines, entries } = listRoutinesForExport(routineIds);
  const week = listWeekSchedule();
  const indexById = new Map(routines.map((r, i) => [r.id, i]));
  const weekMap: PlanFileV1["week"] = {};
  for (let d = 0; d < 7; d++) {
    const row = week.find((w) => w.weekday === d);
    weekMap[String(d)] = row?.routineId != null ? (indexById.get(row.routineId) ?? null) : null;
  }
  return {
    routines: routines.map((r) => ({
      name: r.name,
      notes: r.notes,
      progressionPolicy: r.progressionPolicy,
      entries: entries
        .filter((e) => e.entry.routineId === r.id)
        .map(({ entry, exercise }): PlanFileEntry => ({
          exercise: toPlanExercise(exercise),
          ...routineEntryFields(entry),
        })),
    })),
    week: weekMap,
  };
}

/** Non-archived routines (or just `routineIds`) plus the weekly schedule, as a shareable file. */
export function exportPlanFile(routineIds?: number[]): PlanFileV1 {
  const { routines, week } = readRoutines(routineIds);
  return {
    format: PLAN_FILE_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    routines,
    week,
  };
}

interface RoutinesImport {
  routinesCreated: number;
  routinesSkipped: number;
  exercisesCreated: number;
}

/**
 * Merges routines + week into the database. `onClash` decides what a routine
 * whose name already exists does: "rename" adds it as "<name> (imported)",
 * "skip" (backups — re-import must not duplicate) keeps the existing one.
 * Week assignments only fill weekdays that are currently empty.
 */
export function mergeRoutines(
  routines: PlanFileV1["routines"],
  week: PlanFileV1["week"],
  onClash: "rename" | "skip",
  index: ExerciseIndex,
): RoutinesImport {
  const names = new Map(listRoutineNames().map((r) => [lower(r.name), r.id]));
  const idByIndex = new Map<number, number>();
  let routinesCreated = 0;
  let routinesSkipped = 0;

  routines.forEach((routine, i) => {
    let name = routine.name;
    const clash = names.get(lower(name));
    if (clash !== undefined) {
      if (onClash === "skip") {
        idByIndex.set(i, clash);
        routinesSkipped++;
        return;
      }
      name = `${routine.name} (imported)`;
      for (let n = 2; names.has(lower(name)); n++) name = `${routine.name} (imported ${n})`;
    }
    const id = insertRoutineTree(
      { name, notes: routine.notes, progressionPolicy: routine.progressionPolicy },
      routine.entries.map((entry, position) => ({
        exerciseId: index.resolvePlanExercise(entry.exercise).id,
        position,
        ...routineEntryFields(entry),
      })),
    );
    names.set(lower(name), id);
    idByIndex.set(i, id);
    routinesCreated++;
  });

  for (const [weekday, routineIndex] of Object.entries(week)) {
    const routineId = routineIndex === null ? undefined : idByIndex.get(routineIndex);
    if (routineId !== undefined) setWeekdayIfEmpty(Number(weekday), routineId);
  }
  return { routinesCreated, routinesSkipped, exercisesCreated: index.created };
}

/** Merges a plan file: nothing is overwritten (clashing routine names get " (imported)"). */
export function importPlanFile(plan: PlanFileV1): ImportPlanResult {
  if (plan.format !== PLAN_FILE_FORMAT) throw new DomainError("This isn't a gym plan file.");
  return inTransaction(() => {
    const result = mergeRoutines(plan.routines, plan.week, "rename", new ExerciseIndex());
    return { routinesCreated: result.routinesCreated, exercisesCreated: result.exercisesCreated };
  });
}
