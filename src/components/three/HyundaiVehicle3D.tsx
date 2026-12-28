"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { FamilyOccupantSpec, SeatSlotId } from "@/data/familyOccupants";
import type { Cabin3DProfile, CargoItemSpec, SeatConfiguration, VehicleSpec } from "@/data/vehicles";
import { CargoMesh3D } from "./CargoMesh3D";
import { computeCargoPlacement } from "./cargoPlacement";
import {
  FamilyOccupants3D,
  type OccupantDisplayStyle,
  type SeatRowAnchor,
  type VehicleSeatAnchors,
} from "./FamilyOccupants3D";
import { createInteriorTextureBundle, type InteriorModelKey } from "./InteriorTextures";

interface HyundaiVehicle3DProps {
  vehicle: VehicleSpec;
  /** Passed separately so the caller guarantees the vehicle has a 3D profile. */
  profile: Cabin3DProfile;
  seatConfig: SeatConfiguration;
  selectedCargoIds: string[];
  cargoCatalog: CargoItemSpec[];
  occupants?: FamilyOccupantSpec[];
  occupantDisplayStyle?: OccupantDisplayStyle;
  hiddenHeadSlot?: SeatSlotId | null;
  viewMode: "cutaway" | "exterior";
  inPov?: boolean;
  paintHex: string;
  tailgateOpen: boolean;
  reducedMotion: boolean;
  turntable?: boolean;
  onAnchorsReady?: (anchors: VehicleSeatAnchors) => void;
}

/** Shell materials that would block the X-ray view, so the cutaway leaves them out. */
const CUTAWAY_HIDDEN = new Set(["liner", "trim", "dash_dark"]);
/** Shell materials that stay solid in the X-ray view. */
const CUTAWAY_SOLID = new Set(["carpet"]);

/** X-ray opacity per shell material; anything unlisted uses GHOST_OPACITY. */
const GHOST_OPACITY = 0.3;
const GHOST_OPACITY_BY_NAME: Record<string, number> = {
  paint: 0.2,
  glass: 0.1,
  light_front: 0.7,
  light_rear: 0.7,
};

const TAILGATE_OPEN_ANGLE = -Math.PI * 0.44;
/** Half the backrest thickness: a folded backrest ends flush with the cargo floor. */
const BACKREST_HALF_DEPTH = 0.053;

interface FoldingRow {
  back: THREE.Object3D;
  base: THREE.Object3D;
  backY: number;
  baseY: number;
  rake: number;
  /** 0 = upright, 1 = folded flat. */
  fold: number;
}

interface VehicleRig {
  scene: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  paint: THREE.MeshStandardMaterial[];
  shell: { mesh: THREE.Mesh; name: string; material: THREE.MeshStandardMaterial; opacity: number }[];
  tailgate: THREE.Object3D | null;
  rows: Partial<Record<"row2" | "row3", FoldingRow>>;
  seatAnchors: VehicleSeatAnchors;
}

function measureNodeBox(root: THREE.Object3D, name: string): THREE.Box3 | null {
  const node = root.getObjectByName(name);
  if (!node) return null;
  const box = new THREE.Box3().setFromObject(node);
  return box.isEmpty() ? null : box;
}

/**
 * Computes exact seat cushion anchors directly from Blender GLB nodes (`row1`, `row2_base`, `row3_base`)
 * in the model's coordinate frame (+X right, +Y up, -Z front, meters).
 */
