import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { openings } from "../schema/openings";

export type NewOpening = typeof openings.$inferInsert;

export function listOpeningsForRoom(roomId: number) {
  return getDb().select().from(openings).where(eq(openings.roomId, roomId)).all();
}

/** Batched by room, for assembling whole projects. */
export function listOpeningsForRooms(roomIds: number[]) {
  return getDb()
    .select()
    .from(openings)
    .where(inArray(openings.roomId, roomIds))
    .orderBy(openings.id)
    .all();
}

export function getOpeningByIdRow(id: number) {
  return getDb().select().from(openings).where(eq(openings.id, id)).get();
}

export function insertOpening(entry: NewOpening) {
  return getDb().insert(openings).values(entry).returning().get();
}

export function updateOpeningRow(id: number, entry: Partial<NewOpening>) {
  return getDb().update(openings).set(entry).where(eq(openings.id, id)).returning().get();
}
