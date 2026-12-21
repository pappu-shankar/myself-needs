import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { wallStyles } from "../schema/wall-styles";

export type NewWallStyle = typeof wallStyles.$inferInsert;

/** Batched by room; id order matters, the renderer uses a wall's last row. */
export function listWallStylesForRooms(roomIds: number[]) {
  return getDb()
    .select()
    .from(wallStyles)
    .where(inArray(wallStyles.roomId, roomIds))
    .orderBy(wallStyles.id)
    .all();
}

export function insertWallStyle(entry: NewWallStyle) {
  return getDb().insert(wallStyles).values(entry).returning().get();
}

export function updateWallStyleRow(id: number, entry: Partial<NewWallStyle>) {
  return getDb().update(wallStyles).set(entry).where(eq(wallStyles.id, id)).returning().get();
}
