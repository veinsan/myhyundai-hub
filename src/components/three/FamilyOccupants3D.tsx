"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { FamilyOccupantSpec, SeatSlotId } from "@/data/familyOccupants";

export interface SeatRowAnchor {
  /** World-space Z center of the seat cushion (meters, -Z is front) */
  z: number;
  /** World-space Y height of the top of the seat cushion (meters, +Y is up) */
  seatTopY: number;
  /** Lateral X offset for left/right seats (meters, +X is right side / RHD driver) */
  outerX: number;
}

export interface VehicleSeatAnchors {
  row1: SeatRowAnchor;
  row2: SeatRowAnchor;
  row3?: SeatRowAnchor;
}

interface FamilyOccupants3DProps {
  occupants: FamilyOccupantSpec[];
  anchors: VehicleSeatAnchors;
  hasRow3: boolean;
  flatFloor: boolean;
  reducedMotion: boolean;
}

/**
 * Resolves exact world [x, y, z] seat position from the real Blender GLB seat anchors.
 * Coordinate contract: +X right side (Indonesian RHD driver), +Y up, -Z front, meters.
 */
function resolveSeatWorldPosition(
  slot: SeatSlotId,
  anchors: VehicleSeatAnchors
): [number, number, number] | null {
  switch (slot) {
    case "row1-driver":
      return [anchors.row1.outerX, anchors.row1.seatTopY, anchors.row1.z];
    case "row1-front":
      return [-anchors.row1.outerX, anchors.row1.seatTopY, anchors.row1.z];
    case "row2-left":
      return [-anchors.row2.outerX, anchors.row2.seatTopY, anchors.row2.z];
    case "row2-center":
      return [0, anchors.row2.seatTopY, anchors.row2.z];
    case "row2-right":
      return [anchors.row2.outerX, anchors.row2.seatTopY, anchors.row2.z];
    case "row3-left":
      return anchors.row3
        ? [-anchors.row3.outerX, anchors.row3.seatTopY, anchors.row3.z]
        : null;
    case "row3-right":
      return anchors.row3
        ? [anchors.row3.outerX, anchors.row3.seatTopY, anchors.row3.z]
        : null;
  }
}

/**
 * Realistic sculpted 3D ISOFIX Child Car Seat with deep side-impact wings and harness.
 */
