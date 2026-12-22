import { asc, desc, or } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { containsText, SEARCH_RESULT_LIMIT } from "@/lib/search-like";
import { healthMetrics } from "../schema/metrics";
import { medications } from "../schema/medications";
import { gymExercises } from "../schema/gym/exercises";
import { gymRoutines } from "../schema/gym/routines";
import { gymPrograms } from "../schema/gym/programs";
import { gymWorkouts } from "../schema/gym/workouts";
import { gymBodyMeasurements } from "../schema/gym/body-measurements";
import { gymProgressPhotos } from "../schema/gym/progress-photos";

export function searchMetricsByLabel(query: string) {
  return getDb()
    .select()
    .from(healthMetrics)
    .where(containsText(healthMetrics.label, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchMedicationsByName(query: string) {
  return getDb()
    .select()
    .from(medications)
    .where(containsText(medications.name, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

/** Archived exercises are included — the caller flags them. */
export function searchExercisesByName(query: string) {
  return getDb()
    .select({
      id: gymExercises.id,
      name: gymExercises.name,
      bodyPart: gymExercises.bodyPart,
      equipment: gymExercises.equipment,
      archivedAt: gymExercises.archivedAt,
    })
    .from(gymExercises)
    .where(containsText(gymExercises.name, query))
    .orderBy(desc(gymExercises.isFavorite), asc(gymExercises.name))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchRoutinesByName(query: string) {
  return getDb()
    .select({ id: gymRoutines.id, name: gymRoutines.name, archivedAt: gymRoutines.archivedAt })
    .from(gymRoutines)
    .where(containsText(gymRoutines.name, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchProgramsByName(query: string) {
  return getDb()
    .select({
      id: gymPrograms.id,
      name: gymPrograms.name,
      kind: gymPrograms.kind,
      status: gymPrograms.status,
    })
    .from(gymPrograms)
    .where(or(containsText(gymPrograms.name, query), containsText(gymPrograms.notes, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchWorkouts(query: string) {
  return getDb()
    .select({ id: gymWorkouts.id, name: gymWorkouts.name, date: gymWorkouts.date })
    .from(gymWorkouts)
    .where(or(containsText(gymWorkouts.name, query), containsText(gymWorkouts.notes, query)))
    .orderBy(desc(gymWorkouts.date))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchBodyMeasurementsByNote(query: string) {
  return getDb()
    .select({
      id: gymBodyMeasurements.id,
      site: gymBodyMeasurements.site,
      date: gymBodyMeasurements.date,
      note: gymBodyMeasurements.note,
    })
    .from(gymBodyMeasurements)
    .where(containsText(gymBodyMeasurements.note, query))
    .orderBy(desc(gymBodyMeasurements.date))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchProgressPhotosByNote(query: string) {
  return getDb()
    .select({
      id: gymProgressPhotos.id,
      pose: gymProgressPhotos.pose,
      date: gymProgressPhotos.date,
      note: gymProgressPhotos.note,
    })
    .from(gymProgressPhotos)
    .where(containsText(gymProgressPhotos.note, query))
    .orderBy(desc(gymProgressPhotos.date))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}
