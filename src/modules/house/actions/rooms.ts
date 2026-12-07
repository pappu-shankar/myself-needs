"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { createRoom, updateRoom } from "../service/rooms";
import { roomSchema, roomUpdateSchema } from "../validation/rooms";

export const addRoomAction = defineFormAction(roomSchema, (input) => ({
  id: createRoom(input).id,
}));

export const updateRoomAction = defineFormAction(roomUpdateSchema, ({ id, ...entry }) => ({
  id: updateRoom(id, entry).id,
}));
