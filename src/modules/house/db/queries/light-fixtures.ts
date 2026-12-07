import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { lightFixtures } from "../schema/light-fixtures";

export type NewLightFixture = typeof lightFixtures.$inferInsert;

export function listLightFixturesForRoom(roomId: number) {
  return getDb().select().from(lightFixtures).where(eq(lightFixtures.roomId, roomId)).all();
}

/** Batched by room, for assembling whole projects. */
export function listLightFixturesForRooms(roomIds: number[]) {
  return getDb()
    .select()
    .from(lightFixtures)
    .where(inArray(lightFixtures.roomId, roomIds))
    .orderBy(lightFixtures.id)
    .all();
}

export function getLightFixtureByIdRow(id: number) {
  return getDb().select().from(lightFixtures).where(eq(lightFixtures.id, id)).get();
}

export function insertLightFixture(entry: NewLightFixture) {
  return getDb().insert(lightFixtures).values(entry).returning().get();
}

export function updateLightFixtureRow(id: number, entry: Partial<NewLightFixture>) {
  return getDb().update(lightFixtures).set(entry).where(eq(lightFixtures.id, id)).returning().get();
}
