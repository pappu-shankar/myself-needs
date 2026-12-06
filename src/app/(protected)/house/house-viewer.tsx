"use client";

import { useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import type { HouseModel } from "@/modules/house";
import { Button } from "@/components/ui/button";
import { downloadDataUrl } from "./download-file";
import type { HouseSelection } from "./selection";
import { Scene, VIEW_MODES, type ViewMode } from "./viewer-scene";

export type { HouseSelection } from "./selection";

const VIEW_MODE_LABELS: Record<ViewMode, string> = {
  "3d": "3D",
  north: "North",
  south: "South",
  east: "East",
  west: "West",
};

/**
 * The 3D view: a view-mode toolbar and the WebGL canvas. This is the client
 * island that pulls in Three.js — `house-canvas-sections.tsx` loads it with
 * `next/dynamic` so none of it is in the page's main bundle.
 */
export default function HouseViewer({
  model,
  onSelect,
}: {
  model: HouseModel;
  onSelect?: (selection: HouseSelection) => void;
}) {
  const [viewMode, setViewMode] = useState<ViewMode>("3d");
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  function handleExport() {
    const canvas = canvasElRef.current;
    if (!canvas) return;
    downloadDataUrl(canvas.toDataURL("image/png"), `${model.project.name}-${viewMode}.png`);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1">
        {VIEW_MODES.map((mode) => (
          <Button
            key={mode}
            type="button"
            size="sm"
            variant={viewMode === mode ? "default" : "outline"}
            aria-pressed={viewMode === mode}
            onClick={() => setViewMode(mode)}
          >
            {VIEW_MODE_LABELS[mode]}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="ml-auto"
          onClick={handleExport}
        >
          Export PNG
        </Button>
      </div>
      <div className="h-[min(65dvh,30rem)] min-h-72 w-full overflow-hidden rounded-xl ring-1 ring-foreground/10">
        {/* `preserveDrawingBuffer` keeps the last rendered frame in the WebGL
            buffer after paint — without it, `canvas.toDataURL()` in `handleExport`
            can read back a blank/black image since the buffer is cleared post-render. */}
        <Canvas
          shadows
          gl={{ preserveDrawingBuffer: true }}
          onCreated={(state) => (canvasElRef.current = state.gl.domElement)}
        >
          <Scene model={model} viewMode={viewMode} onSelect={onSelect} />
        </Canvas>
      </div>
    </div>
  );
}
