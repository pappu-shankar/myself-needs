import { getRoomByIdRow, insertRoom, updateRoomRow, type NewRoom } from "../db/queries/rooms";
import { requireUpdated } from "./guards";

export function getRoom(id: number) {
  return getRoomByIdRow(id) ?? null;
}

export function createRoom(entry: NewRoom) {
  return insertRoom(entry);
}

export function updateRoom(id: number, entry: Partial<NewRoom>) {
  return requireUpdated(updateRoomRow(id, entry), "room");
}
