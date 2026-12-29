"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { FamilyOccupantSpec, SeatSlotId } from "@/data/familyOccupants";

export type OccupantDisplayStyle = "realistic" | "silhouette";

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
  displayStyle?: OccupantDisplayStyle;
  /** Seat slot currently occupied by first-person POV camera (hides that person's head to avoid clipping) */
  hiddenHeadSlot?: SeatSlotId | null;
}

const OCCUPANT_GLB_URL = "/models/occupant-seated.glb";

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
 * Sculpted 3D ISOFIX Child Safety Seat for toddler occupant.
 */
function IsofixChildSeat3D() {
  return (
    <group position={[0, 0.015, 0.02]}>
      <mesh position={[0, 0.03, 0]} castShadow>
        <boxGeometry args={[0.36, 0.06, 0.4]} />
        <meshStandardMaterial color="#191C21" roughness={0.62} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.24, 0.13]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[0.34, 0.42, 0.075]} />
        <meshPhysicalMaterial color="#1F2937" roughness={0.72} sheen={0.5} sheenColor="#6B7280" />
      </mesh>
      {[-0.18, 0.18].map((xOff, i) => (
        <mesh key={`wing-${i}`} position={[xOff, 0.28, 0.05]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.05, 0.38, 0.22]} />
          <meshPhysicalMaterial color="#002C5F" roughness={0.65} sheen={0.55} sheenColor="#00AAD2" />
        </mesh>
      ))}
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
 * Renders one Blender-sculpted realistic human occupant (`occupant-seated.glb`)
 * with dynamic outfit/skin materials, SSS dermal sheen, seat-cushion contact shadow,
 * optional architectural silhouette mode, and clean head hiding during first-person POV.
 */
