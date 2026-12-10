"use client";

import dynamic from "next/dynamic";
import type { HouseModel } from "@/modules/house";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { NoRecords } from "@/components/patterns/list-empty";
import { FloorPlan2D } from "./floor-plan-2d";
import { FurnitureCatalog } from "./furniture-catalog";
import { SectionTitle } from "./record-section";
import type { HouseSelection } from "./selection";
import type { RoomFormValues } from "./room-form";
import type { OpeningFormValues } from "./opening-form";
import type { FurnitureFormValues } from "./furniture-form";

// Three.js, react-three-fiber and the CSG library are only fetched when a
// project with rooms is on screen, and never rendered on the server.
const HouseViewer = dynamic(() => import("./house-viewer"), {
  ssr: false,
  loading: () => <Skeleton className="h-[min(65dvh,30rem)] min-h-72 w-full rounded-xl" />,
});

export function PlanSection({
  floorId,
  floorName,
  rooms,
  openingsByRoom,
  furnitureByRoom,
  onSelect,
}: {
  floorId: number;
  floorName: string;
  rooms: RoomFormValues[];
  openingsByRoom: Record<number, OpeningFormValues[]>;
  furnitureByRoom: Record<number, FurnitureFormValues[]>;
  onSelect: (selection: HouseSelection) => void;
}) {
  return (
    <section>
      <div className="mb-3">
        <SectionTitle>Floor plan</SectionTitle>
        <p className="text-sm text-muted-foreground">
          Drag an empty area to draw a new room. Drag a room to move it, or its corner handle to
          resize it. Click a room or furniture item to edit it. Drag a category below onto a room to
          place it there (on a touch screen, add furniture from the room&apos;s table instead).
        </p>
      </div>
      <div className="mb-3">
        <FurnitureCatalog />
      </div>
      <FloorPlan2D
        floorId={floorId}
        floorName={floorName}
        rooms={rooms}
        openingsByRoom={openingsByRoom}
        furnitureByRoom={furnitureByRoom}
        onSelect={onSelect}
      />
    </section>
  );
}

export function ViewerSection({
  model,
  onSelect,
}: {
  model: HouseModel | null | undefined;
  onSelect: (selection: HouseSelection) => void;
}) {
  return (
    <section>
      <div className="mb-3">
        <SectionTitle>3D view</SectionTitle>
        <p className="text-sm text-muted-foreground">
          Click a wall, door, window, furniture item, or light fixture to edit it directly.
        </p>
      </div>
      {model && model.floors.some((f) => f.rooms.length > 0) ? (
        <HouseViewer model={model} onSelect={onSelect} />
      ) : (
        <Card>
          <CardContent>
            <NoRecords
              title="Nothing to render yet"
              description="Add at least one room to see the 3D model."
            />
          </CardContent>
        </Card>
      )}
    </section>
  );
}