function IsofixChildSeat3D() {
  return (
    <group position={[0, 0.02, 0.02]}>
      {/* ISOFIX LATCH lower base */}
      <mesh position={[0, 0.03, 0]} castShadow>
        <boxGeometry args={[0.36, 0.06, 0.4]} />
        <meshStandardMaterial color="#191C21" roughness={0.62} metalness={0.18} />
      </mesh>
      {/* Contoured seat shell */}
      <mesh position={[0, 0.25, 0.13]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[0.34, 0.44, 0.075]} />
        <meshPhysicalMaterial color="#1F2937" roughness={0.72} sheen={0.5} sheenColor="#6B7280" />
      </mesh>
      {/* Side-impact protective wings */}
      {[-0.18, 0.18].map((xOff, i) => (
        <mesh key={`wing-${i}`} position={[xOff, 0.29, 0.05]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.05, 0.4, 0.22]} />
          <meshPhysicalMaterial color="#002C5F" roughness={0.65} sheen={0.55} sheenColor="#00AAD2" />
        </mesh>
      ))}
      {/* Cyan ISOFIX safety indicator accents */}
      {[-0.16, 0.16].map((xOff, i) => (
        <mesh key={`iso-${i}`} position={[xOff, 0.04, -0.18]}>
          <boxGeometry args={[0.04, 0.028, 0.04]} />
          <meshStandardMaterial color="#00AAD2" roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Articulated multi-part 3D human figure with subsurface-scattered warm skin shading,
 * realistic fabric sheen clothing, natural seated limb angles, and subtle breathing motion.
 */
function ArticulatedPerson3D({
  occupant,
  position,
  isDriver,
  raisedCenterFloor,
  reducedMotion,
}: {
  occupant: FamilyOccupantSpec;
  position: [number, number, number];
  isDriver: boolean;
  raisedCenterFloor: boolean;
  reducedMotion: boolean;
}) {
  const chestRef = useRef<THREE.Group>(null);
  const phaseOffset = occupant.heightCm * 0.13;

  useFrame(({ clock }) => {
    if (reducedMotion || !chestRef.current) return;
    const t = clock.getElapsedTime() + phaseOffset;
    chestRef.current.position.y = Math.sin(t * 1.65) * 0.004;
    chestRef.current.rotation.x = 0.08 + Math.sin(t * 1.65) * 0.012;
  });

  const scale =
    occupant.bodyType === "toddler-isofix"
      ? 0.52
      : occupant.bodyType === "child"
        ? 0.72
        : occupant.bodyType === "adult-female"
          ? 0.91
          : occupant.bodyType === "teen"
            ? 0.93
            : 0.97;

  const isIsofix = Boolean(occupant.hasIsofixSeat);
  const seatLift = isIsofix ? 0.13 : 0;
  const footLift = raisedCenterFloor ? 0.075 : 0;

  return (
    <group position={position}>
      {isIsofix && <IsofixChildSeat3D />}

      <group position={[0, seatLift, 0]} scale={[scale, scale, scale]}>
        {/* Pelvis / Hips seated cleanly on seat cushion */}
        <mesh position={[0, 0.085, 0.04]} castShadow receiveShadow>
          <capsuleGeometry args={[0.11, 0.115, 8, 16]} />
          <meshPhysicalMaterial
            color={occupant.pantsHex}
            roughness={0.82}
            sheen={0.55}
            sheenRoughness={0.75}
            sheenColor="#7A8290"
          />
        </mesh>

        {/* Thighs (extending forward toward -Z) */}
        {[-0.084, 0.084].map((xOff, i) => (
          <group key={`leg-${i}`} position={[xOff, 0.085, -0.02]}>
            <mesh
              position={[0, 0.02, -0.16]}
              rotation={[Math.PI / 2 - (raisedCenterFloor ? 0.18 : 0.04), 0, 0]}
              castShadow
            >
              <capsuleGeometry args={[0.06, 0.26, 8, 14]} />
              <meshPhysicalMaterial
                color={occupant.pantsHex}
                roughness={0.82}
                sheen={0.5}
                sheenColor="#6E7684"
              />
            </mesh>
            <mesh position={[0, -0.16 + footLift, -0.32]} rotation={[-0.14, 0, 0]} castShadow>
              <capsuleGeometry args={[0.046, 0.26, 8, 14]} />
              <meshPhysicalMaterial
                color={occupant.pantsHex}
                roughness={0.82}
                sheen={0.45}
                sheenColor="#6E7684"
              />
            </mesh>
            <mesh position={[0, -0.32 + footLift, -0.38]} castShadow>
              <boxGeometry args={[0.085, 0.055, 0.19]} />
              <meshStandardMaterial color="#1E2127" roughness={0.62} />
            </mesh>
          </group>
        ))}

        {/* Articulated Upper Torso + Arms + Head */}
        <group ref={chestRef} position={[0, 0.13, 0.055]} rotation={[0.08, 0, 0]}>
          <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.13, 0.24, 10, 18]} />
            <meshPhysicalMaterial
              color={occupant.shirtHex}
              roughness={0.78}
              sheen={0.65}
              sheenRoughness={0.68}
              sheenColor="#D8D8D8"
            />
          </mesh>

          <mesh position={[0, 0.325, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.064, 0.25, 8, 14]} />
            <meshPhysicalMaterial
              color={occupant.shirtHex}
              roughness={0.78}
              sheen={0.65}
              sheenColor="#D8D8D8"
            />
          </mesh>

          {/* Arms (Driver reaches forward toward steering wheel) */}
          {[-1, 1].map((side) => (
            <group key={`arm-${side}`} position={[side * 0.175, 0.315, 0]}>
              <mesh
                position={[0, -0.115, isDriver ? -0.065 : -0.02]}
                rotation={[isDriver ? 0.56 : 0.18, 0, side * -0.08]}
                castShadow
              >
                <capsuleGeometry args={[0.044, 0.19, 8, 12]} />
                <meshPhysicalMaterial
                  color={occupant.shirtHex}
                  roughness={0.78}
                  sheen={0.6}
                  sheenColor="#D8D8D8"
                />
              </mesh>
              <mesh
                position={[
                  side * (isDriver ? -0.03 : -0.02),
                  isDriver ? -0.125 : -0.21,
                  isDriver ? -0.25 : -0.145,
                ]}
                rotation={[isDriver ? Math.PI / 2 - 0.15 : Math.PI / 2 + 0.1, 0, side * 0.22]}
                castShadow
              >
                <capsuleGeometry args={[0.035, 0.19, 8, 12]} />
                <meshPhysicalMaterial
                  color={occupant.skinHex}
                  roughness={0.54}
                  sheen={0.75}
                  sheenRoughness={0.45}
                  sheenColor="#F2A488"
                  clearcoat={0.08}
                />
              </mesh>
              <mesh
                position={[
                  side * (isDriver ? -0.065 : -0.055),
                  isDriver ? -0.105 : -0.23,
                  isDriver ? -0.35 : -0.24,
                ]}
              >
                <sphereGeometry args={[0.036, 12, 12]} />
                <meshPhysicalMaterial
                  color={occupant.skinHex}
                  roughness={0.52}
                  sheen={0.75}
                  sheenColor="#F2A488"
                />
              </mesh>
            </group>
          ))}

          {/* Neck & Head with warm dermal SSS sheen */}
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.046, 0.052, 0.085, 14]} />
            <meshPhysicalMaterial
              color={occupant.skinHex}
              roughness={0.54}
              sheen={0.75}
              sheenRoughness={0.45}
              sheenColor="#F2A488"
            />
          </mesh>

          <group position={[0, 0.515, -0.01]}>
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[0.102, 22, 22]} />
              <meshPhysicalMaterial
                color={occupant.skinHex}
                roughness={0.52}
                metalness={0.0}
                sheen={0.85}
                sheenRoughness={0.42}
                sheenColor="#F5A68A"
                clearcoat={0.08}
                clearcoatRoughness={0.6}
              />
            </mesh>

            {occupant.hasHijab ? (
              <group>
                <mesh position={[0, 0.012, 0.018]} castShadow>
                  <sphereGeometry args={[0.11, 20, 20]} />
                  <meshPhysicalMaterial
                    color={occupant.shirtHex}
                    roughness={0.75}
                    sheen={0.85}
                    sheenRoughness={0.55}
                    sheenColor="#FFFFFF"
                  />
                </mesh>
                <mesh position={[0, -0.105, 0.01]} castShadow>
                  <cylinderGeometry args={[0.092, 0.14, 0.125, 18]} />
                  <meshPhysicalMaterial
                    color={occupant.shirtHex}
                    roughness={0.75}
                    sheen={0.8}
                    sheenColor="#FFFFFF"
                  />
                </mesh>
              </group>
            ) : (
              <mesh position={[0, 0.025, 0.02]} castShadow>
                <sphereGeometry args={[0.106, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                <meshStandardMaterial color={occupant.hairHex} roughness={0.78} />
              </mesh>
            )}
          </group>
        </group>
      </group>
    </group>
  );
}

export function FamilyOccupants3D({
  occupants,
  anchors,
  hasRow3,
  flatFloor,
  reducedMotion,
}: FamilyOccupants3DProps) {
  return (
    <group>
      {occupants.map((occ) => {
        if (occ.row === 3 && !hasRow3) return null;
        const pos = resolveSeatWorldPosition(occ.seatSlot, anchors);
        if (!pos) return null;
        return (
          <ArticulatedPerson3D
            key={occ.id}
            occupant={occ}
            position={pos}
            isDriver={occ.seatSlot === "row1-driver"}
            raisedCenterFloor={!flatFloor && occ.seatSlot === "row2-center"}
            reducedMotion={reducedMotion}
          />
        );
      })}
    </group>
  );
}