function BlenderOccupantInstance({
  source,
  occupant,
  position,
  isDriver,
  displayStyle,
  hideHead,
  reducedMotion,
}: {
  source: THREE.Group;
  occupant: FamilyOccupantSpec;
  position: [number, number, number];
  isDriver: boolean;
  displayStyle: OccupantDisplayStyle;
  hideHead: boolean;
  reducedMotion: boolean;
}) {
  const animRef = useRef<THREE.Group>(null);
  const phaseOffset = occupant.heightCm * 0.13;

  const { clonedScene, createdMaterials } = useMemo(() => {
    const clone = source.clone(true);
    const mats: THREE.Material[] = [];

    const isSilhouette = displayStyle === "silhouette";

    const skinMat = isSilhouette
      ? new THREE.MeshPhysicalMaterial({
          color: "#00AAD2",
          roughness: 0.25,
          metalness: 0.05,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: occupant.skinHex,
          roughness: 0.5,
          metalness: 0.0,
          sheen: 0.85,
          sheenRoughness: 0.42,
          sheenColor: "#F5A68A",
          clearcoat: 0.08,
        });

    const shirtMat = isSilhouette
      ? new THREE.MeshPhysicalMaterial({
          color: "#002C5F",
          roughness: 0.3,
          transparent: true,
          opacity: 0.44,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: occupant.shirtHex,
          roughness: 0.76,
          sheen: 0.65,
          sheenRoughness: 0.65,
          sheenColor: "#D8D8D8",
        });

    const pantsMat = isSilhouette
      ? new THREE.MeshPhysicalMaterial({
          color: "#002C5F",
          roughness: 0.35,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: occupant.pantsHex,
          roughness: 0.82,
          sheen: 0.5,
          sheenColor: "#7A8290",
        });

    const hairMat = isSilhouette
      ? skinMat
      : new THREE.MeshStandardMaterial({ color: occupant.hairHex, roughness: 0.76 });

    const hijabMat = isSilhouette
      ? shirtMat
      : new THREE.MeshPhysicalMaterial({
          color: occupant.shirtHex,
          roughness: 0.74,
          sheen: 0.82,
          sheenColor: "#FFFFFF",
        });

    const shoesMat = isSilhouette
      ? pantsMat
      : new THREE.MeshStandardMaterial({ color: "#1C1B1B", roughness: 0.58 });

    mats.push(skinMat, shirtMat, pantsMat, hairMat, hijabMat, shoesMat);

    const byName: Record<string, THREE.Material> = {
      skin: skinMat,
      shirt: shirtMat,
      pants: pantsMat,
      hair: hairMat,
      hijab: hijabMat,
      shoes: shoesMat,
    };

    clone.traverse((obj) => {
      if (obj.name === "occ_arms_driver") obj.visible = isDriver;
      if (obj.name === "occ_arms_passenger") obj.visible = !isDriver;
      if (obj.name === "occ_hair") obj.visible = !occupant.hasHijab && !hideHead;
      if (obj.name === "occ_hijab") obj.visible = Boolean(occupant.hasHijab) && !hideHead;
      if (obj.name === "occ_head") obj.visible = !hideHead;

      if (obj instanceof THREE.Mesh) {
        const origMat = obj.material as THREE.Material;
        const nextMat = byName[origMat?.name ?? ""] ?? shirtMat;
        obj.material = nextMat;
        obj.castShadow = !isSilhouette;
        obj.receiveShadow = !isSilhouette;
      }
    });

    return { clonedScene: clone, createdMaterials: mats };
  }, [source, occupant, isDriver, displayStyle, hideHead]);

  useEffect(
    () => () => {
      createdMaterials.forEach((m) => m.dispose());
    },
    [createdMaterials]
  );

  useFrame(({ clock }) => {
    if (reducedMotion || !animRef.current) return;
    const t = clock.getElapsedTime() + phaseOffset;
    animRef.current.position.y = Math.sin(t * 1.55) * 0.003;
  });

  // Scale anatomically relative to the 172 cm Blender base sculpture
  const scale =
    occupant.bodyType === "toddler-isofix"
      ? 0.54
      : occupant.bodyType === "child"
        ? 0.74
        : occupant.bodyType === "adult-female"
          ? 0.92
          : occupant.bodyType === "teen"
            ? 0.94
            : 1.0;

  const isIsofix = Boolean(occupant.hasIsofixSeat);
  const seatLift = isIsofix ? 0.13 : 0;

  return (
    <group position={position}>
      {/* Grounded soft ambient seat-cushion shadow beneath seated person */}
      <mesh position={[0, 0.006, 0.03]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.21 * scale, 20]} />
        <meshBasicMaterial color="#0C0E12" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {isIsofix && <IsofixChildSeat3D />}

      <group ref={animRef} position={[0, seatLift, 0]} scale={[scale, scale, scale]}>
        <primitive object={clonedScene} />
      </group>
    </group>
  );
}

export function FamilyOccupants3D({
  occupants,
  anchors,
  hasRow3,
  reducedMotion,
  displayStyle = "realistic",
  hiddenHeadSlot = null,
}: FamilyOccupants3DProps) {
  // Plain binary Blender GLB (zero Draco/Meshopt, zero CDN)
  const { scene: occupantSource } = useGLTF(OCCUPANT_GLB_URL, false, false);

  return (
    <group>
      {occupants.map((occ) => {
        if (occ.row === 3 && !hasRow3) return null;
        // Completely hide the occupant seated in the active first-person POV seat so no hands/torso block the view!
        if (hiddenHeadSlot === occ.seatSlot) return null;
        const pos = resolveSeatWorldPosition(occ.seatSlot, anchors);
        if (!pos) return null;
        return (
          <BlenderOccupantInstance
            key={`${occ.id}-${displayStyle}`}
            source={occupantSource}
            occupant={occ}
            position={pos}
            isDriver={occ.seatSlot === "row1-driver"}
            displayStyle={displayStyle}
            hideHead={false}
            reducedMotion={reducedMotion}
          />
        );
      })}
    </group>
  );
}
