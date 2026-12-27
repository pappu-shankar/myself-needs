"use client";

import { useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/alert";
import type { RoomFormValues } from "./room-form";
import type { OpeningFormValues } from "./opening-form";
import type { FurnitureFormValues } from "./furniture-form";
import type { HouseSelection } from "./selection";
import { FurnitureCatalog } from "./furniture-catalog";
import { downloadDataUrl } from "./download-file";
import { DimensionLine } from "./plan-2d-parts";
import { ResizeHandles } from "./plan-resize-handles";
import { usePlanEdits } from "./use-plan-edits";
import { computePlanFootprint, computeOpeningSegment } from "./plan-2d-geometry";

const PADDING = 1.5; // meters of margin around the footprint, for dimension lines/labels
const DIM_OFFSET = 0.5; // meters — how far outside the room a dimension line sits
const OPENING_COLORS: Record<string, string> = { door: "#8d5a3b", window: "#7fd8f0" };

/**
 * A top-down 2D CAD-style plan of one floor — SVG, in meters directly (the
 * `viewBox` is in plan units, so no pixel/meter scale factor to track).
 * `vectorEffect="non-scaling-stroke"` keeps stroke widths visually constant
 * regardless of a room's size — so `strokeWidth` and `strokeDasharray` are in
 * screen pixels, not meters (a meter-sized 0.05 would draw a twentieth of a pixel). Supports drawing a brand-new room by
 * click-dragging empty canvas, moving/resizing an existing room by dragging its
 * body/corner handle, and placing furniture dragged from the catalog above (see
 * `usePlanEdits`).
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
  const {
    error,
    drawing,
    liveRoom,
    startDraw,
    startRoomDrag,
    dropFurniture,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
  } = usePlanEdits({ svgRef, floorId, rooms, onSelect });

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

  return (
    <div className="flex flex-col gap-2">
      <FurnitureCatalog onDrop={dropFurniture} />
      <div className="mt-1 flex justify-end">
        <Button type="button" size="sm" variant="outline" onClick={handleExport}>
          Export SVG
        </Button>
      </div>
      <FormNotice error={error} />
      <div className="h-[min(65dvh,30rem)] min-h-72 w-full touch-none overflow-hidden rounded-xl ring-1 ring-foreground/10">
        <svg
          ref={svgRef}
          viewBox={`${view.minX} ${view.minY} ${view.width} ${view.height}`}
          className="size-full bg-background"
          onPointerDown={startDraw}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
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
                  strokeWidth={1.5}
                  vectorEffect="non-scaling-stroke"
                  className="cursor-move text-foreground"
                  onPointerDown={(e) => startRoomDrag(e, "move", room)}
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
                      strokeWidth={3}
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
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                      className="text-foreground"
                    />
                  </g>
                ))}
              </g>
            );
          })}
          <ResizeHandles
            svgRef={svgRef}
            view={view}
            rooms={rooms.map(liveRoom)}
            onPointerDown={(e, room) => {
              // The saved room, not the live one the handle is drawn from.
              const saved = rooms.find((r) => r.id === room.id) ?? room;
              startRoomDrag(e, "resize", saved);
            }}
          />
          {drawing && (
            <rect
              {...drawing}
              fill="none"
              stroke="currentColor"
              strokeDasharray="6 4"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
              className="pointer-events-none text-foreground"
            />
          )}
        </svg>
      </div>
    </div>
  );
}