function extractSeatAnchors(
  scene: THREE.Group,
  vehicle: VehicleSpec,
  profile: Cabin3DProfile
): VehicleSeatAnchors {
  scene.updateMatrixWorld(true);
  const L = vehicle.dimensionsMm.length / 1000;
  const W = vehicle.dimensionsMm.width / 1000;
  const floorY = vehicle.dimensionsMm.groundClearance / 1000 + 0.17;
  const cabinW = W - 0.3;

  const row1Box = measureNodeBox(scene, "row1");
  const row2BaseBox = measureNodeBox(scene, "row2_base");
  const row3BaseBox = measureNodeBox(scene, "row3_base");

  const defaultRow1: SeatRowAnchor = {
    z: -L * 0.06,
    seatTopY: floorY + 0.24,
    outerX: cabinW * 0.26,
  };

  const row1: SeatRowAnchor = row1Box
    ? {
        z: THREE.MathUtils.lerp(row1Box.min.z, row1Box.max.z, 0.48),
        seatTopY: row2BaseBox ? row2BaseBox.max.y - 0.02 : row1Box.min.y + 0.22,
        outerX: Math.min(cabinW * 0.29, (row1Box.max.x - row1Box.min.x) * 0.29),
      }
    : defaultRow1;

  const row2: SeatRowAnchor = row2BaseBox
    ? {
        z: (row2BaseBox.min.z + row2BaseBox.max.z) / 2,
        seatTopY: row2BaseBox.max.y - 0.015,
        outerX: Math.min(cabinW * 0.31, (row2BaseBox.max.x - row2BaseBox.min.x) * 0.31),
      }
    : {
        z: profile.rows === 3 ? L * 0.12 : L * 0.14,
        seatTopY: floorY + 0.23,
        outerX: cabinW * 0.3,
      };

  const row3: SeatRowAnchor | undefined =
    profile.rows === 3
      ? row3BaseBox
        ? {
            z: (row3BaseBox.min.z + row3BaseBox.max.z) / 2,
            seatTopY: row3BaseBox.max.y - 0.015,
            outerX: Math.min(cabinW * 0.25, (row3BaseBox.max.x - row3BaseBox.min.x) * 0.26),
          }
        : {
            z: L * 0.3,
            seatTopY: floorY + 0.22,
            outerX: cabinW * 0.24,
          }
      : undefined;

  return { row1, row2, row3 };
}

/**
 * Prepares one independent instance of a Blender-built model (see /blender).
 * Node names are the contract: `body`, `tailgate`, `row1`, `row2_back`, `row2_base`, `row3_back`, `row3_base`.
 */
function createRig(source: THREE.Group, vehicle: VehicleSpec, profile: Cabin3DProfile): VehicleRig {
  const scene = source.clone(true);
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const shell: VehicleRig["shell"] = [];

  for (const part of ["body", "tailgate"]) {
    scene.getObjectByName(part)?.traverse((o) => {
      o.userData.isShell = true;
    });
  }

  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const original = o.material as THREE.MeshStandardMaterial;
    const isShell = o.userData.isShell === true;
    const key = `${isShell ? "shell" : "cabin"}:${original.name}`;
    let material = cache.get(key);
    if (!material) {
      material = original.clone();
      cache.set(key, material);
    }
    o.material = material;
    o.receiveShadow = true;
    if (isShell) shell.push({ mesh: o, name: original.name, material, opacity: original.opacity });
    else o.castShadow = true;
  });

  const rows: VehicleRig["rows"] = {};
  for (const id of ["row2", "row3"] as const) {
    const back = scene.getObjectByName(`${id}_back`);
    const base = scene.getObjectByName(`${id}_base`);
    if (back && base) {
      rows[id] = { back, base, backY: back.position.y, baseY: base.position.y, rake: back.rotation.x, fold: 0 };
    }
  }

  // When a vector-accurate Blender interior GLB is mounted, hide the coarse placeholder cockpit node
  // so there is zero overlap or z-fighting while keeping the original car GLB 100% untouched.
  if (profile.interiorModelUrl) {
    const coarseCockpit = scene.getObjectByName("cabin_cockpit");
    if (coarseCockpit) {
      coarseCockpit.visible = false;
    }
  }

  const seatAnchors = extractSeatAnchors(scene, vehicle, profile);
  const materials = [...cache.values()];
  return {
    scene,
    materials,
    paint: materials.filter((m) => m.name === "paint"),
    shell,
    tailgate: scene.getObjectByName("tailgate") ?? null,
    rows,
    seatAnchors,
  };
}

