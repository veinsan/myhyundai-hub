"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { FamilyOccupantSpec, SeatSlotId } from "@/data/familyOccupants";

interface FamilyOccupants3DProps {
  occupants: FamilyOccupantSpec[];
  row1Z: number;
  row2Z: number;
  row3Z: number;
  floorY: number;
  cabinW: number;
  hasRow3: boolean;
  flatFloor: boolean;
  reducedMotion: boolean;
}

/**
 * Computes exact world X/Z seat anchor matching the sculpted 3D seat positions inside HyundaiVehicle3D.
 * Indonesian Right-Hand Drive: +X is right side (driver), -X is left side (front passenger).
 */
function resolveSeatAnchor(
  slot: SeatSlotId,
  row1Z: number,
  row2Z: number,
  row3Z: number,
  cabinW: number
): [number, number] {
  const row1Span = (cabinW - 0.14) * 0.27;
  const row2Span = (cabinW - 0.12) * 0.32;
  const row3Span = (cabinW - 0.22) * 0.26;

  switch (slot) {
    case "row1-driver":
      return [row1Span, row1Z];
    case "row1-front":
      return [-row1Span, row1Z];
    case "row2-left":
      return [-row2Span, row2Z];
    case "row2-center":
      return [0, row2Z];
    case "row2-right":
      return [row2Span, row2Z];
    case "row3-left":
      return [-row3Span, row3Z];
    case "row3-right":
      return [row3Span, row3Z];
  }
}

/**
 * Realistic sculpted 3D ISOFIX Child Car Seat with deep side-impact wings and harness.
 */
