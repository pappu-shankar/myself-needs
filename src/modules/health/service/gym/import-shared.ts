import type { ExerciseMode } from "../../gym-types";
import { guessExerciseTraits, matchExercise } from "../../importers/name-match";
import type { ImportedSet, PlanFileEntry, PlanFileExercise } from "../../importers/types";
import {
  insertExercise,
  listActiveExercises,
  type ImportExerciseRow,
} from "../../db/queries/gym/import";
import { ensureExerciseCatalog } from "./catalog";

/** Pieces shared by the gym import and export paths (import.ts describes them). */

export const lower = (s: string) => s.trim().toLowerCase();

/** reps → weight × reps; distance → cardio; a held duration with no reps → time. */
export function inferMode(sets: readonly ImportedSet[]): ExerciseMode {
  if (sets.some((s) => (s.distanceKm ?? 0) > 0)) return "cardio";
  if (sets.length > 0 && sets.every((s) => !s.reps && (s.durationSec ?? 0) > 0)) return "time";
  return "reps";
}

/** A set's logged values, the same on the way out (backup) and the way in (import). */
export function setValuesOf(set: ImportedSet): ImportedSet {
  return {
    kind: set.kind,
    weightKg: set.weightKg,
    reps: set.reps,
    durationSec: set.durationSec,
    distanceKm: set.distanceKm,
    rpe: set.rpe,
    rir: set.rir,
  };
}

/** A routine entry's prescription — everything but the exercise itself and its position. */
export type RoutineEntryFields = Omit<PlanFileEntry, "exercise">;

/** Copies a routine entry's prescription between a stored row and a plan file, in either direction. */
export function routineEntryFields(entry: RoutineEntryFields): RoutineEntryFields {
  return {
    mode: entry.mode,
    sets: entry.sets,
    reps: entry.reps,
    repsMin: entry.repsMin,
    weightKg: entry.weightKg,
    durationSec: entry.durationSec,
    distanceKm: entry.distanceKm,
    restSec: entry.restSec,
    supersetGroup: entry.supersetGroup,
    perSide: entry.perSide,
    isBodyweight: entry.isBodyweight,
    progressionPolicy: entry.progressionPolicy,
    incrementKg: entry.incrementKg,
    targetRpe: entry.targetRpe,
    scheme: entry.scheme,
    notes: entry.notes,
  };
}

/** The exercise list (catalog + custom) with lookups, extended as exercises are created. */
export class ExerciseIndex {
  readonly rows: ImportExerciseRow[];
  private readonly byId = new Map<number, ImportExerciseRow>();
  private readonly byKey = new Map<string, ImportExerciseRow>();
  private readonly byName = new Map<string, ImportExerciseRow>();
  /** Stable array handed to the matcher (it caches preparation per array). */
  readonly candidates: Array<{ id: number; name: string; equipment: string }> = [];
  created = 0;

  constructor() {
    ensureExerciseCatalog();
    this.rows = listActiveExercises();
    for (const row of this.rows) this.register(row);
  }

  private register(row: ImportExerciseRow): void {
    this.byId.set(row.id, row);
    if (row.catalogKey) this.byKey.set(row.catalogKey, row);
    const name = lower(row.name);
    const known = this.byName.get(name);
    if (!known || (row.isCustom && !known.isCustom)) this.byName.set(name, row);
    this.candidates.push({ id: row.id, name: row.name, equipment: row.equipment });
  }

  get(id: number): ImportExerciseRow | undefined {
    return this.byId.get(id);
  }

  add(values: Parameters<typeof insertExercise>[0]): ImportExerciseRow {
    const id = insertExercise(values);
    const row: ImportExerciseRow = {
      id,
      name: values.name,
      equipment: values.equipment,
      bodyPart: values.bodyPart,
      target: values.target,
      secondaryMuscles: values.secondaryMuscles ?? [],
      catalogKey: values.catalogKey ?? null,
      defaultMode: values.defaultMode ?? "reps",
      isCustom: values.isCustom ?? false,
      isBodyweight: values.isBodyweight ?? false,
      isUnilateral: values.isUnilateral ?? false,
    };
    this.register(row);
    this.created++;
    return row;
  }

  /** Exercise for a plan-file / backup exercise: by catalog key, then name, else a new custom one. */
  resolvePlanExercise(ex: PlanFileExercise): ImportExerciseRow {
    const hit =
      (ex.catalogKey ? this.byKey.get(ex.catalogKey) : undefined) ??
      this.byName.get(lower(ex.name));
    if (hit) return hit;
    return this.add({
      name: ex.name,
      bodyPart: ex.bodyPart,
      equipment: ex.equipment,
      target: ex.target,
      secondaryMuscles: ex.secondaryMuscles,
      defaultMode: ex.defaultMode,
      isBodyweight: ex.isBodyweight,
      isUnilateral: ex.isUnilateral,
      isCustom: true,
    });
  }

  /** Exercise for a foreign name: confident match, else a custom exercise guessed from the name. */
  resolveForeignName(
    name: string,
    sets: readonly ImportedSet[],
  ): { row: ImportExerciseRow; matched: boolean } {
    const match = matchExercise(name, this.candidates);
    const matchedRow = match ? this.byId.get(match.id) : undefined;
    if (matchedRow) return { row: matchedRow, matched: true };
    const mode = inferMode(sets);
    const traits = guessExerciseTraits(name);
    const row = this.add({
      name: name.trim(),
      bodyPart: mode === "cardio" ? "cardio" : traits.bodyPart,
      equipment: traits.equipment,
      target: traits.target,
      defaultMode: mode,
      isBodyweight: mode === "reps" && sets.every((s) => s.weightKg === null),
      isCustom: true,
    });
    return { row, matched: false };
  }
}
