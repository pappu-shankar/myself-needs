"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import { createRoom, updateRoom } from "../service/rooms";
import { roomGeometrySchema, roomSchema, roomUpdateSchema } from "../validation/rooms";

export const addRoomAction = defineFormAction(
  roomSchema,
  (input) => ({
    id: createRoom(input).id,
  }),
  { idempotent: true },
);

export const updateRoomAction = defineFormAction(roomUpdateSchema, ({ id, ...entry }) => ({
  id: updateRoom(id, entry).id,
}));

export const setRoomGeometryAction = defineAction(roomGeometrySchema, ({ id, ...geometry }) => ({
  id: updateRoom(id, geometry).id,
}));
