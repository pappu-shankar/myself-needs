import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { furniture } from "../schema/furniture";

export type NewFurniture = typeof furniture.$inferInsert;

export function listFurnitureForRoom(roomId: number) {
  return getDb().select().from(furniture).where(eq(furniture.roomId, roomId)).all();
}

/** Batched by room, for assembling whole projects. */
export function listFurnitureForRooms(roomIds: number[]) {
  return getDb()
    .select()
    .from(furniture)
    .where(inArray(furniture.roomId, roomIds))
    .orderBy(furniture.id)
    .all();
}

export function getFurnitureByIdRow(id: number) {
  return getDb().select().from(furniture).where(eq(furniture.id, id)).get();
}

export function insertFurniture(entry: NewFurniture) {
  return getDb().insert(furniture).values(entry).returning().get();
}

export function updateFurnitureRow(id: number, entry: Partial<NewFurniture>) {
  return getDb().update(furniture).set(entry).where(eq(furniture.id, id)).returning().get();
}
