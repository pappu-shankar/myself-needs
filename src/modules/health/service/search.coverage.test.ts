import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { getDb } from "@/modules/core/db/client";
import { gymPrograms } from "../db/schema/gym/programs";
import { gymRoutines } from "../db/schema/gym/routines";
import { gymWorkouts } from "../db/schema/gym/workouts";
import { gymBodyMeasurements } from "../db/schema/gym/body-measurements";
import { gymProgressPhotos } from "../db/schema/gym/progress-photos";
import { searchHealth } from "./search";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

function seedWorkout(name: string, notes: string | null = null) {
  return getDb()
    .insert(gymWorkouts)
    .values({ date: "2026-08-01", startedAt: "2026-08-01T07:00:00Z", name, notes })
    .returning()
    .get();
}

describe("health search coverage", () => {
  it("finds a workout by name or note, case-insensitively, linking to its detail page", () => {
    const byName = seedWorkout("Heavy Legs");
    const byNote = seedWorkout("Push", "felt great after deload");

    expect(searchHealth("heavy legs")).toEqual([
      {
        type: "workout",
        id: byName.id,
        label: "Heavy Legs",
        subtitle: "2026-08-01",
        href: `/health/gym/history/${byName.id}`,
      },
    ]);
    expect(searchHealth("DELOAD").map((r) => r.id)).toEqual([byNote.id]);
  });

  it("finds programs and flags archived ones", () => {
    getDb()
      .insert(gymPrograms)
      .values({
        name: "Summer Cut",
        kind: "block",
        startDate: "2026-06-01",
        weeks: 8,
        status: "archived",
      })
      .run();

    expect(searchHealth("summer cut")).toEqual([
      expect.objectContaining({
        type: "program",
        subtitle: "Archived",
        href: "/health/gym/programs",
      }),
    ]);
  });

  it("flags archived routines", () => {
    getDb().insert(gymRoutines).values({ name: "Old split", archivedAt: "2026-01-01" }).run();

    expect(searchHealth("old split")).toEqual([
      expect.objectContaining({ type: "routine", subtitle: "Archived" }),
    ]);
  });

  it("finds measurement and progress photo notes", () => {
    getDb()
      .insert(gymBodyMeasurements)
      .values({ date: "2026-08-01", site: "waist", value: 80, note: "after holiday" })
      .run();
    getDb()
      .insert(gymProgressPhotos)
      .values({
        date: "2026-08-02",
        pose: "front",
        image: Buffer.from([1]),
        mimeType: "image/jpeg",
        width: 1,
        height: 1,
        note: "beach trip",
      })
      .run();

    expect(searchHealth("holiday")).toEqual([
      expect.objectContaining({ type: "measurement", href: "/health/gym/body" }),
    ]);
    expect(searchHealth("beach")).toEqual([
      expect.objectContaining({ type: "progress_photo", href: "/health/gym/body/photos" }),
    ]);
  });

  it("returns nothing when nothing matches", () => {
    seedWorkout("Heavy Legs");

    expect(searchHealth("zzzz-none")).toEqual([]);
  });

  it("caps workouts at 8 and the query count does not grow with rows", () => {
    for (let i = 0; i < 2; i++) seedWorkout(`Session ${i}`);
    searchHealth("session"); // warm-up: the first call seeds the exercise catalog
    const few = countQueries(() => searchHealth("session"));
    for (let i = 2; i < 25; i++) seedWorkout(`Session ${i}`);
    let results: ReturnType<typeof searchHealth> = [];
    const many = countQueries(() => {
      results = searchHealth("session");
    });

    expect(many).toBe(few);
    expect(results.filter((r) => r.type === "workout")).toHaveLength(8);
  });
});
