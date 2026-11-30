import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { fixtures } from "../schema/fixtures";

export type NewFixture = typeof fixtures.$inferInsert;

export function listFixturesForFloor(floorId: number) {
  return getDb().select().from(fixtures).where(eq(fixtures.floorId, floorId)).all();
}

/** Batched by floor, for assembling whole projects. */
export function listFixturesForFloors(floorIds: number[]) {
  return getDb()
    .select()
    .from(fixtures)
    .where(inArray(fixtures.floorId, floorIds))
    .orderBy(fixtures.id)
    .all();
}

export function getFixtureByIdRow(id: number) {
  return getDb().select().from(fixtures).where(eq(fixtures.id, id)).get();
}

export function insertFixture(entry: NewFixture) {
  return getDb().insert(fixtures).values(entry).returning().get();
}

export function updateFixtureRow(id: number, entry: Partial<NewFixture>) {
  return getDb().update(fixtures).set(entry).where(eq(fixtures.id, id)).returning().get();
}