function IsofixChildSeat3D() {
  return (
    <group position={[0, 0.04, 0.02]}>
      {/* ISOFIX LATCH lower base */}
      <mesh position={[0, 0.03, 0]} castShadow>
        <boxGeometry args={[0.38, 0.07, 0.42]} />
        <meshStandardMaterial color="#191C21" roughness={0.62} metalness={0.18} />
      </mesh>
      {/* Contoured seat shell */}
      <mesh position={[0, 0.26, 0.14]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[0.36, 0.46, 0.08]} />
        <meshPhysicalMaterial color="#1F2937" roughness={0.72} sheen={0.5} sheenColor="#6B7280" />
      </mesh>
      {/* Side-impact protective wings */}
      {[-0.19, 0.19].map((xOff, i) => (
        <mesh key={`wing-${i}`} position={[xOff, 0.3, 0.06]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.055, 0.42, 0.24]} />
          <meshPhysicalMaterial color="#002C5F" roughness={0.65} sheen={0.55} sheenColor="#00AAD2" />
        </mesh>
      ))}
      {/* Cyan ISOFIX safety indicator accents */}
      {[-0.17, 0.17].map((xOff, i) => (
        <mesh key={`iso-${i}`} position={[xOff, 0.04, -0.19]}>
          <boxGeometry args={[0.04, 0.03, 0.04]} />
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

  // Subtle realistic chest breathing and slight organic head micro-motion
  useFrame(({ clock }) => {
    if (reducedMotion || !chestRef.current) return;
    const t = clock.getElapsedTime() + phaseOffset;
    chestRef.current.position.y = Math.sin(t * 1.65) * 0.004;
    chestRef.current.rotation.x = 0.08 + Math.sin(t * 1.65) * 0.012;
  });

  // Scale body realistically relative to a 170 cm reference adult
  const scale =
    occupant.bodyType === "toddler-isofix"
      ? 0.54
      : occupant.bodyType === "child"
        ? 0.74
        : occupant.bodyType === "adult-female"
          ? 0.93
          : occupant.bodyType === "teen"
            ? 0.95
            : 1.0;

  const isIsofix = Boolean(occupant.hasIsofixSeat);
  const seatLift = isIsofix ? 0.15 : 0;
  const footLift = raisedCenterFloor ? 0.08 : 0;

  return (
    <group position={position}>
      {isIsofix && <IsofixChildSeat3D />}

      <group position={[0, seatLift, 0]} scale={[scale, scale, scale]}>
        {/* Pelvis / Hips seated cleanly on seat cushion */}
        <mesh position={[0, 0.09, 0.04]} castShadow receiveShadow>
          <capsuleGeometry args={[0.115, 0.12, 8, 16]} />
          <meshPhysicalMaterial
            color={occupant.pantsHex}
            roughness={0.82}
            sheen={0.55}
            sheenRoughness={0.75}
            sheenColor="#7A8290"
          />
        </mesh>

        {/* Thighs (extending forward toward -Z) */}
        {[-0.088, 0.088].map((xOff, i) => (
          <group key={`leg-${i}`} position={[xOff, 0.09, -0.02]}>
            {/* Upper thigh */}
            <mesh position={[0, 0.02, -0.17]} rotation={[Math.PI / 2 - (raisedCenterFloor ? 0.18 : 0.04), 0, 0]} castShadow>
              <capsuleGeometry args={[0.064, 0.28, 8, 14]} />
              <meshPhysicalMaterial
                color={occupant.pantsHex}
                roughness={0.82}
                sheen={0.5}
                sheenColor="#6E7684"
              />
            </mesh>
            {/* Lower calf hanging down into footwell */}
            <mesh position={[0, -0.17 + footLift, -0.34]} rotation={[-0.14, 0, 0]} castShadow>
              <capsuleGeometry args={[0.048, 0.28, 8, 14]} />
              <meshPhysicalMaterial
                color={occupant.pantsHex}
                roughness={0.82}
                sheen={0.45}
                sheenColor="#6E7684"
              />
            </mesh>
            {/* Shoe resting on carpet */}
            <mesh position={[0, -0.34 + footLift, -0.4]} castShadow>
              <boxGeometry args={[0.09, 0.06, 0.2]} />
              <meshStandardMaterial color="#1E2127" roughness={0.62} />
            </mesh>
          </group>
        ))}

        {/* Articulated Upper Torso + Arms + Head (subtle breathing pivot) */}
        <group ref={chestRef} position={[0, 0.14, 0.06]} rotation={[0.08, 0, 0]}>
          {/* Sculpted Chest & Shoulders */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.135, 0.26, 10, 18]} />
            <meshPhysicalMaterial
              color={occupant.shirtHex}
              roughness={0.78}
              sheen={0.65}
              sheenRoughness={0.68}
              sheenColor="#D8D8D8"
            />
          </mesh>

          {/* Shoulder cap bar for crisp anatomical silhouette */}
          <mesh position={[0, 0.34, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.068, 0.26, 8, 14]} />
            <meshPhysicalMaterial
              color={occupant.shirtHex}
              roughness={0.78}
              sheen={0.65}
              sheenColor="#D8D8D8"
            />
          </mesh>

          {/* Left & Right Articulated Arms (Driver reaches forward to steering wheel!) */}
          {[-1, 1].map((side) => (
            <group key={`arm-${side}`} position={[side * 0.185, 0.33, 0]}>
              {/* Upper arm */}
              <mesh
                position={[0, -0.12, isDriver ? -0.07 : -0.02]}
                rotation={[isDriver ? 0.58 : 0.18, 0, side * -0.08]}
                castShadow
              >
                <capsuleGeometry args={[0.046, 0.2, 8, 12]} />
                <meshPhysicalMaterial
                  color={occupant.shirtHex}
                  roughness={0.78}
                  sheen={0.6}
                  sheenColor="#D8D8D8"
                />
              </mesh>
              {/* Forearm & Hand with warm dermal Subsurface Scattering (SSS) sheen */}
              <mesh
                position={[
                  side * (isDriver ? -0.03 : -0.02),
                  isDriver ? -0.13 : -0.22,
                  isDriver ? -0.26 : -0.15,
                ]}
                rotation={[isDriver ? Math.PI / 2 - 0.15 : Math.PI / 2 + 0.1, 0, side * 0.22]}
                castShadow
              >
                <capsuleGeometry args={[0.036, 0.2, 8, 12]} />
                <meshPhysicalMaterial
                  color={occupant.skinHex}
                  roughness={0.56}
                  sheen={0.7}
                  sheenRoughness={0.45}
                  sheenColor="#F2A488"
                  clearcoat={0.08}
                />
              </mesh>
              {/* Hand sphere */}
              <mesh
                position={[
                  side * (isDriver ? -0.07 : -0.06),
                  isDriver ? -0.11 : -0.24,
                  isDriver ? -0.37 : -0.25,
                ]}
              >
                <sphereGeometry args={[0.038, 12, 12]} />
                <meshPhysicalMaterial
                  color={occupant.skinHex}
                  roughness={0.52}
                  sheen={0.75}
                  sheenColor="#F2A488"
                />
              </mesh>
            </group>
          ))}

          {/* Neck (Subsurface Scattering dermal warmth) */}
          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.055, 0.09, 14]} />
            <meshPhysicalMaterial
              color={occupant.skinHex}
              roughness={0.54}
              sheen={0.75}
              sheenRoughness={0.45}
              sheenColor="#F2A488"
            />
          </mesh>

          {/* Sculpted Head (warm SSS skin material!) */}
          <group position={[0, 0.54, -0.01]}>
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[0.105, 22, 22]} />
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

            {/* Hair or Modern Indonesian Hijab wrap */}
            {occupant.hasHijab ? (
              <group>
                {/* Hijab crown wrap */}
                <mesh position={[0, 0.012, 0.018]} castShadow>
                  <sphereGeometry args={[0.114, 20, 20]} />
                  <meshPhysicalMaterial
                    color={occupant.shirtHex}
                    roughness={0.75}
                    sheen={0.85}
                    sheenRoughness={0.55}
                    sheenColor="#FFFFFF"
                  />
                </mesh>
                {/* Hijab neck drape */}
                <mesh position={[0, -0.11, 0.01]} castShadow>
                  <cylinderGeometry args={[0.095, 0.145, 0.13, 18]} />
                  <meshPhysicalMaterial
                    color={occupant.shirtHex}
                    roughness={0.75}
                    sheen={0.8}
                    sheenColor="#FFFFFF"
                  />
                </mesh>
              </group>
            ) : (
              /* Sculpted Hair Cap */
              <mesh position={[0, 0.026, 0.022]} castShadow>
                <sphereGeometry args={[0.109, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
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
  row1Z,
  row2Z,
  row3Z,
  floorY,
  cabinW,
  hasRow3,
  flatFloor,
  reducedMotion,
}: FamilyOccupants3DProps) {
  return (
    <group>
      {occupants.map((occ) => {
        if (occ.row === 3 && !hasRow3) return null;
        const [x, z] = resolveSeatAnchor(occ.seatSlot, row1Z, row2Z, row3Z, cabinW);
        // Seat cushion surface sits ~0.21 m above cabin floor
        const seatTopY = floorY + 0.21;
        return (
          <ArticulatedPerson3D
            key={occ.id}
            occupant={occ}
            position={[x, seatTopY, z]}
            isDriver={occ.seatSlot === "row1-driver"}
            raisedCenterFloor={!flatFloor && occ.seatSlot === "row2-center"}
            reducedMotion={reducedMotion}
          />
        );
      })}
    </group>
  );
}
