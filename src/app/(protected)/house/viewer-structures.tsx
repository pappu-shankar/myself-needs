"use client";

import type { HouseModel, StairModel, FixtureModel } from "@/modules/house";
import {
  FIXTURE_CATEGORY_COLORS,
  FIXTURE_MATERIAL_PROPS,
  DEFAULT_STAIR_RAILING_HEIGHT,
  RAILING_COLOR,
  RAILING_MATERIAL_PROPS,
  RAIL_BAR_THICKNESS,
  ROOF_COLOR,
  ROOF_MATERIAL_PROPS,
  STAIR_MATERIAL_PROPS,
} from "./viewer-constants";
import {
  pitchedRoofGeometry,
  roofExtent,
  stairFlightGeometry,
  stairRailSides,
} from "./viewer-geometry";

/**
 * A rail alongside a stair flight, in the flight's own tilted local frame
 * (see `StairFlight`) so it follows the slope automatically. `side` is ±1 —
 * which of the flight's two lengthwise edges (as seen facing up the stair).
 */
function StairRail({
  slantLength,
  width,
  thickness,
  side,
  railingHeight,
}: {
  slantLength: number;
  width: number;
  thickness: number;
  side: number;
  railingHeight: number;
}) {
  const z = side * (width / 2 - RAIL_BAR_THICKNESS / 2);
  const barY = thickness / 2 + railingHeight;

  return (
    <group>
      <mesh castShadow position={[slantLength / 2, barY, z]}>
        <boxGeometry args={[slantLength, RAIL_BAR_THICKNESS, RAIL_BAR_THICKNESS]} />
        <meshStandardMaterial color={RAILING_COLOR} {...RAILING_MATERIAL_PROPS} />
      </mesh>
      {[0, slantLength].map((x) => (
        <mesh key={x} castShadow position={[x, thickness / 2 + railingHeight / 2, z]}>
          <boxGeometry args={[RAIL_BAR_THICKNESS, railingHeight, RAIL_BAR_THICKNESS]} />
          <meshStandardMaterial color={RAILING_COLOR} {...RAILING_MATERIAL_PROPS} />
        </mesh>
      ))}
    </group>
  );
}

/** One straight flight, drawn as a single sloped box from its `fromFloor` to its `toFloor`, with an optional rail on one/both/neither side. See docs/prd/house.md. */
export function StairFlight({ stair }: { stair: StairModel }) {
  const { slantLength, tiltAngle, rotY } = stairFlightGeometry(stair);
  const thickness = 0.15;
  const railingHeight = stair.railingHeight ?? DEFAULT_STAIR_RAILING_HEIGHT;
  const railSides = stairRailSides(stair.railingSide);

  return (
    <group position={[stair.x, stair.fromY, stair.z]} rotation={[0, rotY, 0]}>
      <group rotation={[0, 0, tiltAngle]}>
        <mesh castShadow receiveShadow position={[slantLength / 2, 0, 0]}>
          <boxGeometry args={[slantLength, thickness, stair.width]} />
          <meshStandardMaterial color="#9a9a9a" {...STAIR_MATERIAL_PROPS} />
        </mesh>
        {railSides.map((side) => (
          <StairRail
            key={side}
            slantLength={slantLength}
            width={stair.width}
            thickness={thickness}
            side={side}
            railingHeight={railingHeight}
          />
        ))}
      </group>
    </group>
  );
}

export function FixtureMarker({ fixture, yOffset }: { fixture: FixtureModel; yOffset: number }) {
  return (
    <mesh castShadow receiveShadow position={[fixture.x, yOffset + 0.15, fixture.z]}>
      <cylinderGeometry args={[0.2, 0.2, 0.3, 12]} />
      <meshStandardMaterial
        color={FIXTURE_CATEGORY_COLORS[fixture.category]}
        {...FIXTURE_MATERIAL_PROPS}
      />
    </mesh>
  );
}

/** A gabled roof: two panels hinged at the eaves, tilting up to meet at a ridge running along the footprint's longer axis. `hip` uses this same shape for v1 — an approximation, not true hip geometry. */
export function PitchedRoof({ model }: { model: HouseModel }) {
  const { footprint, roofBaseY, project } = model;
  if (!footprint) return null;

  const { centerX, centerZ, ridgeAlongX, ridgeLength, slantLength, tiltAngle } =
    pitchedRoofGeometry(footprint, project.roofPitchDegrees);

  return (
    <group position={[centerX, roofBaseY, centerZ]}>
      {[-1, 1].map((side) => (
        <group
          key={side}
          rotation={ridgeAlongX ? [side * tiltAngle, 0, 0] : [0, 0, -side * tiltAngle]}
        >
          <mesh
            castShadow
            receiveShadow
            position={
              ridgeAlongX ? [0, 0, side * slantLength * 0.5] : [side * slantLength * 0.5, 0, 0]
            }
          >
            <boxGeometry
              args={
                ridgeAlongX ? [ridgeLength, 0.15, slantLength] : [slantLength, 0.15, ridgeLength]
              }
            />
            <meshStandardMaterial color={ROOF_COLOR} {...ROOF_MATERIAL_PROPS} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function FlatRoof({ model }: { model: HouseModel }) {
  const { footprint, roofBaseY } = model;
  if (!footprint) return null;

  const { width, depth, centerX, centerZ } = roofExtent(footprint);

  return (
    <mesh castShadow receiveShadow position={[centerX, roofBaseY + 0.1, centerZ]}>
      <boxGeometry args={[width, 0.2, depth]} />
      <meshStandardMaterial color={ROOF_COLOR} {...ROOF_MATERIAL_PROPS} />
    </mesh>
  );
}
