"use client";

import { useState, type PointerEvent as ReactPointerEvent } from "react";
import { FURNITURE_CATEGORIES, type FurnitureCategory } from "@/modules/house/contracts";
import { FURNITURE_LABELS } from "./plan-2d-data";

interface Ghost {
  category: FurnitureCategory;
  x: number;
  y: number;
}

/**
 * The furniture categories, dragged onto the floor plan to place a
 * default-sized item. Pointer events, not HTML drag and drop, which never
 * starts from a touch: the chip captures the pointer, a copy of it follows,
 * and `onDrop` gets the viewport point where it was let go. The keyboard route
 * is "Add furniture" on the room's table.
 */
export function FurnitureCatalog({
  onDrop,
}: {
  onDrop: (category: FurnitureCategory, clientX: number, clientY: number) => void;
}) {
  const [ghost, setGhost] = useState<Ghost | null>(null);

  function start(e: ReactPointerEvent<HTMLDivElement>, category: FurnitureCategory) {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault(); // no text selection while dragging with a mouse
    e.currentTarget.setPointerCapture(e.pointerId);
    setGhost({ category, x: e.clientX, y: e.clientY });
  }

  function move(e: ReactPointerEvent<HTMLDivElement>) {
    if (ghost && e.isPrimary) setGhost({ ...ghost, x: e.clientX, y: e.clientY });
  }

  function end(e: ReactPointerEvent<HTMLDivElement>) {
    if (!ghost || !e.isPrimary) return;
    setGhost(null);
    onDrop(ghost.category, e.clientX, e.clientY);
  }

  return (
    <div
      className="flex flex-wrap gap-2"
      role="list"
      aria-label="Furniture catalog — drag onto the floor plan to place"
    >
      {FURNITURE_CATEGORIES.map((category) => (
        <div
          key={category}
          role="listitem"
          onPointerDown={(e) => start(e, category)}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={() => setGhost(null)}
          // `touch-none`, or a downward drag scrolls the page instead.
          className="cursor-grab touch-none rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground select-none active:cursor-grabbing pointer-coarse:py-2.5"
        >
          {FURNITURE_LABELS[category]}
        </div>
      ))}
      {ghost && (
        <div
          aria-hidden="true"
          data-testid="furniture-ghost"
          className="pointer-events-none fixed z-popover -translate-x-1/2 -translate-y-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-lg"
          style={{ left: ghost.x, top: ghost.y }}
        >
          {FURNITURE_LABELS[ghost.category]}
        </div>
      )}
    </div>
  );
}
