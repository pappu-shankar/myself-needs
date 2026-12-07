import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { rooms } from "../schema/rooms";

export type NewRoom = typeof rooms.$inferInsert;

export function listRoomsForFloor(floorId: number) {
  return getDb().select().from(rooms).where(eq(rooms.floorId, floorId)).orderBy(rooms.name).all();
}

/** Batched by floor, for assembling whole projects. */
export function listRoomsForFloors(floorIds: number[]) {
  return getDb()
    .select()
    .from(rooms)
    .where(inArray(rooms.floorId, floorIds))
    .orderBy(rooms.name, rooms.id)
    .all();
}

export function getRoomByIdRow(id: number) {
  return getDb().select().from(rooms).where(eq(rooms.id, id)).get();
}

export function insertRoom(entry: NewRoom) {
  return getDb().insert(rooms).values(entry).returning().get();
}

export function updateRoomRow(id: number, entry: Partial<NewRoom>) {
  return getDb().update(rooms).set(entry).where(eq(rooms.id, id)).returning().get();
}
