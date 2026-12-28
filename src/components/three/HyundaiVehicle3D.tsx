"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { FamilyOccupantSpec } from "@/data/familyOccupants";
import type { CargoItemSpec, SeatConfiguration, VehicleSpec } from "@/data/vehicles";
import { FamilyOccupants3D } from "./FamilyOccupants3D";

export interface PlacedCargoItem {
  item: CargoItemSpec;
  instanceIndex: number;
  position: [number, number, number];
  overflows: boolean;
}

interface HyundaiVehicle3DProps {
  vehicle: VehicleSpec;
  seatConfig: SeatConfiguration;
  selectedCargoIds: string[];
  cargoCatalog: CargoItemSpec[];
  occupants?: FamilyOccupantSpec[];
  viewMode: "cutaway" | "exterior";
  paintHex: string;
  tailgateOpen: boolean;
  reducedMotion: boolean;
  turntable?: boolean;
}

/**
 * Deterministic 3D shelf-packing algorithm placing millimeter-scaled cargo items
 * inside the active cargo bay behind the furthest upright seat row.
 */
export function computeCargoPlacement(
  vehicle: VehicleSpec,
  seatConfig: SeatConfiguration,
  selectedCargoIds: string[],
  cargoCatalog: CargoItemSpec[]
): { placed: PlacedCargoItem[]; usedLiters: number; capacityLiters: number; hasOverflow: boolean } {
  const profile = vehicle.cabin3D;
  const capacityLiters =
    seatConfig === "all-up"
      ? vehicle.cargoLiters.allUp
      : seatConfig === "row3-folded"
        ? vehicle.cargoLiters.row3Folded
        : vehicle.cargoLiters.row23Folded;

  if (!profile) {
    return { placed: [], usedLiters: 0, capacityLiters, hasOverflow: false };
  }

  const [bayWmm, , bayDmm] = profile.bayMmByConfig[seatConfig];
  const bayW = bayWmm / 1000;
  const bayD = bayDmm / 1000;
  const halfLen = vehicle.dimensionsMm.length / 2000;
  const rearEdgeZ = halfLen - 0.28;
  const frontEdgeZ = rearEdgeZ - bayD;
  const floorY = vehicle.dimensionsMm.groundClearance / 1000 + 0.17;

  const items: CargoItemSpec[] = [];
  for (const id of selectedCargoIds) {
    const found = cargoCatalog.find((c) => c.id === id);
    if (found) items.push(found);
  }

  let cursorX = -bayW / 2 + 0.04;
  let cursorZ = rearEdgeZ - 0.04;
  let currentRowDepth = 0;
  let usedLiters = 0;
  let hasOverflow = false;

  const placed: PlacedCargoItem[] = items.map((item, idx) => {
    const w = item.dimensionsMm.width / 1000;
    const h = item.dimensionsMm.height / 1000;
    const d = item.dimensionsMm.depth / 1000;

    if (cursorX + w > bayW / 2 - 0.02) {
      cursorX = -bayW / 2 + 0.04;
      cursorZ -= currentRowDepth + 0.05;
      currentRowDepth = 0;
    }

    const posX = cursorX + w / 2;
    const posZ = cursorZ - d / 2;
    const posY = floorY + h / 2;

    cursorX += w + 0.05;
    currentRowDepth = Math.max(currentRowDepth, d);
    usedLiters += item.volumeLiters;

    const exceedsDepth = posZ - d / 2 < frontEdgeZ - 0.04;
    const exceedsVolume = usedLiters > capacityLiters;
    const overflows = exceedsDepth || exceedsVolume;
    if (overflows) hasOverflow = true;

    return {
      item,
      instanceIndex: idx,
      position: [posX, posY, posZ],
      overflows,
    };
  });

  return { placed, usedLiters, capacityLiters, hasOverflow };
}

/**
 * Generates an extruded side-profile geometry centered along X-axis.
 * Shape coords: X = longitudinal Z (+Z is rear, -Z is front), Y = vertical height.
 * Rotated -PI/2 around Y so shape +X maps to world +Z and extrude depth spans world X!
 */
