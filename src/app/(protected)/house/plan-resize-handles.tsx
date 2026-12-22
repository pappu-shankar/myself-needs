"use client";

import { useEffect, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { RoomFormValues } from "./room-form";

const TOUCH_TARGET_PX = 44;
const DOT_RADIUS = 0.12; // meters

/** Screen pixels per plan metre, so a target can be sized for a finger. 0 until measured. */
function usePixelsPerMetre(
  svgRef: RefObject<SVGSVGElement | null>,
  view: { width: number; height: number },
): number {
  const [box, setBox] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setBox(entry.contentRect));
    observer.observe(svg);
    return () => observer.disconnect();
  }, [svgRef]);
  // The default `preserveAspectRatio` fits the whole viewBox, keeping proportions.
  return Math.min(box.width / view.width, box.height / view.height);
}

/**
 * Each room's corner resize handle, drawn after every room so a neighbour
 * cannot cover a shared corner. The plan is in metres, so on a touch screen an
 * unpainted circle, 44 screen pixels across, takes the finger. (A
 * `non-scaling-stroke` ring would not do: browsers do not hit-test it at its
 * drawn width.)
 */
export function ResizeHandles({
  svgRef,
  view,
  rooms,
  onPointerDown,
}: {
  svgRef: RefObject<SVGSVGElement | null>;
  view: { width: number; height: number };
  rooms: RoomFormValues[];
  onPointerDown: (e: ReactPointerEvent<SVGGElement>, room: RoomFormValues) => void;
}) {
  const scale = usePixelsPerMetre(svgRef, view);
  const hitRadius = scale > 0 ? Math.max(DOT_RADIUS, TOUCH_TARGET_PX / 2 / scale) : DOT_RADIUS;

  return rooms.map((room) => (
    <g
      key={room.id}
      data-testid={`resize-${room.id}`}
      className="cursor-nwse-resize"
      onPointerDown={(e) => onPointerDown(e, room)}
    >
      <circle
        cx={room.x + room.width}
        cy={room.z + room.depth}
        r={hitRadius}
        fill="transparent"
        className="pointer-events-none pointer-coarse:pointer-events-auto"
      />
      <circle
        cx={room.x + room.width}
        cy={room.z + room.depth}
        r={DOT_RADIUS}
        className="fill-background stroke-foreground"
        // In screen pixels, as the stroke does not scale.
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  ));
}
