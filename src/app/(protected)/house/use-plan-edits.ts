"use client";

import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { addRoomAction, setRoomGeometryAction } from "@/modules/house/actions/rooms";
import { addFurnitureAction } from "@/modules/house/actions/furniture";
import type { FurnitureCategory } from "@/modules/house/contracts";
import { useRunAction } from "../health/gym/routines/use-run-action";
import type { RoomFormValues } from "./room-form";
import type { HouseSelection } from "./selection";
import {
  FURNITURE_DEFAULT_SIZE,
  FURNITURE_LABELS,
  furnitureFormData,
  roomFormData,
} from "./plan-2d-data";
import {
  applyRoomDrag,
  findRoomAt,
  normalizeRect,
  placeInRoom,
  snapToGrid,
} from "./plan-2d-geometry";

const MIN_ROOM_SIZE = 0.3; // meters — a drawn/resized rect smaller than this is ignored, not saved
const CLICK_THRESHOLD = 0.05; // meters of pointer movement below which a room pointerdown+up counts as a click, not a drag

type DragState =
  | { kind: "draw"; start: [number, number]; current: [number, number] }
  | { kind: "move"; room: RoomFormValues; start: [number, number]; dx: number; dy: number }
  | { kind: "resize"; room: RoomFormValues; start: [number, number]; dx: number; dy: number };

/**
 * The floor plan's editing: drawing, moving and resizing rooms, and dropping
 * furniture. Saves call the Server Actions directly (there is no form), through
 * `useRunAction`, so a refusal or a lost connection becomes `error`.
 */
export function usePlanEdits({
  svgRef,
  floorId,
  rooms,
  onSelect,
}: {
  svgRef: RefObject<SVGSVGElement | null>;
  floorId: number;
  rooms: RoomFormValues[];
  onSelect?: (selection: HouseSelection) => void;
}) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const { error, run, clearError } = useRunAction();

  function toSvgPoint(clientX: number, clientY: number): [number, number] {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return [0, 0];
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return [transformed.x, transformed.y];
  }

  /** Takes the pointer for a new drag; a second finger or button is ignored. */
  function capture(e: ReactPointerEvent<Element>): [number, number] | null {
    e.stopPropagation();
    if (!e.isPrimary || e.button !== 0) return null;
    clearError();
    e.currentTarget.setPointerCapture(e.pointerId);
    return toSvgPoint(e.clientX, e.clientY);
  }

  function startDraw(e: ReactPointerEvent<Element>) {
    const p = capture(e);
    if (p) setDrag({ kind: "draw", start: p, current: p });
  }

  function startRoomDrag(
    e: ReactPointerEvent<Element>,
    kind: "move" | "resize",
    room: RoomFormValues,
  ) {
    const p = capture(e);
    if (p) setDrag({ kind, room, start: p, dx: 0, dy: 0 });
  }

  function onPointerMove(e: ReactPointerEvent<Element>) {
    if (!drag || !e.isPrimary) return;
    const [x, y] = toSvgPoint(e.clientX, e.clientY);
    if (drag.kind === "draw") setDrag({ ...drag, current: [x, y] });
    else setDrag({ ...drag, dx: x - drag.start[0], dy: y - drag.start[1] });
  }

  function onPointerUp(e: ReactPointerEvent<Element>) {
    if (!drag || !e.isPrimary) return;
    setDrag(null);

    if (drag.kind === "draw") {
      const rect = normalizeRect(...drag.start, ...drag.current);
      if (rect.width < MIN_ROOM_SIZE || rect.height < MIN_ROOM_SIZE) return; // stray click on empty canvas, not a real draw
      const data = roomFormData(floorId, {
        name: "New room",
        type: "other",
        x: snapToGrid(rect.x),
        z: snapToGrid(rect.y),
        width: snapToGrid(rect.width),
        depth: snapToGrid(rect.height),
        wallHeight: null,
        color: null,
        material: null,
        notes: null,
      });
      run(
        () => addRoomAction({}, data),
        (created) => created && onSelect?.({ kind: "room", id: created.id }),
      );
      return;
    }

    const { kind, room, dx, dy } = drag;
    if (Math.abs(dx) <= CLICK_THRESHOLD && Math.abs(dy) <= CLICK_THRESHOLD) {
      onSelect?.({ kind: "room", id: room.id });
      return;
    }

    const next = applyRoomDrag(room, kind, dx, dy, MIN_ROOM_SIZE);
    const { x, z, width, depth } = room;
    run(() =>
      setRoomGeometryAction({
        id: room.id,
        ...(kind === "move"
          ? { x: snapToGrid(next.x), z: snapToGrid(next.z), width, depth }
          : { x, z, width: snapToGrid(next.width), depth: snapToGrid(next.depth) }),
      }),
    );
  }

  /** A catalog chip let go at a point of the viewport. */
  function dropFurniture(category: FurnitureCategory, clientX: number, clientY: number) {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || clientX < box.left || clientX > box.right) return;
    if (clientY < box.top || clientY > box.bottom) return;

    const [x, y] = toSvgPoint(clientX, clientY);
    const room = findRoomAt(rooms, x, y);
    if (!room) return; // dropped outside any room — furniture must belong to one

    const size = FURNITURE_DEFAULT_SIZE[category];
    const at = placeInRoom(room, size, x, y);
    const data = furnitureFormData(room.id, {
      name: FURNITURE_LABELS[category],
      category,
      x: snapToGrid(at.x),
      z: snapToGrid(at.z),
      ...size,
    });
    run(
      () => addFurnitureAction({}, data),
      (created) => created && onSelect?.({ kind: "furniture", id: created.id }),
    );
  }

  /** The in-progress drag applied on top of a room's saved position/size, so the rect follows the pointer before the server round trip lands. */
  function liveRoom(room: RoomFormValues): RoomFormValues {
    if ((drag?.kind === "move" || drag?.kind === "resize") && drag.room.id === room.id) {
      return applyRoomDrag(room, drag.kind, drag.dx, drag.dy, MIN_ROOM_SIZE);
    }
    return room;
  }

  return {
    error,
    drawing: drag?.kind === "draw" ? normalizeRect(...drag.start, ...drag.current) : null,
    liveRoom,
    startDraw,
    startRoomDrag,
    dropFurniture,
    onPointerMove,
    onPointerUp,
    onPointerCancel: () => setDrag(null),
  };
}
