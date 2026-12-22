"use client";

import { useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Grid,
  PerspectiveCamera,
  OrthographicCamera,
  ContactShadows,
} from "@react-three/drei";
import type { HouseModel } from "@/modules/house";
import type { HouseSelection } from "./selection";
import { RoomWalls } from "./viewer-room";
import { FixtureMarker, FlatRoof, PitchedRoof, StairFlight } from "./viewer-structures";
import { elevationCameraConfig, sceneBounds, type ElevationDirection } from "./viewer-geometry";

export const VIEW_MODES = ["3d", "north", "south", "east", "west"] as const;
export type ViewMode = (typeof VIEW_MODES)[number];

/**
 * Fixed North/South/East/West orthographic views — an elevation look at one
 * exterior face, not a full 2D CAD elevation drawing (no dimension lines).
 * Frustum half-extents come from the model's footprint size, widened by the
 * canvas's own aspect ratio so the model isn't cropped in a wide container.
 */
function ElevationCamera({
  direction,
  center,
  worldSize,
}: {
  direction: ElevationDirection;
  center: [number, number, number];
  worldSize: number;
}) {
  const { size } = useThree();
  const aspect = size.width / size.height || 1;
  const halfHeight = worldSize * 0.75;
  const halfWidth = halfHeight * aspect;
  const dist = worldSize * 3;

  const { position, rotation } = elevationCameraConfig(direction, center, dist);

  return (
    <OrthographicCamera
      makeDefault
      position={position}
      rotation={rotation}
      left={-halfWidth}
      right={halfWidth}
      top={halfHeight}
      bottom={-halfHeight}
      near={0.1}
      far={dist * 2}
    />
  );
}

export function Scene({
  model,
  viewMode,
  onSelect,
}: {
  model: HouseModel;
  viewMode: ViewMode;
  onSelect?: (selection: HouseSelection) => void;
}) {
  const footprint = model.footprint;
  const {
    size,
    center: [centerX, centerY, centerZ],
  } = sceneBounds(footprint, model.roofBaseY);

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight
        castShadow
        position={[centerX + size, size * 1.8, centerZ + size]}
        target-position={[centerX, 0, centerZ]}
        intensity={1.3}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-size * 1.5}
        shadow-camera-right={size * 1.5}
        shadow-camera-top={size * 1.5}
        shadow-camera-bottom={-size * 1.5}
        shadow-camera-near={0.5}
        shadow-camera-far={size * 6}
        shadow-bias={-0.0005}
      />
      <Grid
        args={[size * 3, size * 3]}
        position={[0, -0.01, 0]}
        cellColor="#d4d4d8"
        sectionColor="#a1a1aa"
      />
      <ContactShadows
        position={[centerX, 0, centerZ]}
        opacity={0.45}
        scale={size * 4}
        blur={2.2}
        far={size * 1.5}
        resolution={512}
        color="#1a1a1a"
      />
      {model.floors.map((floor) => (
        <group key={floor.id}>
          {floor.rooms.map((room) => (
            <RoomWalls key={room.id} room={room} yOffset={floor.yOffset} onSelect={onSelect} />
          ))}
          {floor.fixtures.map((fixture) => (
            <FixtureMarker key={fixture.id} fixture={fixture} yOffset={floor.yOffset} />
          ))}
        </group>
      ))}
      {model.stairs.map((stair) => (
        <StairFlight key={stair.id} stair={stair} />
      ))}
      {model.project.roofType === "flat" ? (
        <FlatRoof model={model} />
      ) : (
        <PitchedRoof model={model} />
      )}
      {viewMode === "3d" ? (
        // Keyed on the rounded footprint size: drei's helper camera components
        // apply their props every render, but re-keying forces a fresh mount
        // (and thus a fresh initial position) only when the model's size
        // actually changes, rather than fighting the user's manual orbit on
        // every unrelated re-render.
        <PerspectiveCamera
          key={Math.round(size)}
          makeDefault
          position={[size * 1.4, size * 1.2, size * 1.4]}
          fov={50}
        />
      ) : (
        <ElevationCamera
          key={viewMode}
          direction={viewMode}
          center={[centerX, centerY, centerZ]}
          worldSize={size}
        />
      )}
      <OrbitControls
        makeDefault
        enableRotate={viewMode === "3d"}
        target={[centerX, centerY, centerZ]}
      />
    </>
  );
}
