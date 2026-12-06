"use client";

import {
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { addRoomAction, updateRoomAction } from "@/modules/house/actions/rooms";
import { addFurnitureAction } from "@/modules/house/actions/furniture";
import type { FurnitureCategory } from "@/modules/house/contracts";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/alert";
import type { ActionState } from "@/modules/core/action/types";
import type { RoomFormValues } from "./room-form";
import type { OpeningFormValues } from "./opening-form";
import type { FurnitureFormValues } from "./furniture-form";
import type { HouseSelection } from "./selection";
import { FURNITURE_CATEGORY_MIME } from "./furniture-catalog";
import { downloadDataUrl } from "./download-file";
import { DimensionLine } from "./plan-2d-parts";
import {
  FURNITURE_DEFAULT_SIZE,
  FURNITURE_LABELS,
  furnitureFormData,
  roomFormData,
} from "./plan-2d-data";
import {
  applyRoomDrag,
  computePlanFootprint,
  computeOpeningSegment,
  findRoomAt,
  normalizeRect,
  placeInRoom,
  snapToGrid,
} from "./plan-2d-geometry";

const PADDING = 1.5; // meters of margin around the footprint, for dimension lines/labels
const MIN_ROOM_SIZE = 0.3; // meters — a drawn/resized rect smaller than this is ignored, not saved
const CLICK_THRESHOLD = 0.05; // meters of pointer movement below which a room pointerdown+up counts as a click, not a drag
const DIM_OFFSET = 0.5; // meters — how far outside the room a dimension line sits
const OPENING_COLORS: Record<string, string> = { door: "#8d5a3b", window: "#7fd8f0" };

type DragState =
  | { kind: "draw"; start: [number, number]; current: [number, number] }
  | { kind: "move"; room: RoomFormValues; start: [number, number]; dx: number; dy: number }
  | { kind: "resize"; room: RoomFormValues; start: [number, number]; dx: number; dy: number };

/**
 * A top-down 2D CAD-style plan of one floor — SVG, in meters directly (the
 * `viewBox` is in plan units, so no pixel/meter scale factor to track).
 * `vectorEffect="non-scaling-stroke"` keeps stroke widths visually constant
 * regardless of a room's size. Supports drawing a brand-new room by
 * click-dragging empty canvas, and moving/resizing an existing room by
 * dragging its body/corner handle — both commit through the same
 * `addRoomAction`/`updateRoomAction` Server Actions the room form uses,
 * called directly (bypassing `useActionState`) since there's no form here.
 * A plain click (no drag) on a room opens its edit dialog, same as clicking
 * its wall in the 3D view — see `HouseSelection`. A save the server refuses
 * is shown above the plan rather than dropped.
 */
export function FloorPlan2D({
  floorId,
  floorName,
  rooms,
  openingsByRoom,
  furnitureByRoom,
  onSelect,
}: {
  floorId: number;
  floorName?: string;
  rooms: RoomFormValues[];
  openingsByRoom: Record<number, OpeningFormValues[]>;
  furnitureByRoom: Record<number, FurnitureFormValues[]>;
  onSelect?: (selection: HouseSelection) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Hands a finished save's result to the caller-visible state: a refusal is shown, success clears any earlier one. */
  function report<T>(result: ActionState<T>): ActionState<T> {
    setError(result.error ?? null);
    return result;
  }

  function handleExport() {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const serialized = new XMLSerializer().serializeToString(clone);
    downloadDataUrl(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`,
      `${floorName ?? `floor-${floorId}`}-plan.svg`,
    );
  }

  const footprint = useMemo(
    () =>
      computePlanFootprint(rooms.map((r) => ({ x: r.x, z: r.z, width: r.width, depth: r.depth }))),
    [rooms],
  );
  const view = footprint
    ? {
        minX: footprint.minX - PADDING,
        minY: footprint.minY - PADDING,
        width: footprint.maxX - footprint.minX + PADDING * 2,
        height: footprint.maxY - footprint.minY + PADDING * 2,
      }
    : { minX: -PADDING, minY: -PADDING, width: 6, height: 6 };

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

  function handleBackgroundPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toSvgPoint(e.clientX, e.clientY);
    setDrag({ kind: "draw", start: p, current: p });
  }

  function handleRoomPointerDown(e: ReactPointerEvent<SVGRectElement>, room: RoomFormValues) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ kind: "move", room, start: toSvgPoint(e.clientX, e.clientY), dx: 0, dy: 0 });
  }

  function handleResizePointerDown(e: ReactPointerEvent<SVGCircleElement>, room: RoomFormValues) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ kind: "resize", room, start: toSvgPoint(e.clientX, e.clientY), dx: 0, dy: 0 });
  }

  function handlePointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (!drag) return;
    const [x, y] = toSvgPoint(e.clientX, e.clientY);
    if (drag.kind === "draw") setDrag({ ...drag, current: [x, y] });
    else setDrag({ ...drag, dx: x - drag.start[0], dy: y - drag.start[1] });
  }

  async function handlePointerUp() {
    if (!drag) return;
    const finished = drag;
    setDrag(null);

    if (finished.kind === "draw") {
      const rect = normalizeRect(
        finished.start[0],
        finished.start[1],
        finished.current[0],
        finished.current[1],
      );
      if (rect.width < MIN_ROOM_SIZE || rect.height < MIN_ROOM_SIZE) return; // stray click on empty canvas, not a real draw
      const result = report(
        await addRoomAction(
          {},
          roomFormData(floorId, {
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
          }),
        ),
      );
      if (result.data) onSelect?.({ kind: "room", id: result.data.id });
      return;
    }

    const moved =
      Math.abs(finished.dx) > CLICK_THRESHOLD || Math.abs(finished.dy) > CLICK_THRESHOLD;
    if (!moved) {
      onSelect?.({ kind: "room", id: finished.room.id });
      return;
    }

    const next = applyRoomDrag(
      finished.room,
      finished.kind,
      finished.dx,
      finished.dy,
      MIN_ROOM_SIZE,
    );
    report(
      await updateRoomAction(
        {},
        roomFormData(floorId, {
          ...finished.room,
          x: finished.kind === "move" ? snapToGrid(next.x) : finished.room.x,
          z: finished.kind === "move" ? snapToGrid(next.z) : finished.room.z,
          width: finished.kind === "resize" ? snapToGrid(next.width) : finished.room.width,
          depth: finished.kind === "resize" ? snapToGrid(next.depth) : finished.room.depth,
        }),
      ),
    );
  }

  async function handleCatalogDrop(e: ReactDragEvent<SVGSVGElement>) {
    const category = e.dataTransfer.getData(FURNITURE_CATEGORY_MIME) as FurnitureCategory | "";
    if (!category) return;
    e.preventDefault();

    const [x, y] = toSvgPoint(e.clientX, e.clientY);
    const room = findRoomAt(rooms, x, y);
    if (!room) return; // dropped outside any room — furniture must belong to one

    const size = FURNITURE_DEFAULT_SIZE[category];
    const at = placeInRoom(room, size, x, y);
    const result = report(
      await addFurnitureAction(
        {},
        furnitureFormData(room.id, {
          name: FURNITURE_LABELS[category],
          category,
          x: snapToGrid(at.x),
          z: snapToGrid(at.z),
          ...size,
        }),
      ),
    );
    if (result.data) onSelect?.({ kind: "furniture", id: result.data.id });
  }

  /** The in-progress drag applied on top of a room's saved position/size, so the rect follows the pointer before the server round trip lands. */
  function liveRoom(room: RoomFormValues): RoomFormValues {
    if ((drag?.kind === "move" || drag?.kind === "resize") && drag.room.id === room.id) {
      return applyRoomDrag(room, drag.kind, drag.dx, drag.dy, MIN_ROOM_SIZE);
    }
    return room;
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <Button type="button" size="sm" variant="outline" onClick={handleExport}>
          Export SVG
        </Button>
      </div>
      <FormNotice error={error} />
      <div className="h-[min(65dvh,30rem)] min-h-72 w-full touch-none overflow-hidden rounded-xl ring-1 ring-foreground/10">
        <svg
          ref={svgRef}
          viewBox={`${view.minX} ${view.minY} ${view.width} ${view.height}`}
          className="h-full w-full bg-background"
          onPointerDown={(e) => {
            setError(null);
            handleBackgroundPointerDown(e);
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleCatalogDrop}
        >
          {rooms.map((room) => {
            const r = liveRoom(room);
            return (
              <g key={room.id}>
                <rect
                  x={r.x}
                  y={r.z}
                  width={r.width}
                  height={r.depth}
                  fill={r.color ?? "#d4d4d8"}
                  fillOpacity={0.35}
                  stroke="currentColor"
                  strokeWidth={0.05}
                  vectorEffect="non-scaling-stroke"
                  className="cursor-move text-foreground"
                  onPointerDown={(e) => handleRoomPointerDown(e, room)}
                />
                <text
                  x={r.x + r.width / 2}
                  y={r.z + r.depth / 2}
                  fontSize={0.22}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="pointer-events-none fill-foreground"
                >
                  {room.name}
                </text>
                <DimensionLine
                  x1={r.x}
                  y1={r.z - DIM_OFFSET}
                  x2={r.x + r.width}
                  y2={r.z - DIM_OFFSET}
                  label={`${r.width.toFixed(2)}m`}
                />
                <DimensionLine
                  x1={r.x - DIM_OFFSET}
                  y1={r.z}
                  x2={r.x - DIM_OFFSET}
                  y2={r.z + r.depth}
                  label={`${r.depth.toFixed(2)}m`}
                />
                {(openingsByRoom[room.id] ?? []).map((opening) => {
                  const seg = computeOpeningSegment(r, opening);
                  return (
                    <line
                      key={opening.id}
                      x1={seg.x1}
                      y1={seg.y1}
                      x2={seg.x2}
                      y2={seg.y2}
                      stroke={OPENING_COLORS[opening.type] ?? "#999"}
                      strokeWidth={0.08}
                      vectorEffect="non-scaling-stroke"
                      className="pointer-events-none"
                    />
                  );
                })}
                {(furnitureByRoom[room.id] ?? []).map((item) => (
                  <g
                    key={item.id}
                    className="cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelect?.({ kind: "furniture", id: item.id });
                    }}
                  >
                    <rect
                      x={r.x + item.x}
                      y={r.z + item.z}
                      width={item.width}
                      height={item.depth}
                      fill={item.color ?? "#71717a"}
                      fillOpacity={0.6}
                      stroke="currentColor"
                      strokeWidth={0.02}
                      vectorEffect="non-scaling-stroke"
                      className="text-foreground"
                    />
                  </g>
                ))}
                <circle
                  cx={r.x + r.width}
                  cy={r.z + r.depth}
                  r={0.12}
                  className="cursor-nwse-resize fill-background stroke-foreground"
                  strokeWidth={0.04}
                  vectorEffect="non-scaling-stroke"
                  onPointerDown={(e) => handleResizePointerDown(e, room)}
                />
              </g>
            );
          })}
          {drag?.kind === "draw" && (
            <rect
              {...normalizeRect(drag.start[0], drag.start[1], drag.current[0], drag.current[1])}
              fill="none"
              stroke="currentColor"
              strokeDasharray="0.1 0.1"
              strokeWidth={0.04}
              vectorEffect="non-scaling-stroke"
              className="pointer-events-none text-foreground"
            />
          )}
        </svg>
      </div>
    </div>
  );
}
