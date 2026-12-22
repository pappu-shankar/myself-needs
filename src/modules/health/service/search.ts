import type { SearchResult } from "@/types/search";
import {
  searchExercisesByName,
  searchMedicationsByName,
  searchMetricsByLabel,
  searchProgramsByName,
  searchProgressPhotosByNote,
  searchBodyMeasurementsByNote,
  searchRoutinesByName,
  searchWorkouts,
} from "../db/queries/search";
import { ensureExerciseCatalog } from "./gym/catalog";

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function searchHealth(query: string): SearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const metrics: SearchResult[] = searchMetricsByLabel(trimmed).map((m) => ({
    type: "metric",
    id: m.id,
    label: m.label,
    subtitle: m.date,
    href: "/health",
  }));

  const medications: SearchResult[] = searchMedicationsByName(trimmed).map((m) => ({
    type: "medication",
    id: m.id,
    label: m.name,
    subtitle: m.dosage ?? undefined,
    href: "/health",
  }));

  ensureExerciseCatalog();
  const exercises: SearchResult[] = searchExercisesByName(trimmed).map((e) => ({
    type: "exercise",
    id: e.id,
    label: e.name,
    subtitle: `${e.archivedAt ? "Archived · " : ""}${e.bodyPart} · ${e.equipment}`,
    href: `/health/gym/library/${e.id}`,
  }));

  const routines: SearchResult[] = searchRoutinesByName(trimmed).map((r) => ({
    type: "routine",
    id: r.id,
    label: r.name,
    subtitle: r.archivedAt ? "Archived" : "Gym routine",
    href: `/health/gym/routines/${r.id}`,
  }));

  const programs: SearchResult[] = searchProgramsByName(trimmed).map((p) => ({
    type: "program",
    id: p.id,
    label: p.name,
    subtitle: p.status === "archived" ? "Archived" : `${capitalize(p.status)} · ${p.kind}`,
    href: "/health/gym/programs",
  }));

  const workouts: SearchResult[] = searchWorkouts(trimmed).map((w) => ({
    type: "workout",
    id: w.id,
    label: w.name,
    subtitle: w.date,
    href: `/health/gym/history/${w.id}`,
  }));

  const measurements: SearchResult[] = searchBodyMeasurementsByNote(trimmed).map((m) => ({
    type: "measurement",
    id: m.id,
    label: m.note ?? "",
    subtitle: `${m.site} · ${m.date}`,
    href: "/health/gym/body",
  }));

  const photos: SearchResult[] = searchProgressPhotosByNote(trimmed).map((p) => ({
    type: "progress_photo",
    id: p.id,
    label: p.note ?? "",
    subtitle: `${p.pose} · ${p.date}`,
    href: "/health/gym/body/photos",
  }));

  return [
    ...metrics,
    ...medications,
    ...routines,
    ...exercises,
    ...programs,
    ...workouts,
    ...measurements,
    ...photos,
  ];
}