function poseRow(row: FoldingRow) {
  const { back, base, fold } = row;
  back.rotation.x = THREE.MathUtils.lerp(row.rake, -Math.PI / 2, fold);
  back.position.y = row.backY - (row.backY - row.baseY + BACKREST_HALF_DEPTH) * fold;
  base.scale.y = 1 - 0.7 * fold;
  base.position.y = row.baseY - 0.13 * fold;
}

/** Soft contact shadow under the car: a rounded-box falloff, computed once per vehicle. */
function GroundShadow({ length, width }: { length: number; width: number }) {
  const margin = 0.45;
  const planeW = width + margin * 2;
  const planeL = length + margin * 2;

  const texture = useMemo(() => {
    const cols = 64;
    const rows = 128;
    const radius = 0.45;
    const data = new Uint8Array(cols * rows * 4);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = Math.abs(((i + 0.5) / cols - 0.5) * planeW) - width / 2 + radius;
        const z = Math.abs(((j + 0.5) / rows - 0.5) * planeL) - length / 2 + radius;
        const distance = Math.hypot(Math.max(x, 0), Math.max(z, 0)) + Math.min(Math.max(x, z), 0) - radius;
        data[(j * cols + i) * 4 + 3] = 185 * (1 - THREE.MathUtils.smoothstep(distance, -0.4, margin - 0.05));
      }
    }
    const map = new THREE.DataTexture(data, cols, rows);
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  }, [length, width, planeW, planeL]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[planeW, planeL]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

