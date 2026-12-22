import { DomainError } from "@/modules/core/errors";
import { BACKUP_FORMAT, type GymBackupV1 } from "../../importers/backup";
import type { ImportedSet, ImportedWorkout } from "../../importers/types";
import {
  getSettingsRow,
  inTransaction,
  insertMeasurement,
  insertReadinessIfMissing,
  insertSettingsIfMissing,
  listActiveExercises,
  listMeasurements,
  listReadiness,
  listWeightEntries,
  listWorkoutsForExport,
} from "../../db/queries/gym/import";
import { ensureExerciseCatalog } from "./catalog";
import {
  importWeighIns,
  importWorkouts,
  type ImportWeighInsResult,
  type ImportWorkoutsResult,
} from "./import-history";
import { mergeRoutines, readRoutines, toPlanExercise } from "./import-plans";
import { ExerciseIndex, setValuesOf } from "./import-shared";

/** The full gym backup (import.ts describes the whole flow). */

export interface ImportBackupResult {
  exercisesCreated: number;
  routinesCreated: number;
  routinesSkipped: number;
  workouts: ImportWorkoutsResult;
  weighIns: ImportWeighInsResult;
  measurementsCreated: number;
  readinessCreated: number;
  settingsApplied: boolean;
}

/** Everything gym-related except in-progress sessions, programs and training maxes. */
export function exportBackup(): GymBackupV1 {
  ensureExerciseCatalog();
  const { routines, week } = readRoutines();
  const { workouts, entries, sets } = listWorkoutsForExport();

  const setsByEntry = new Map<number, ImportedSet[]>();
  for (const s of sets) {
    const list = setsByEntry.get(s.workoutExerciseId) ?? [];
    list.push(setValuesOf(s));
    setsByEntry.set(s.workoutExerciseId, list);
  }
  const entriesByWorkout = new Map<number, ImportedWorkout["exercises"]>();
  for (const e of entries) {
    const list = entriesByWorkout.get(e.workoutId) ?? [];
    list.push({ name: e.name, notes: e.notes, sets: setsByEntry.get(e.id) ?? [] });
    entriesByWorkout.set(e.workoutId, list);
  }
  const refs = new Set<string>();
  const exportedWorkouts = workouts.map((w): ImportedWorkout => {
    let ref = w.importRef ?? `backup:${w.startedAt}:${w.name}`;
    if (refs.has(ref)) ref = `${ref}#${w.id}`;
    refs.add(ref);
    return {
      ref,
      date: w.date,
      startedAt: w.startedAt,
      finishedAt: w.finishedAt,
      name: w.name,
      notes: w.notes,
      exercises: (entriesByWorkout.get(w.id) ?? []).filter((e) => e.sets.length > 0),
    };
  });

  const settings = getSettingsRow();
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    customExercises: listActiveExercises()
      .filter((e) => e.isCustom)
      .map(toPlanExercise),
    routines,
    week,
    workouts: exportedWorkouts,
    weighIns: listWeightEntries().map((e) => ({ date: e.date, weightKg: e.value })),
    measurements: listMeasurements().map((m) => ({
      date: m.date,
      site: m.site,
      value: m.value,
      note: m.note,
    })),
    readiness: listReadiness().map((r) => ({
      date: r.date,
      sleepQuality: r.sleepQuality,
      energy: r.energy,
      soreness: r.soreness,
      stress: r.stress,
      motivation: r.motivation,
      note: r.note,
    })),
    settings: settings
      ? {
          sex: settings.sex,
          heightCm: settings.heightCm,
          goalWeightKg: settings.goalWeightKg,
          effortScale: settings.effortScale,
          defaultRestSec: settings.defaultRestSec,
          e1rmFormula: settings.e1rmFormula,
          barWeightKg: settings.barWeightKg,
          platesKg: settings.platesKg,
          ownedEquipment: settings.ownedEquipment,
          weeklySessionGoal: settings.weeklySessionGoal,
          sleepTargetHours: settings.sleepTargetHours,
          askBodyweightOnStart: settings.askBodyweightOnStart,
          keepAwake: settings.keepAwake,
          restSound: settings.restSound,
          restNotifications: settings.restNotifications,
        }
      : null,
  };
}

/**
 * Merges a backup. Idempotent: exercises by name, routines by name (an existing
 * routine is kept, never renamed), workouts by `ref`, weigh-ins by date + value,
 * measurements by date + site, readiness by date; settings only when none exist.
 * Large backups should be sent in pieces (`splitBackup` in importers/backup.ts).
 */
export function importBackup(backup: GymBackupV1): ImportBackupResult {
  if (backup.format !== BACKUP_FORMAT) throw new DomainError("This isn't a gym backup.");
  // Seeded outside the transaction: the "already seeded" flag survives a rollback.
  ensureExerciseCatalog();
  // All or nothing; the inner transactions become savepoints.
  return inTransaction(() => restoreBackup(backup));
}

function restoreBackup(backup: GymBackupV1): ImportBackupResult {
  const structural = inTransaction(() => {
    const index = new ExerciseIndex();
    for (const ex of backup.customExercises) index.resolvePlanExercise(ex);
    const routines = mergeRoutines(backup.routines, backup.week, "skip", index);

    const haveMeasurement = new Set(listMeasurements().map((m) => `${m.date}|${m.site}`));
    let measurementsCreated = 0;
    for (const m of backup.measurements) {
      const key = `${m.date}|${m.site}`;
      if (haveMeasurement.has(key)) continue;
      haveMeasurement.add(key);
      insertMeasurement({ date: m.date, site: m.site, value: m.value, note: m.note });
      measurementsCreated++;
    }
    let readinessCreated = 0;
    for (const r of backup.readiness) {
      if (insertReadinessIfMissing(r)) readinessCreated++;
    }
    let settingsApplied = false;
    if (backup.settings) settingsApplied = insertSettingsIfMissing({ id: 1, ...backup.settings });
    return { routines, measurementsCreated, readinessCreated, settingsApplied };
  });
  const workouts = importWorkouts(backup.workouts, "backup");
  const weighIns = importWeighIns(backup.weighIns);
  return {
    exercisesCreated: structural.routines.exercisesCreated + workouts.exercisesCreated,
    routinesCreated: structural.routines.routinesCreated,
    routinesSkipped: structural.routines.routinesSkipped,
    workouts,
    weighIns,
    measurementsCreated: structural.measurementsCreated,
    readinessCreated: structural.readinessCreated,
    settingsApplied: structural.settingsApplied,
  };
}