function buildCenteredSideExtrusion(
  shape: THREE.Shape,
  width: number,
  bevelThickness: number,
  bevelSize: number
): THREE.ExtrudeGeometry {
  const depth = Math.max(0.05, width - bevelThickness * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 5,
    curveSegments: 32,
  });
  // Center along Z (extrude axis), then rotate so extrude axis becomes world X
  geom.translate(0, 0, -depth / 2);
  geom.rotateY(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds realistic lower-body side silhouette WITH semi-circular wheel-arch cutouts
 * tuned specifically to Hyundai NEIRA (SUV), IONIQ 5 (fastback), or STARGAZER Cartenz (one-curve MPV).
 */
function createLowerBodyShape(
  style: "suv-3row" | "crossover-2row" | "mpv-3row",
  L: number,
  H: number,
  WB: number,
  GC: number,
  wheelR: number
): THREE.Shape {
  const halfL = L / 2;
  const frontZ = -halfL;
  const rearZ = halfL;
  const fAxle = -WB / 2;
  const rAxle = WB / 2;
  const archR = wheelR + 0.055;
  const archCenterY = wheelR + 0.015;
  const sillY = GC + 0.02;

  const beltFrontY =
    style === "crossover-2row"
      ? GC + (H - GC) * 0.54
      : style === "mpv-3row"
        ? GC + (H - GC) * 0.49
        : GC + (H - GC) * 0.54;
  const beltRearY =
    style === "crossover-2row"
      ? beltFrontY + 0.08
      : style === "mpv-3row"
        ? beltFrontY + 0.14
        : beltFrontY + 0.05;
  const noseY =
    style === "crossover-2row"
      ? GC + 0.48
      : style === "mpv-3row"
        ? GC + 0.46
        : GC + 0.56;
  const hoodEndZ =
    style === "mpv-3row"
      ? frontZ + L * 0.21
      : style === "crossover-2row"
        ? frontZ + L * 0.26
        : frontZ + L * 0.25;

  const s = new THREE.Shape();
  // Start just behind front bumper lower lip
  s.moveTo(frontZ + 0.14, sillY + 0.03);
  // Under front overhang to front wheel arch start
  s.lineTo(fAxle - archR, sillY);
  // Front wheel arch cutout (clockwise arc over top of wheel)
  s.absarc(fAxle, archCenterY, archR, Math.PI, 0, true);
  // Rocker sill between axles
  s.lineTo(rAxle - archR, sillY);
  // Rear wheel arch cutout
  s.absarc(rAxle, archCenterY, archR, Math.PI, 0, true);
  // Rear overhang lower diffuser sweep
  s.lineTo(rearZ - 0.14, sillY + 0.06);
  s.quadraticCurveTo(rearZ + 0.02, sillY + 0.18, rearZ, sillY + 0.42);
  // Rear bumper up to rear beltline
  s.bezierCurveTo(
    rearZ + 0.01,
    beltRearY - 0.22,
    rearZ - 0.02,
    beltRearY - 0.06,
    rearZ - 0.08,
    beltRearY
  );
  // Sweeping side beltline from rear to base of A-pillar
  s.bezierCurveTo(
    rearZ * 0.4,
    beltRearY - 0.02,
    hoodEndZ + 0.35,
    beltFrontY + 0.01,
    hoodEndZ,
    beltFrontY
  );
  // Sculpted hood curve down to front nose
  s.bezierCurveTo(
    hoodEndZ - 0.36,
    beltFrontY - 0.03,
    frontZ + 0.28,
    noseY + 0.14,
    frontZ + 0.04,
    noseY + 0.04
  );
  // Front fascia curve down to front bumper lip
  s.bezierCurveTo(
    frontZ - 0.03,
    noseY - 0.14,
    frontZ - 0.02,
    sillY + 0.16,
    frontZ + 0.14,
    sillY + 0.03
  );

  return s;
}

/**
 * Builds sculpted tapered upper greenhouse / cabin canopy silhouette (windshield -> curved roof -> rear glass).
 */
function createGreenhouseShape(
  style: "suv-3row" | "crossover-2row" | "mpv-3row",
  L: number,
  H: number,
  GC: number
): THREE.Shape {
  const halfL = L / 2;
  const frontZ = -halfL;
  const rearZ = halfL;

  const baseFrontY =
    style === "crossover-2row"
      ? GC + (H - GC) * 0.51
      : style === "mpv-3row"
        ? GC + (H - GC) * 0.47
        : GC + (H - GC) * 0.51;
  const baseRearY =
    style === "crossover-2row"
      ? baseFrontY + 0.09
      : style === "mpv-3row"
        ? baseFrontY + 0.14
        : baseFrontY + 0.05;
  const roofY = H - 0.03;

  const aPillarBaseZ =
    style === "mpv-3row"
      ? frontZ + L * 0.21
      : style === "crossover-2row"
        ? frontZ + L * 0.26
        : frontZ + L * 0.25;
  const aPillarTopZ =
    style === "mpv-3row"
      ? frontZ + L * 0.44
      : style === "crossover-2row"
        ? frontZ + L * 0.44
        : frontZ + L * 0.41;
  const roofEndZ =
    style === "crossover-2row"
      ? rearZ - L * 0.21
      : style === "mpv-3row"
        ? rearZ - L * 0.11
        : rearZ - L * 0.10;
  const rearBaseZ =
    style === "crossover-2row"
      ? rearZ - 0.11
      : rearZ - 0.09;

  const s = new THREE.Shape();
  s.moveTo(aPillarBaseZ, baseFrontY);
  // Raked windshield curve (continuous one-curve on Stargazer, sleek SUV rake on Neira, sporty rake on Ioniq 5)
  s.bezierCurveTo(
    aPillarBaseZ + (aPillarTopZ - aPillarBaseZ) * 0.38,
    baseFrontY + (roofY - baseFrontY) * 0.55,
    aPillarTopZ - 0.22,
    roofY - 0.02,
    aPillarTopZ,
    roofY
  );
  // Gently crowned aerodynamic roofline
  s.bezierCurveTo(
    (aPillarTopZ + roofEndZ) * 0.5,
    roofY + 0.045,
    roofEndZ - 0.25,
    roofY + 0.015,
    roofEndZ,
    roofY - 0.025
  );
  // Rear D-pillar & rear window slope (45-deg fastback on IONIQ 5, crisp SUV upright on NEIRA, curved MPV on Stargazer)
  if (style === "crossover-2row") {
    s.lineTo(rearBaseZ, baseRearY);
  } else {
    s.bezierCurveTo(
      roofEndZ + 0.22,
      roofY - 0.12,
      rearBaseZ - 0.02,
      baseRearY + 0.22,
      rearBaseZ,
      baseRearY
    );
  }
  s.lineTo(aPillarBaseZ, baseFrontY);
  return s;
}

/**
 * Curved realistic tire + machined multi-spoke alloy wheel + brake disc & caliper.
 */
function RealisticWheel3D({
  position,
  radius,
  style,
  isRightSide,
}: {
  position: [number, number, number];
  radius: number;
  style: "suv-3row" | "crossover-2row" | "mpv-3row";
  isRightSide: boolean;
}) {
  const tireWidth = style === "suv-3row" ? 0.245 : 0.23;
  const rimR = radius * 0.65;

  // Rounded tire sidewall profile using LatheGeometry
  const tireGeom = useMemo(() => {
    const hw = tireWidth / 2;
    const pts = [
      new THREE.Vector2(rimR * 0.96, -hw * 0.85),
      new THREE.Vector2(radius * 0.86, -hw),
      new THREE.Vector2(radius * 0.985, -hw * 0.82),
      new THREE.Vector2(radius, -hw * 0.45),
      new THREE.Vector2(radius, hw * 0.45),
      new THREE.Vector2(radius * 0.985, hw * 0.82),
      new THREE.Vector2(radius * 0.86, hw),
      new THREE.Vector2(rimR * 0.96, hw * 0.85),
    ];
    const g = new THREE.LatheGeometry(pts, 32);
    g.rotateZ(Math.PI / 2);
    return g;
  }, [radius, rimR, tireWidth]);

  const spokeCount = style === "crossover-2row" ? 10 : 5;
  const sideSign = isRightSide ? 1 : -1;

  return (
    <group position={position}>
      {/* Sculpted curved-shoulder tire */}
      <mesh geometry={tireGeom} castShadow receiveShadow>
        <meshStandardMaterial color="#191B1F" roughness={0.82} metalness={0.05} />
      </mesh>

      {/* Dark recessed alloy inner barrel */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[rimR, rimR, tireWidth * 0.78, 28]} />
        <meshStandardMaterial color="#1E2229" roughness={0.4} metalness={0.75} />
      </mesh>

      {/* Metallic brake rotor disc */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[-sideSign * 0.02, 0, 0]}>
        <cylinderGeometry args={[rimR * 0.74, rimR * 0.74, 0.024, 24]} />
        <meshStandardMaterial color="#8E959E" roughness={0.35} metalness={0.85} />
      </mesh>

      {/* Brake caliper */}
      <mesh position={[-sideSign * 0.015, rimR * 0.35, -rimR * 0.48]}>
        <boxGeometry args={[0.055, 0.11, 0.085]} />
        <meshStandardMaterial color="#4A5260" roughness={0.45} metalness={0.5} />
      </mesh>

      {/* Outer machined rim lip ring */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[sideSign * (tireWidth * 0.39), 0, 0]}>
        <torusGeometry args={[rimR * 0.95, 0.016, 10, 32]} />
        <meshStandardMaterial color="#DFE4EA" roughness={0.18} metalness={0.92} />
      </mesh>

      {/* Multi-spoke machined alloy blades (Y-spoke NEIRA / Turbine IONIQ 5 / Twin-5 Stargazer) */}
      <group position={[sideSign * (tireWidth * 0.35), 0, 0]}>
        {Array.from({ length: spokeCount }).map((_, idx) => {
          const angle = (idx / spokeCount) * Math.PI * 2;
          return (
            <group key={`sp-${idx}`} rotation={[angle, 0, 0]}>
              <mesh position={[0, rimR * 0.48, 0]} rotation={[0.16 * sideSign, 0, 0]}>
                <boxGeometry
                  args={[
                    0.022,
                    rimR * 0.88,
                    style === "crossover-2row" ? 0.028 : 0.052,
                  ]}
                />
                <meshStandardMaterial color="#DCE1E7" roughness={0.2} metalness={0.9} />
              </mesh>
              {style !== "crossover-2row" && (
                <mesh position={[-sideSign * 0.006, rimR * 0.56, 0.026]} rotation={[0.25, 0, 0]}>
                  <boxGeometry args={[0.018, rimR * 0.65, 0.028]} />
                  <meshStandardMaterial color="#272C34" roughness={0.38} metalness={0.65} />
                </mesh>
              )}
            </group>
          );
        })}

        {/* Center Hyundai hub cap */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[sideSign * 0.012, 0, 0]}>
          <cylinderGeometry args={[rimR * 0.22, rimR * 0.24, 0.028, 20]} />
          <meshStandardMaterial color="#002C5F" roughness={0.28} metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Wheel arch cladding flare arc wrapping tightly over each wheel well.
 */
function WheelArchFlare({
  position,
  radius,
  color,
}: {
  position: [number, number, number];
  radius: number;
  color: string;
}) {
  return (
    <mesh position={position} rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[radius, 0.032, 10, 28, Math.PI]} />
      <meshStandardMaterial color={color} roughness={0.65} metalness={0.18} />
    </mesh>
  );
}

/**
 * Sculpted multi-part ergonomic automotive seats with bolsters, lumbar curve, and headrests.
 */
function SculptedSeatRow3D({
  zPos,
  floorY,
  width,
  isFolded,
  seatCount,
  isFront = false,
  reducedMotion,
}: {
  zPos: number;
  floorY: number;
  width: number;
  isFolded: boolean;
  seatCount: 2 | 3;
  isFront?: boolean;
  reducedMotion: boolean;
}) {
  const backrestRef = useRef<THREE.Group>(null);
  const targetRotation = isFolded ? -Math.PI / 2 + 0.07 : 0.16;

  useFrame((_, delta) => {
    if (!backrestRef.current) return;
    if (reducedMotion) {
      backrestRef.current.rotation.x = targetRotation;
    } else {
      backrestRef.current.rotation.x = THREE.MathUtils.lerp(
        backrestRef.current.rotation.x,
        targetRotation,
        Math.min(1, delta * 7.5)
      );
    }
  });

  const seatGap = isFront ? 0.3 : 0.035;
  const singleW = isFront
    ? (width - seatGap) / 2
    : (width - seatGap * (seatCount - 1)) / seatCount;
  const cushionDepth = isFront ? 0.49 : 0.45;
  const backrestH = isFront ? 0.62 : 0.54;

  const offsets = useMemo(() => {
    if (isFront) {
      return [-(singleW / 2 + seatGap / 2), singleW / 2 + seatGap / 2];
    }
    const arr: number[] = [];
    const startX = -width / 2 + singleW / 2;
    for (let i = 0; i < seatCount; i++) {
      arr.push(startX + i * (singleW + seatGap));
    }
    return arr;
  }, [isFront, seatCount, seatGap, singleW, width]);

  return (
    <group position={[0, floorY, zPos]}>
      {offsets.map((x, idx) => (
        <group key={`base-${idx}`} position={[x, 0.14, 0]}>
          {/* Seat steel mounting rail */}
          <mesh position={[0, -0.09, 0]}>
            <boxGeometry args={[singleW * 0.72, 0.08, cushionDepth * 0.78]} />
            <meshStandardMaterial color="#1C1F24" roughness={0.6} metalness={0.5} />
          </mesh>
          {/* Main ergonomic cushion with leather/fabric sheen */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[singleW * 0.94, 0.12, cushionDepth]} />
            <meshPhysicalMaterial
              color="#2A303A"
              roughness={0.68}
              metalness={0.05}
              sheen={0.6}
              sheenRoughness={0.65}
              sheenColor="#7A8494"
            />
          </mesh>
          {/* Left & right thigh bolsters */}
          <mesh position={[-singleW * 0.44, 0.04, 0.02]}>
            <boxGeometry args={[0.065, 0.1, cushionDepth * 0.92]} />
            <meshStandardMaterial color="#20252D" roughness={0.75} />
          </mesh>
          <mesh position={[singleW * 0.44, 0.04, 0.02]}>
            <boxGeometry args={[0.065, 0.1, cushionDepth * 0.92]} />
            <meshStandardMaterial color="#20252D" roughness={0.75} />
          </mesh>
          {/* Light perforated center insert */}
          <mesh position={[0, 0.064, 0.01]}>
            <boxGeometry args={[singleW * 0.68, 0.015, cushionDepth * 0.8]} />
            <meshStandardMaterial color="#404856" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Pivoting contoured backrest */}
      <group
        ref={backrestRef}
        position={[0, 0.2, cushionDepth / 2 - 0.05]}
        rotation={[targetRotation, 0, 0]}
      >
        {offsets.map((x, idx) => (
          <group key={`back-${idx}`} position={[x, backrestH / 2, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[singleW * 0.9, backrestH, 0.11]} />
              <meshStandardMaterial color="#2A303A" roughness={0.72} metalness={0.05} />
            </mesh>
            {/* Side torso bolsters */}
            <mesh position={[-singleW * 0.42, -0.02, -0.03]}>
              <boxGeometry args={[0.065, backrestH * 0.86, 0.11]} />
              <meshStandardMaterial color="#20252D" roughness={0.74} />
            </mesh>
            <mesh position={[singleW * 0.42, -0.02, -0.03]}>
              <boxGeometry args={[0.065, backrestH * 0.86, 0.11]} />
              <meshStandardMaterial color="#20252D" roughness={0.74} />
            </mesh>
            {/* Chrome headrest posts */}
            <mesh position={[-0.06, backrestH / 2 + 0.04, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.09, 8]} />
              <meshStandardMaterial color="#CFD5DC" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0.06, backrestH / 2 + 0.04, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.09, 8]} />
              <meshStandardMaterial color="#CFD5DC" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Sculpted Headrest */}
            <mesh position={[0, backrestH / 2 + 0.13, -0.015]} castShadow>
              <boxGeometry args={[singleW * 0.44, 0.16, 0.095]} />
              <meshStandardMaterial color="#20252D" roughness={0.68} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Detailed physical 3D family cargo objects (curved 19L water jugs, beveled spinner luggage,
 * tubular folded stroller, twin grocery crates, family cooler).
 */
function CargoMesh3D({ placed }: { placed: PlacedCargoItem }) {
  const { item, position, overflows } = placed;
  const w = item.dimensionsMm.width / 1000;
  const h = item.dimensionsMm.height / 1000;
  const d = item.dimensionsMm.depth / 1000;
  const mainColor = overflows ? "#B91C1C" : item.colorHex;

  // Curved LatheGeometry for realistic 19L Indonesian water gallon
  const gallonGeom = useMemo(() => {
    const r = Math.min(w / 4.2, d / 2.1);
    const pts = [
      new THREE.Vector2(0, -h * 0.48),
      new THREE.Vector2(r * 0.96, -h * 0.48),
      new THREE.Vector2(r, -h * 0.36),
      new THREE.Vector2(r * 0.95, -h * 0.14),
      new THREE.Vector2(r, 0.02),
      new THREE.Vector2(r * 0.98, h * 0.2),
      new THREE.Vector2(r * 0.72, h * 0.34),
      new THREE.Vector2(r * 0.26, h * 0.41),
      new THREE.Vector2(r * 0.26, h * 0.49),
    ];
    return new THREE.LatheGeometry(pts, 20);
  }, [w, h, d]);

  if (item.shape === "gallon") {
    const r = Math.min(w / 4.2, d / 2.1);
    return (
      <group position={position}>
        {[-w * 0.24, w * 0.24].map((xOff, i) => (
          <group key={`gal-${i}`} position={[xOff, 0, 0]}>
            <mesh geometry={gallonGeom} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={overflows ? "#B91C1C" : "#67D8F2"}
                roughness={0.08}
                metalness={0.0}
                clearcoat={1}
                transmission={overflows ? 0.25 : 0.78}
                thickness={0.45}
                ior={1.36}
                attenuationColor={overflows ? "#991B1B" : "#008BB8"}
                attenuationDistance={0.55}
              />
            </mesh>
            {/* Sealed blue neck cap */}
            <mesh position={[0, h * 0.49, 0]}>
              <cylinderGeometry args={[r * 0.29, r * 0.29, 0.04, 16]} />
              <meshStandardMaterial color={overflows ? "#7F1D1D" : "#002C5F"} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (item.shape === "stroller") {
    return (
      <group position={position}>
        {/* Folded fabric seat & sun canopy */}
        <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.82, h * 0.56, d * 0.82]} />
          <meshStandardMaterial color={mainColor} roughness={0.78} />
        </mesh>
        {/* Curved canopy top */}
        <mesh position={[0, h * 0.3, -d * 0.18]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[h * 0.18, h * 0.18, w * 0.78, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color={overflows ? "#991B1B" : "#1C2A3E"} roughness={0.75} />
        </mesh>
        {/* Brushed aluminum tubular side rails */}
        {[-w * 0.44, w * 0.44].map((xOff, i) => (
          <mesh key={`rail-${i}`} position={[xOff, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, d * 0.96, 12]} />
            <meshStandardMaterial color="#D5DAE0" metalness={0.85} roughness={0.22} />
          </mesh>
        ))}
        {/* Padded handlebar */}
        <mesh position={[0, h * 0.14, -d * 0.48]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, w * 0.88, 12]} />
          <meshStandardMaterial color="#1C1B1B" roughness={0.8} />
        </mesh>
        {/* 4 Swivel Wheels */}
        {[
          [-w * 0.4, d * 0.36],
          [w * 0.4, d * 0.36],
          [-w * 0.4, -d * 0.34],
          [w * 0.4, -d * 0.34],
        ].map(([xOff, zOff], i) => (
          <mesh key={`stw-${i}`} position={[xOff, -h * 0.34, zOff]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.072, 0.072, 0.036, 16]} />
            <meshStandardMaterial color="#18191C" roughness={0.85} />
          </mesh>
        ))}
      </group>
    );
  }

  if (item.shape === "suitcase-m" || item.shape === "suitcase-l") {
    return (
      <group position={position}>
        {/* Main polycarbonate shell */}
        <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.86, d]} />
          <meshPhysicalMaterial color={mainColor} roughness={0.32} metalness={0.25} clearcoat={0.5} />
        </mesh>
        {/* Molded horizontal grip ribs */}
        {[-h * 0.2, 0, h * 0.2].map((yOff, i) => (
          <mesh key={`rib-${i}`} position={[0, yOff + 0.02, 0]}>
            <boxGeometry args={[w + 0.012, 0.025, d + 0.012]} />
            <meshStandardMaterial color={item.accentHex} roughness={0.45} metalness={0.35} />
          </mesh>
        ))}
        {/* Telescoping aluminum handle rods + top grip */}
        {[-w * 0.16, w * 0.16].map((xOff, i) => (
          <mesh key={`rod-${i}`} position={[xOff, h * 0.47, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.08, 8]} />
            <meshStandardMaterial color="#CFD5DC" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
        <mesh position={[0, h * 0.5, 0]}>
          <boxGeometry args={[w * 0.4, 0.03, 0.035]} />
          <meshStandardMaterial color="#1C1B1B" roughness={0.5} />
        </mesh>
        {/* 4 Spinner Wheels */}
        {[
          [-w * 0.38, -d * 0.34],
          [w * 0.38, -d * 0.34],
          [-w * 0.38, d * 0.34],
          [w * 0.38, d * 0.34],
        ].map(([xOff, zOff], i) => (
          <mesh key={`spw-${i}`} position={[xOff, -h * 0.45, zOff]}>
            <cylinderGeometry args={[0.026, 0.026, 0.04, 12]} />
            <meshStandardMaterial color="#18191C" roughness={0.85} />
          </mesh>
        ))}
      </group>
    );
  }

  if (item.shape === "groceries") {
    return (
      <group position={position}>
        {[-w * 0.25, w * 0.25].map((xOff, i) => (
          <group key={`crate-${i}`} position={[xOff, 0, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[w * 0.46, h * 0.92, d]} />
              <meshStandardMaterial color={mainColor} roughness={0.68} />
            </mesh>
            {/* Top rim collar */}
            <mesh position={[0, h * 0.44, 0]}>
              <boxGeometry args={[w * 0.48, 0.035, d + 0.015]} />
              <meshStandardMaterial color="#27322A" roughness={0.6} />
            </mesh>
            {/* Packed kraft paper grocery bags peeking out */}
            <mesh position={[-0.04, h * 0.48, 0.02]}>
              <boxGeometry args={[w * 0.2, 0.09, d * 0.55]} />
              <meshStandardMaterial color="#C8A97E" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  // Family Cooler Box
  return (
    <group position={position}>
      <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h * 0.78, d]} />
        <meshPhysicalMaterial color={mainColor} roughness={0.36} clearcoat={0.4} />
      </mesh>
      <mesh position={[0, h * 0.4, 0]} castShadow>
        <boxGeometry args={[w + 0.02, h * 0.16, d + 0.02]} />
        <meshPhysicalMaterial color={overflows ? "#991B1B" : "#F6F3F2"} roughness={0.35} clearcoat={0.3} />
      </mesh>
      {/* Front cooler latches */}
      {[-w * 0.28, w * 0.28].map((xOff, i) => (
        <mesh key={`latch-${i}`} position={[xOff, h * 0.32, d / 2 + 0.015]}>
          <boxGeometry args={[0.045, 0.07, 0.02]} />
          <meshStandardMaterial color="#1C1B1B" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export function HyundaiVehicle3D({
  vehicle,
  seatConfig,
  selectedCargoIds,
  cargoCatalog,
  occupants = [],
  viewMode,
  paintHex,
  tailgateOpen,
  reducedMotion,
  turntable = false,
}: HyundaiVehicle3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const tailgateRef = useRef<THREE.Group>(null);

  const profile = vehicle.cabin3D!;
  const L = vehicle.dimensionsMm.length / 1000;
  const W = vehicle.dimensionsMm.width / 1000;
  const H = vehicle.dimensionsMm.height / 1000;
  const WB = vehicle.dimensionsMm.wheelbase / 1000;
  const GC = vehicle.dimensionsMm.groundClearance / 1000;

  const wheelRadius =
    profile.bodyStyle === "suv-3row"
      ? 0.365
      : profile.bodyStyle === "crossover-2row"
        ? 0.37
        : 0.335;
  const floorY = GC + 0.17;
  const cabinW = W - 0.28;
  const isCutaway = viewMode === "cutaway";

  // Build sculpted curved ExtrudeGeometries once per vehicle model
  const { lowerBodyGeom, greenhouseGeom, sideGlassGeom, rearRoofSpoilerZ } = useMemo(() => {
    const lowerShape = createLowerBodyShape(profile.bodyStyle, L, H, WB, GC, wheelRadius);
    const ghShape = createGreenhouseShape(profile.bodyStyle, L, H, GC);

    // Lower body: full vehicle width with generous smooth automotive shoulder bevel
    const lower = buildCenteredSideExtrusion(lowerShape, W, 0.095, 0.055);
    // Upper greenhouse: realistically narrower (tumblehome!) so the car has authentic shoulders
    const gh = buildCenteredSideExtrusion(ghShape, W - 0.24, 0.08, 0.04);
    // Recessed tinted window wrap slightly wider than greenhouse core
    const glass = buildCenteredSideExtrusion(ghShape, W - 0.21, 0.05, 0.02);

    const spoilerZ =
      profile.bodyStyle === "crossover-2row"
        ? L / 2 - L * 0.21
        : L / 2 - L * 0.10;

    return {
      lowerBodyGeom: lower,
      greenhouseGeom: gh,
      sideGlassGeom: glass,
      rearRoofSpoilerZ: spoilerZ,
    };
  }, [profile.bodyStyle, L, W, H, WB, GC, wheelRadius]);

  useFrame((_, delta) => {
    if (turntable && rootRef.current && !reducedMotion) {
      rootRef.current.rotation.y += delta * 0.2;
    }
    if (tailgateRef.current) {
      const targetAngle = tailgateOpen ? -Math.PI * 0.44 : 0;
      if (reducedMotion) {
        tailgateRef.current.rotation.x = targetAngle;
      } else {
        tailgateRef.current.rotation.x = THREE.MathUtils.lerp(
          tailgateRef.current.rotation.x,
          targetAngle,
          Math.min(1, delta * 6.5)
        );
      }
    }
  });

  const { placed } = useMemo(
    () => computeCargoPlacement(vehicle, seatConfig, selectedCargoIds, cargoCatalog),
    [vehicle, seatConfig, selectedCargoIds, cargoCatalog]
  );

  const [bayWmm, bayHmm, bayDmm] = profile.bayMmByConfig[seatConfig];
  const bayW = bayWmm / 1000;
  const bayH = bayHmm / 1000;
  const bayD = bayDmm / 1000;
  const rearEdgeZ = L / 2 - 0.28;
  const bayCenterZ = rearEdgeZ - bayD / 2;

  const row1Z = -L * 0.09;
  const row2Z = profile.rows === 3 ? L * 0.12 : L * 0.14;
  const row3Z = L * 0.31;
  const row3Folded = seatConfig === "row3-folded" || seatConfig === "row2-3-folded";
  const row2Folded = seatConfig === "row2-3-folded";

  const archColor = profile.bodyStyle === "crossover-2row" ? "#9FA5AD" : "#1C1E22";
  const beltY = GC + (H - GC) * 0.54;
  const noseCenterY = GC + 0.5;

  return (
    <group ref={rootRef}>
      {/* Structural Underbody Chassis Floor */}
      <mesh position={[0, GC + 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[W - 0.28, 0.12, L - 0.52]} />
        <meshStandardMaterial color="#181A1E" roughness={0.78} metalness={0.25} />
      </mesh>

      {/* EV Modular Battery Pack (Cutaway Visible) vs ICE Exhaust Center Tunnel */}
      {vehicle.powertrain === "EV" ? (
        <group position={[0, GC + 0.065, 0.02]}>
          <mesh>
            <boxGeometry args={[W - 0.46, 0.1, WB - 0.45]} />
            <meshStandardMaterial color="#002C5F" roughness={0.4} metalness={0.45} />
          </mesh>
          {/* Modular Battery Cell Banks highlighted in Hyundai EV Cyan */}
          {[-0.36, -0.12, 0.12, 0.36].map((zFrac, idx) => (
            <mesh key={`bank-${idx}`} position={[0, 0.056, zFrac * (WB - 0.6)]}>
              <boxGeometry args={[W - 0.54, 0.012, 0.22]} />
              <meshStandardMaterial color="#00AAD2" roughness={0.28} metalness={0.3} />
            </mesh>
          ))}
        </group>
      ) : (
        <mesh position={[0, floorY + 0.045, -0.04]}>
          <boxGeometry args={[0.23, 0.09, L * 0.58]} />
          <meshStandardMaterial color="#363B43" roughness={0.85} />
        </mesh>
      )}

      {/* Interior Cabin Floor Carpet */}
      <mesh position={[0, floorY - 0.012, 0.1]} receiveShadow>
        <boxGeometry args={[cabinW - 0.04, 0.028, L * 0.68]} />
        <meshStandardMaterial color="#CFCBC5" roughness={0.94} />
      </mesh>

      {/* Interior Cockpit: Sculpted Dashboard, Dual 12.3" Screens, Center Console, RHD Steering Wheel */}
      <group position={[0, floorY + 0.42, -L * 0.24]}>
        <mesh castShadow>
          <boxGeometry args={[cabinW - 0.06, 0.26, 0.42]} />
          <meshStandardMaterial color="#1F232A" roughness={0.68} />
        </mesh>
        {/* Soft-touch Hyundai Sand upper dash accent */}
        <mesh position={[0, 0.135, -0.02]}>
          <boxGeometry args={[cabinW - 0.08, 0.03, 0.36]} />
          <meshStandardMaterial color="#373D47" roughness={0.75} />
        </mesh>
        {/* Dual 12.3" Curved Panoramic Cluster & Infotainment Display */}
        <mesh position={[0.08, 0.21, 0.05]}>
          <boxGeometry args={[0.78, 0.15, 0.025]} />
          <meshStandardMaterial
            color="#0B111A"
            emissive="#00AAD2"
            emissiveIntensity={0.35}
            roughness={0.18}
          />
        </mesh>
        {/* Floating Center Console */}
        <mesh position={[0, -0.15, 0.32]}>
          <boxGeometry args={[0.24, 0.26, 0.52]} />
          <meshStandardMaterial color="#272C35" roughness={0.65} />
        </mesh>
        {/* Indonesian Right-Hand-Drive Steering Wheel (+X right side facing -Z) */}
        <group position={[cabinW * 0.26, 0.14, 0.28]} rotation={[0.36, 0, 0]}>
          <mesh>
            <torusGeometry args={[0.165, 0.022, 12, 28]} />
            <meshStandardMaterial color="#16191E" roughness={0.48} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.055, 0.055, 0.035, 16]} />
            <meshStandardMaterial color="#2B303A" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* Sculpted Ergonomic Seat Rows */}
      <SculptedSeatRow3D
        zPos={row1Z}
        floorY={floorY}
        width={cabinW - 0.14}
        isFolded={false}
        seatCount={2}
        isFront
        reducedMotion={reducedMotion}
      />
      <SculptedSeatRow3D
        zPos={row2Z}
        floorY={floorY}
        width={cabinW - 0.12}
        isFolded={row2Folded}
        seatCount={3}
        reducedMotion={reducedMotion}
      />
      {profile.rows === 3 && (
        <SculptedSeatRow3D
          zPos={row3Z}
          floorY={floorY}
          width={cabinW - 0.22}
          isFolded={row3Folded}
          seatCount={2}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Articulated 3D Indonesian Family Occupants seated in active rows */}
      {occupants.length > 0 && (
        <FamilyOccupants3D
          occupants={occupants}
          row1Z={row1Z}
          row2Z={row2Z}
          row3Z={row3Z}
          floorY={floorY}
          cabinW={cabinW}
          hasRow3={profile.rows === 3 && !row3Folded}
          flatFloor={profile.flatFloor}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Cargo Bay Wireframe Architectural Envelope (Cutaway Mode) */}
      {isCutaway && (
        <group position={[0, floorY + bayH / 2, bayCenterZ]}>
          <mesh>
            <boxGeometry args={[bayW, bayH, bayD]} />
            <meshBasicMaterial color="#00AAD2" wireframe transparent opacity={0.42} />
          </mesh>
          <mesh position={[0, -bayH / 2 + 0.012, 0]} receiveShadow>
            <boxGeometry args={[bayW, 0.014, bayD]} />
            <meshStandardMaterial color="#E1F4F9" roughness={0.85} />
          </mesh>
        </group>
      )}

      {/* Front Frunk Bay Highlight (EVs in Cutaway Mode) */}
      {vehicle.cargoLiters.frunk > 0 && isCutaway && (
        <mesh position={[0, floorY + 0.24, -L * 0.37]}>
          <boxGeometry args={[0.64, 0.2, 0.32]} />
          <meshStandardMaterial color="#00AAD2" transparent opacity={0.28} />
        </mesh>
      )}

      {/* Physical 3D Cargo Objects */}
      {placed.map((p) => (
        <CargoMesh3D key={`${p.item.id}-${p.instanceIndex}`} placed={p} />
      ))}

      {/* SCULPTED CURVED AUTOMOTIVE BODY SHELL */}
      <group>
        {/* Sculpted Lower Body Shell with Real Curved Hood & Wheel Arch Cutouts */}
        <mesh
          geometry={lowerBodyGeom}
          castShadow={!isCutaway}
          receiveShadow={!isCutaway}
        >
          <meshPhysicalMaterial
            color={paintHex}
            roughness={isCutaway ? 0.1 : 0.18}
            metalness={isCutaway ? 0.15 : 0.48}
            clearcoat={isCutaway ? 0.2 : 1.0}
            clearcoatRoughness={0.08}
            envMapIntensity={1.35}
            transparent={isCutaway}
            opacity={isCutaway ? 0.16 : 1}
            depthWrite={!isCutaway}
          />
        </mesh>

        {/* Sculpted Tapered Upper Greenhouse Frame (Roof & Pillars) */}
        <mesh geometry={greenhouseGeom} castShadow={!isCutaway}>
          <meshPhysicalMaterial
            color={profile.bodyStyle === "suv-3row" ? "#1A1D23" : paintHex}
            roughness={0.14}
            metalness={0.35}
            clearcoat={0.95}
            transparent={isCutaway}
            opacity={isCutaway ? 0.1 : 1}
            depthWrite={!isCutaway}
          />
        </mesh>

        {/* Glossy Dark Tinted Automotive Glazing */}
        {!isCutaway && (
          <mesh geometry={sideGlassGeom} scale={[1.004, 0.96, 0.985]} position={[0, -0.015, 0]}>
            <meshPhysicalMaterial
              color="#0F1722"
              roughness={0.05}
              metalness={0.25}
              clearcoat={1}
              clearcoatRoughness={0.04}
              envMapIntensity={1.8}
              transparent
              opacity={0.84}
            />
          </mesh>
        )}

        {/* Painted Roof Crown Cap (Creates Hyundai NEIRA's floating-roof look!) */}
        <mesh
          position={[0, H - 0.025, profile.bodyStyle === "crossover-2row" ? 0.08 : 0.18]}
          castShadow={!isCutaway}
        >
          <boxGeometry
            args={[
              W - 0.34,
              0.042,
              profile.bodyStyle === "crossover-2row" ? L * 0.36 : L * 0.46,
            ]}
          />
          <meshPhysicalMaterial
            color={paintHex}
            roughness={0.18}
            metalness={0.46}
            clearcoat={1}
            transparent={isCutaway}
            opacity={isCutaway ? 0.18 : 1}
            depthWrite={!isCutaway}
          />
        </mesh>

        {/* Panoramic Glass Sunroof Panel */}
        <mesh position={[0, H - 0.002, 0.16]}>
          <boxGeometry args={[W - 0.58, 0.016, L * 0.32]} />
          <meshPhysicalMaterial
            color="#0B1119"
            roughness={0.06}
            metalness={0.2}
            clearcoat={1}
            transparent={isCutaway}
            opacity={isCutaway ? 0.2 : 0.94}
          />
        </mesh>

        {/* Shark-Fin Roof Antenna */}
        <mesh position={[0, H + 0.035, rearRoofSpoilerZ - 0.25]} rotation={[-0.28, 0, 0]}>
          <boxGeometry args={[0.045, 0.075, 0.16]} />
          <meshStandardMaterial color="#181A1E" roughness={0.3} metalness={0.4} />
        </mesh>

        {/* Sculpted Rear Roof Spoiler (especially prominent on IONIQ 5 & NEIRA) */}
        <mesh position={[0, H - 0.055, rearRoofSpoilerZ + 0.08]} rotation={[0.14, 0, 0]}>
          <boxGeometry args={[W - 0.34, 0.055, 0.22]} />
          <meshPhysicalMaterial
            color={profile.bodyStyle === "crossover-2row" ? "#1A1D23" : paintHex}
            roughness={0.2}
            metalness={0.4}
            clearcoat={0.9}
            transparent={isCutaway}
            opacity={isCutaway ? 0.2 : 1}
          />
        </mesh>

        {/* SUV Roof Rails (Hyundai NEIRA) */}
        {profile.bodyStyle === "suv-3row" && (
          <>
            <mesh position={[-(W / 2 - 0.22), H + 0.015, 0.16]}>
              <boxGeometry args={[0.042, 0.045, L * 0.48]} />
              <meshStandardMaterial color="#8A9099" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[W / 2 - 0.22, H + 0.015, 0.16]}>
              <boxGeometry args={[0.042, 0.045, L * 0.48]} />
              <meshStandardMaterial color="#8A9099" metalness={0.7} roughness={0.3} />
            </mesh>
          </>
        )}

        {/* Sculpted Side Wing Mirrors (Body color upper + dark stem) */}
        {[-1, 1].map((side) => (
          <group
            key={`mirror-${side}`}
            position={[side * (W / 2 + 0.065), beltY + 0.08, -L * 0.18]}
          >
            <mesh castShadow={!isCutaway}>
              <boxGeometry args={[0.17, 0.11, 0.13]} />
              <meshPhysicalMaterial
                color={paintHex}
                roughness={0.18}
                metalness={0.45}
                clearcoat={1}
                transparent={isCutaway}
                opacity={isCutaway ? 0.2 : 1}
              />
            </mesh>
            {/* Mirror LED Turn Signal Strip */}
            <mesh position={[0, -0.02, -0.066]}>
              <boxGeometry args={[0.13, 0.016, 0.01]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.8} />
            </mesh>
          </group>
        ))}

        {/* Lower Side Rocker Cladding & Signature Door Garnish */}
        {[-1, 1].map((side) => (
          <group key={`skirt-${side}`}>
            <mesh position={[side * (W / 2 - 0.01), GC + 0.11, 0]}>
              <boxGeometry args={[0.055, 0.14, WB - wheelRadius * 2 - 0.08]} />
              <meshStandardMaterial color="#1D2026" roughness={0.7} />
            </mesh>
            {/* Silver chamfered side accent strip (NEIRA / IONIQ 5) */}
            <mesh position={[side * (W / 2 + 0.012), GC + 0.15, 0]}>
              <boxGeometry args={[0.025, 0.055, WB - wheelRadius * 2 - 0.26]} />
              <meshStandardMaterial
                color={profile.bodyStyle === "crossover-2row" ? "#B8BEC6" : "#8A9098"}
                roughness={0.35}
                metalness={0.65}
              />
            </mesh>
            {/* Flush / Sculpted Door Handles */}
            {[-0.12, 0.58].map((zOff, hIdx) => (
              <mesh
                key={`hdl-${hIdx}`}
                position={[side * (W / 2 + 0.008), beltY - 0.1, zOff]}
              >
                <boxGeometry args={[0.02, 0.032, 0.16]} />
                <meshStandardMaterial color="#D5DAE0" metalness={0.8} roughness={0.25} />
              </mesh>
            ))}
          </group>
        ))}

        {/* 4 Sculpted Wheel Arch Flares */}
        <WheelArchFlare position={[-W / 2 + 0.01, wheelRadius + 0.015, -WB / 2]} radius={wheelRadius + 0.06} color={archColor} />
        <WheelArchFlare position={[W / 2 - 0.01, wheelRadius + 0.015, -WB / 2]} radius={wheelRadius + 0.06} color={archColor} />
        <WheelArchFlare position={[-W / 2 + 0.01, wheelRadius + 0.015, WB / 2]} radius={wheelRadius + 0.06} color={archColor} />
        <WheelArchFlare position={[W / 2 - 0.01, wheelRadius + 0.015, WB / 2]} radius={wheelRadius + 0.06} color={archColor} />

        {/* === SIGNATURE FRONT FASCIA (-Z) === */}
        <group position={[0, 0, -L / 2]}>
          {/* Gloss-Black Upper Visor Panel + Subsurface Polycarbonate Headlamp Lens Cover */}
          <mesh position={[0, noseCenterY + 0.06, 0.015]}>
            <boxGeometry args={[W - 0.18, 0.24, 0.05]} />
            <meshPhysicalMaterial
              color="#111317"
              roughness={0.1}
              metalness={0.32}
              clearcoat={1}
              transparent={isCutaway}
              opacity={isCutaway ? 0.25 : 1}
            />
          </mesh>
          {!isCutaway && (
            <mesh position={[0, noseCenterY + 0.06, -0.022]}>
              <boxGeometry args={[W - 0.16, 0.25, 0.014]} />
              <meshPhysicalMaterial
                color="#EEF8FF"
                roughness={0.04}
                transmission={0.88}
                thickness={0.08}
                ior={1.58}
                clearcoat={1}
              />
            </mesh>
          )}

          {/* Signature LED DRL Bar */}
          {profile.bodyStyle === "suv-3row" && (
            <>
              {/* NEIRA Full-Width Seamless Horizon DRL + Vertical Corner Fang Brackets (exact match to neira-hero.jpg!) */}
              <mesh position={[0, noseCenterY + 0.165, -0.012]}>
                <boxGeometry args={[W - 0.16, 0.034, 0.024]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  emissive="#E8FAFF"
                  emissiveIntensity={1.6}
                />
              </mesh>
              {[-1, 1].map((side) => (
                <group key={`neira-hl-${side}`}>
                  {/* Vertical corner DRL blade */}
                  <mesh position={[side * (W / 2 - 0.1), noseCenterY + 0.04, -0.01]}>
                    <boxGeometry args={[0.03, 0.24, 0.024]} />
                    <meshStandardMaterial
                      color="#FFFFFF"
                      emissive="#E8FAFF"
                      emissiveIntensity={1.5}
                    />
                  </mesh>
                  {/* Stacked dual LED projector cubes inside black bezel */}
                  <mesh position={[side * (W / 2 - 0.2), noseCenterY + 0.08, -0.008]}>
                    <boxGeometry args={[0.1, 0.065, 0.02]} />
                    <meshStandardMaterial color="#FFFFFF" emissive="#CBEFFF" emissiveIntensity={1.3} />
                  </mesh>
                  <mesh position={[side * (W / 2 - 0.2), noseCenterY - 0.01, -0.008]}>
                    <boxGeometry args={[0.1, 0.065, 0.02]} />
                    <meshStandardMaterial color="#FFFFFF" emissive="#CBEFFF" emissiveIntensity={1.3} />
                  </mesh>
                </group>
              ))}
            </>
          )}

          {profile.bodyStyle === "crossover-2row" && (
            /* IONIQ 5 Twin-Square Parametric Pixel Headlamps */
            <>
              {[-1, 1].map((side) => (
                <group key={`i5-hl-${side}`} position={[side * (W / 2 - 0.3), noseCenterY + 0.06, -0.014]}>
                  <mesh position={[-0.08, 0, 0]}>
                    <boxGeometry args={[0.12, 0.09, 0.02]} />
                    <meshStandardMaterial color="#FFFFFF" emissive="#DDF6FF" emissiveIntensity={1.5} />
                  </mesh>
                  <mesh position={[0.08, 0, 0]}>
                    <boxGeometry args={[0.12, 0.09, 0.02]} />
                    <meshStandardMaterial color="#FFFFFF" emissive="#DDF6FF" emissiveIntensity={1.5} />
                  </mesh>
                </group>
              ))}
            </>
          )}

          {profile.bodyStyle === "mpv-3row" && (
            /* STARGAZER Cartenz Horizon LED Brow + Split Lower Lamps */
            <>
              <mesh position={[0, noseCenterY + 0.14, -0.012]}>
                <boxGeometry args={[W - 0.2, 0.032, 0.02]} />
                <meshStandardMaterial color="#FFFFFF" emissive="#FFF9EB" emissiveIntensity={1.5} />
              </mesh>
              {[-1, 1].map((side) => (
                <mesh key={`sg-hl-${side}`} position={[side * (W / 2 - 0.22), noseCenterY - 0.04, -0.005]}>
                  <boxGeometry args={[0.16, 0.12, 0.025]} />
                  <meshStandardMaterial color="#FFFFFF" emissive="#FFF8E8" emissiveIntensity={1.2} />
                </mesh>
              ))}
            </>
          )}

          {/* Sculpted Silver Lower Skid Plate & Air Intake Grille */}
          <mesh position={[0, GC + 0.16, 0.03]}>
            <boxGeometry args={[W - 0.34, 0.16, 0.06]} />
            <meshStandardMaterial color="#181A1E" roughness={0.65} />
          </mesh>
          <mesh position={[0, GC + 0.09, 0.015]}>
            <boxGeometry args={[W - 0.56, 0.075, 0.065]} />
            <meshStandardMaterial color="#B5BCC4" metalness={0.65} roughness={0.32} />
          </mesh>

          {/* Indonesian License Plate (Blue Bottom Stripe for EVs!) */}
          <group position={[0, GC + 0.28, -0.012]}>
            <mesh>
              <boxGeometry args={[0.42, 0.11, 0.014]} />
              <meshStandardMaterial color="#F2F2F2" roughness={0.4} />
            </mesh>
            {vehicle.powertrain === "EV" && (
              <mesh position={[0, -0.042, -0.004]}>
                <boxGeometry args={[0.42, 0.025, 0.012]} />
                <meshStandardMaterial color="#00AAD2" roughness={0.3} />
              </mesh>
            )}
          </group>
        </group>

        {/* === HINGED REAR TAILGATE & SIGNATURE TAIL LAMPS (+Z) === */}
        <group
          ref={tailgateRef}
          position={[0, H - 0.08, rearRoofSpoilerZ + 0.04]}
        >
          {/* Tailgate structural panel (visible in cutaway when open!) */}
          <mesh position={[0, -((H - GC) * 0.44), L / 2 - rearRoofSpoilerZ - 0.08]}>
            <boxGeometry args={[W - 0.28, (H - GC) * 0.62, 0.055]} />
            <meshPhysicalMaterial
              color={paintHex}
              roughness={0.18}
              metalness={0.45}
              clearcoat={1}
              transparent={isCutaway}
              opacity={isCutaway ? 0.22 : 1}
              depthWrite={!isCutaway}
            />
          </mesh>

          {/* Full-Width Rear LED Tail Lamp Bar (Parametric Pixel / H-Signature) */}
          <mesh
            position={[
              0,
              -((H - GC) * 0.44),
              L / 2 - rearRoofSpoilerZ - 0.04,
            ]}
          >
            <boxGeometry args={[W - 0.22, 0.11, 0.032]} />
            <meshStandardMaterial color="#14161A" roughness={0.15} metalness={0.3} />
          </mesh>
          <mesh
            position={[
              0,
              -((H - GC) * 0.44),
              L / 2 - rearRoofSpoilerZ - 0.02,
            ]}
          >
            <boxGeometry args={[W - 0.28, 0.045, 0.018]} />
            <meshStandardMaterial
              color="#DC2626"
              emissive="#EF4444"
              emissiveIntensity={1.45}
            />
          </mesh>
          {/* Vertical H-signature rear end-caps */}
          {[-1, 1].map((side) => (
            <mesh
              key={`tl-end-${side}`}
              position={[
                side * (W / 2 - 0.16),
                -((H - GC) * 0.44),
                L / 2 - rearRoofSpoilerZ - 0.02,
              ]}
            >
              <boxGeometry args={[0.045, 0.16, 0.02]} />
              <meshStandardMaterial
                color="#DC2626"
                emissive="#EF4444"
                emissiveIntensity={1.4}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Four Realistic Multi-Spoke Wheels */}
      <RealisticWheel3D
        position={[-W / 2 + 0.12, wheelRadius, -WB / 2]}
        radius={wheelRadius}
        style={profile.bodyStyle}
        isRightSide={false}
      />
      <RealisticWheel3D
        position={[W / 2 - 0.12, wheelRadius, -WB / 2]}
        radius={wheelRadius}
        style={profile.bodyStyle}
        isRightSide={true}
      />
      <RealisticWheel3D
        position={[-W / 2 + 0.12, wheelRadius, WB / 2]}
        radius={wheelRadius}
        style={profile.bodyStyle}
        isRightSide={false}
      />
      <RealisticWheel3D
        position={[W / 2 - 0.12, wheelRadius, WB / 2]}
        radius={wheelRadius}
        style={profile.bodyStyle}
        isRightSide={true}
      />
    </group>
  );
}