/** Model-specific Blender cockpit interior with runtime Retina UI & PBR leather CanvasTextures (0 GLB images, CSP-safe). */
function DetailedInterior3D({
  url,
  modelId,
  isCutaway,
}: {
  url: string;
  modelId: InteriorModelKey;
  isCutaway: boolean;
}) {
  const { scene: source } = useGLTF(url, false, false);
  const textures = useMemo(() => createInteriorTextureBundle(modelId), [modelId]);

  const { scene, materials } = useMemo(() => {
    const cloned = source.clone(true);
    const cache = new Map<string, THREE.MeshStandardMaterial>();
    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const orig = obj.material as THREE.MeshStandardMaterial;
      const hasVertexAo = obj.geometry.hasAttribute("color");
      const cacheKey = `${orig.name}:${hasVertexAo ? "ao" : "noao"}`;
      let mat = cache.get(cacheKey);
      if (!mat) {
        mat = orig.clone();
        const name = orig.name;

        // Enable real raytraced Blender Cycles baked Vertex Ambient Occlusion (`COLOR_0`)!
        if (hasVertexAo) {
          mat.vertexColors = true;
        }

        if (name === "ui_dual_screen") {
          mat.color.set("#FFFFFF");
          mat.map = textures.dualScreen;
          mat.emissive.set("#FFFFFF");
          mat.emissiveMap = textures.dualScreen;
          mat.emissiveIntensity = modelId === "ioniq5" ? 0.82 : 0.98;
          mat.roughness = 0.12;
          mat.metalness = 0.04;
        } else if (name === "ui_climate_panel") {
          mat.color.set("#FFFFFF");
          mat.map = textures.climatePanel;
          mat.emissive.set("#FFFFFF");
          mat.emissiveMap = textures.climatePanel;
          mat.emissiveIntensity = 0.65;
          mat.roughness = 0.15;
          mat.metalness = 0.08;
        } else if (name === "ui_sw_left") {
          mat.color.set("#FFFFFF");
          mat.map = textures.swLeft;
          mat.emissive.set("#FFFFFF");
          mat.emissiveMap = textures.swLeft;
          mat.emissiveIntensity = 0.34;
          mat.roughness = 0.22;
        } else if (name === "ui_sw_right") {
          mat.color.set("#FFFFFF");
          mat.map = textures.swRight;
          mat.emissive.set("#FFFFFF");
          mat.emissiveMap = textures.swRight;
          mat.emissiveIntensity = 0.34;
          mat.roughness = 0.22;
        } else if (name === "ui_qi_usb_panel") {
          mat.color.set("#FFFFFF");
          mat.map = textures.qiUsbPanel;
          mat.emissive.set("#FFFFFF");
          mat.emissiveMap = textures.qiUsbPanel;
          mat.emissiveIntensity = 0.45;
          mat.roughness = 0.32;
        } else if (name === "ui_v2l_outlet") {
          mat.color.set("#FFFFFF");
          mat.map = textures.v2lOutlet;
          mat.emissive.set("#FFFFFF");
          mat.emissiveMap = textures.v2lOutlet;
          mat.emissiveIntensity = 0.22;
          mat.roughness = 0.38;
        } else if (name === "ui_vision_roof") {
          mat.color.set("#FFFFFF");
          mat.map = textures.visionRoofSky;
          mat.emissive.set("#FFFFFF");
          mat.emissiveMap = textures.visionRoofSky;
          mat.emissiveIntensity = 0.92;
          mat.roughness = 0.05;
          mat.metalness = 0.06;
        } else if (name === "mat_leather_charcoal" || name === "mat_leather_dark_mid" || name === "mat_leather_cloud") {
          mat.bumpMap = textures.leatherBump;
          mat.bumpScale = 0.0026;
        } else if (name === "mat_leather_wheel") {
          mat.bumpMap = textures.perforatedBump;
          mat.bumpScale = 0.0028;
        } else if (name === "mat_pixel_trim") {
          mat.color.set("#FFFFFF");
          mat.map = textures.pixelTrim;
          mat.roughness = 0.42;
          mat.metalness = 0.35;
        } else if (name === "mat_pedal_metal") {
          mat.color.set("#FFFFFF");
          mat.map = textures.pedalStripe;
          mat.roughness = 0.26;
          mat.metalness = 0.85;
        }

        mat.needsUpdate = true;
        cache.set(cacheKey, mat);
      }
      obj.material = mat;
      obj.castShadow = true;
      obj.receiveShadow = true;
    });
    return { scene: cloned, materials: [...cache.values()] };
  }, [source, textures, modelId]);

  useEffect(() => {
    return () => {
      materials.forEach((m) => m.dispose());
      textures.dispose();
    };
  }, [materials, textures]);

  useEffect(() => {
    const overhead = scene.getObjectByName("overhead_cutaway_hide");
    if (overhead) {
      overhead.visible = !isCutaway;
    }
  }, [scene, isCutaway]);

  return <primitive object={scene} />;
}

export function HyundaiVehicle3D({
  vehicle,
  profile,
  seatConfig,
  selectedCargoIds,
  cargoCatalog,
  occupants = [],
  occupantDisplayStyle = "realistic",
  hiddenHeadSlot = null,
  viewMode,
  inPov = false,
  paintHex,
  tailgateOpen,
  reducedMotion,
  turntable = false,
  onAnchorsReady,
}: HyundaiVehicle3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  // Models are plain quantised GLB files, so no Draco or Meshopt decoder is requested.
  const { scene: source } = useGLTF(profile.modelUrl, false, false);
  const rig = useMemo(() => createRig(source, vehicle, profile), [source, vehicle, profile]);
  const isCutaway = viewMode === "cutaway";
  const interiorModelKey: InteriorModelKey =
    vehicle.id === "ioniq5"
      ? "ioniq5"
      : vehicle.id === "stargazer-cartenz"
        ? "stargazer-cartenz"
        : "neira-ev";

  useEffect(() => {
    onAnchorsReady?.(rig.seatAnchors);
  }, [rig.seatAnchors, onAnchorsReady]);

  useEffect(() => () => rig.materials.forEach((m) => m.dispose()), [rig]);

  useEffect(() => {
    for (const m of rig.paint) m.color.set(paintHex);
  }, [rig, paintHex]);

  useEffect(() => {
    for (const { mesh, name, material, opacity } of rig.shell) {
      const ghost = isCutaway && !CUTAWAY_SOLID.has(name);
      mesh.visible = !(isCutaway && CUTAWAY_HIDDEN.has(name));
      mesh.castShadow = !isCutaway && name !== "glass";
      if (inPov && name === "glass") {
        // Keep windshield & side windows crystal clear from inside Driver/Passenger POV
        material.opacity = 0.14;
      } else {
        material.opacity = ghost ? (GHOST_OPACITY_BY_NAME[name] ?? GHOST_OPACITY) : opacity;
      }
      material.transparent = material.opacity < 1;
      material.depthWrite = !material.transparent;
      material.needsUpdate = true;
    }
  }, [rig, isCutaway, inPov]);

  const folded = {
    row2: seatConfig === "row2-3-folded",
    row3: seatConfig !== "all-up",
  };

  useFrame((_, delta) => {
    const ease = (from: number, to: number, speed: number) =>
      reducedMotion ? to : THREE.MathUtils.lerp(from, to, Math.min(1, delta * speed));

    if (turntable && rootRef.current && !reducedMotion) {
      rootRef.current.rotation.y += delta * 0.2;
    }
    if (rig.tailgate) {
      rig.tailgate.rotation.x = ease(rig.tailgate.rotation.x, tailgateOpen ? TAILGATE_OPEN_ANGLE : 0, 6.5);
    }
    for (const id of ["row2", "row3"] as const) {
      const row = rig.rows[id];
      if (!row) continue;
      row.fold = ease(row.fold, folded[id] ? 1 : 0, 7.5);
      poseRow(row);
    }
  });

  const { placed } = useMemo(
    () => computeCargoPlacement(vehicle, seatConfig, selectedCargoIds, cargoCatalog),
    [vehicle, seatConfig, selectedCargoIds, cargoCatalog]
  );

  const L = vehicle.dimensionsMm.length / 1000;
  const floorY = vehicle.dimensionsMm.groundClearance / 1000 + 0.17;
  const [bayW, bayH, bayD] = profile.bayMmByConfig[seatConfig].map((mm) => mm / 1000);
  const bayCenterZ = L / 2 - 0.28 - bayD / 2;

  return (
    <group ref={rootRef}>
      <primitive object={rig.scene} />

      {/* Vector-accurate model-specific Blender cockpit interior */}
      {profile.interiorModelUrl && (
        <DetailedInterior3D
          url={profile.interiorModelUrl}
          modelId={interiorModelKey}
          isCutaway={isCutaway}
        />
      )}

      <GroundShadow length={L} width={vehicle.dimensionsMm.width / 1000} />

      {/* Blender-built Seated Family Occupants anchored to real Blender seat nodes */}
      {occupants.length > 0 && (
        <FamilyOccupants3D
          occupants={occupants}
          anchors={rig.seatAnchors}
          hasRow3={profile.rows === 3 && !folded.row3}
          flatFloor={profile.flatFloor}
          reducedMotion={reducedMotion}
          displayStyle={occupantDisplayStyle}
          hiddenHeadSlot={hiddenHeadSlot}
        />
      )}

      {/* Cargo bay envelope (cutaway) */}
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

      {/* Front trunk highlight (EVs in cutaway) */}
      {vehicle.cargoLiters.frunk > 0 && isCutaway && (
        <mesh position={[0, floorY + 0.3, -L * 0.385]}>
          <boxGeometry args={[0.64, 0.2, 0.32]} />
          <meshStandardMaterial color="#00AAD2" transparent opacity={0.4} />
        </mesh>
      )}

      {placed.map((p) => (
        <CargoMesh3D key={`${p.item.id}-${p.instanceIndex}`} placed={p} />
      ))}
    </group>
  );
}
