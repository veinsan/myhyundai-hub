"use client";

import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
  Sky,
  SoftShadows,
  useProgress,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { FamilyOccupantSpec, SeatSlotId } from "@/data/familyOccupants";
import type { CargoItemSpec, SeatConfiguration, VehicleSpec } from "@/data/vehicles";
import type { OccupantDisplayStyle, VehicleSeatAnchors } from "./FamilyOccupants3D";
import { HyundaiVehicle3D } from "./HyundaiVehicle3D";
import {
  AtmosphericParticles,
  type EnvironmentPresetId,
  IrlPostProcessing,
  VolumetricLightShafts,
} from "./IrlPostEffects";

export type CameraPreset =
  | "cutaway-34"
  | "rear-trunk"
  | "top-plan"
  | "side-profile"
  | "pov-driver"
  | "pov-front-passenger"
  | "pov-row2"
  | "pov-row3";

export function isInteriorPovPreset(preset: CameraPreset): boolean {
  return preset.startsWith("pov-");
}

function povHiddenHeadSlot(preset: CameraPreset): SeatSlotId | null {
  switch (preset) {
    case "pov-driver":
      return "row1-driver";
    case "pov-front-passenger":
      return "row1-front";
    case "pov-row2":
      return "row2-center";
    case "pov-row3":
      return "row3-left";
    default:
      return null;
  }
}

const EXTERIOR_CAMERA_PRESETS: Record<
  "cutaway-34" | "rear-trunk" | "top-plan" | "side-profile",
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  "cutaway-34": { pos: [4.6, 2.15, -4.45], target: [0, 0.74, 0.05] },
  "rear-trunk": { pos: [0.75, 1.95, 6.1], target: [0, 0.95, 0.8] },
  "top-plan": { pos: [0.01, 8.6, 0.35], target: [0, 0.4, 0.1] },
  "side-profile": { pos: [7.6, 1.3, 0.05], target: [0, 0.82, 0.05] },
};

/** Presets are framed for this canvas ratio; narrower canvases pull the camera back. */
const PRESET_ASPECT = 1.36;

/**
 * Detects mobile devices and integrated / weak GPUs (e.g., Intel UHD, SwiftShader, mobile Mali/Adreno)
 * while permitting modern Intel Arc GPUs and discrete GPUs to run full IRL Ultra FX.
 */
export function detectLowPowerGpu(): boolean {
  if (typeof window === "undefined") return true;

  const isMobileViewport = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
  if (isMobileViewport) return true;

  if (typeof navigator !== "undefined" && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) {
    return true;
  }

  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "").toLowerCase();
      // Intel Arc Meteor Lake / Alchemist has strong shader throughput; keep UHD/HD/Iris/mobile light
      if (renderer.includes("arc")) {
        return false;
      }
      const weakPatterns = [
        "uhd",
        "iris",
        "hd graphics",
        "swiftshader",
        "llvmpipe",
        "software",
        "mali",
        "adreno",
        "powervr",
      ];
      if (weakPatterns.some((p) => renderer.includes(p))) {
        return true;
      }
    }
  } catch {
    return true;
  }

  return false;
}

function resolveCameraFraming(
  preset: CameraPreset,
  anchors: VehicleSeatAnchors | null,
  pullBack: number
): { pos: THREE.Vector3; target: THREE.Vector3; fov: number } {
  if (!isInteriorPovPreset(preset)) {
    const cfg = EXTERIOR_CAMERA_PRESETS[preset as keyof typeof EXTERIOR_CAMERA_PRESETS];
    const target = new THREE.Vector3(...cfg.target);
    const pos = new THREE.Vector3(...cfg.pos)
      .sub(target)
      .multiplyScalar(pullBack)
      .add(target);
    return { pos, target, fov: 34 };
  }

  // Fallback seat coordinates if GLB anchors are still loading
  const r1 = anchors?.row1 ?? { z: -0.25, seatTopY: 0.62, outerX: 0.42 };
  const r2 = anchors?.row2 ?? { z: 0.56, seatTopY: 0.61, outerX: 0.46 };
  const r3 = anchors?.row3 ?? { z: 1.38, seatTopY: 0.59, outerX: 0.36 };

  switch (preset) {
    case "pov-driver":
      return {
        // Eye level of Indonesian RHD driver (+X right side), looking forward through windshield over steering wheel
        pos: new THREE.Vector3(r1.outerX, r1.seatTopY + 0.67, r1.z + 0.05),
        target: new THREE.Vector3(r1.outerX * 0.48, r1.seatTopY + 0.55, r1.z - 2.3),
        fov: 62,
      };
    case "pov-front-passenger":
      return {
        // Eye level of Front Left passenger (Istri / Spouse), looking forward & slightly across panoramic screen
        pos: new THREE.Vector3(-r1.outerX, r1.seatTopY + 0.63, r1.z + 0.05),
        target: new THREE.Vector3(-r1.outerX * 0.25, r1.seatTopY + 0.54, r1.z - 2.2),
        fov: 62,
      };
    case "pov-row2":
      return {
        // Seated Row 2 perspective checking knee room behind Row 1 and flat floor
        pos: new THREE.Vector3(0, r2.seatTopY + 0.62, r2.z + 0.06),
        target: new THREE.Vector3(0, r2.seatTopY + 0.46, r1.z - 1.25),
        fov: 64,
      };
    case "pov-row3":
    default:
      return {
        // Seated Row 3 perspective checking 3rd-row legroom and forward sightlines
        pos: new THREE.Vector3(-r3.outerX * 0.55, r3.seatTopY + 0.59, r3.z + 0.05),
        target: new THREE.Vector3(0, r2.seatTopY + 0.5, r2.z - 1.35),
        fov: 65,
      };
  }
}

function CameraRig({
  preset,
  anchors,
  reducedMotion,
  controlsRef,
}: {
  preset: CameraPreset;
  anchors: VehicleSeatAnchors | null;
  reducedMotion: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const pullBack = useThree(({ size }) => Math.max(1, PRESET_ASPECT / (size.width / size.height)));
  const desiredPos = useRef(new THREE.Vector3(...EXTERIOR_CAMERA_PRESETS["cutaway-34"].pos));
  const desiredTarget = useRef(new THREE.Vector3(...EXTERIOR_CAMERA_PRESETS["cutaway-34"].target));
  const desiredFov = useRef(34);
  const transitioning = useRef(false);

  useEffect(() => {
    const framing = resolveCameraFraming(preset, anchors, pullBack);
    desiredPos.current.copy(framing.pos);
    desiredTarget.current.copy(framing.target);
    desiredFov.current = framing.fov;

    if (reducedMotion) {
      camera.position.copy(desiredPos.current);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = desiredFov.current;
        camera.updateProjectionMatrix();
      }
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
      }
      transitioning.current = false;
    } else {
      transitioning.current = true;
    }
  }, [preset, anchors, reducedMotion, camera, controlsRef, pullBack]);

  useFrame((_, delta) => {
    if (!transitioning.current) return;
    const step = Math.min(1, delta * 5.6);
    camera.position.lerp(desiredPos.current, step);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov.current, step);
      camera.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.03) {
      transitioning.current = false;
    }
  });

  return null;
}

/** Keeps the page usable when a model file cannot be fetched or parsed. */
class ModelErrorBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export interface VehicleStageCanvasProps {
  vehicle: VehicleSpec;
  seatConfig: SeatConfiguration;
  selectedCargoIds: string[];
  cargoCatalog: CargoItemSpec[];
  occupants?: FamilyOccupantSpec[];
  occupantDisplayStyle?: OccupantDisplayStyle;
  viewMode: "cutaway" | "exterior";
  paintHex: string;
  tailgateOpen: boolean;
  cameraPreset: CameraPreset;
  envPreset?: EnvironmentPresetId;
  /** "auto" disables heavy N8AO/reflection/volumetric/motion-blur on mobile & weak GPUs. */
  ultraFx?: boolean | "auto";
  turntable?: boolean;
  heightClassName?: string;
}

export function VehicleStageCanvas({
  vehicle,
  seatConfig,
  selectedCargoIds,
  cargoCatalog,
  occupants = [],
  occupantDisplayStyle = "realistic",
  viewMode,
  paintHex,
  tailgateOpen,
  cameraPreset,
  envPreset = "showroom",
  ultraFx = "auto",
  turntable = false,
  heightClassName = "h-[460px] sm:h-[540px]",
}: VehicleStageCanvasProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lowPowerGpu, setLowPowerGpu] = useState(true);
  const [failedVehicleId, setFailedVehicleId] = useState<string | null>(null);
  const [seatAnchors, setSeatAnchors] = useState<VehicleSeatAnchors | null>(null);
  const loading = useProgress((state) => state.active);
  const failed = failedVehicleId === vehicle.id;

  const handleAnchorsReady = useCallback((anchors: VehicleSeatAnchors) => {
    setSeatAnchors(anchors);
  }, []);

  useEffect(() => {
    setLowPowerGpu(detectLowPowerGpu());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const effectiveUltraFx = ultraFx === "auto" ? !lowPowerGpu : ultraFx;
  const inPov = isInteriorPovPreset(cameraPreset);
  const effectiveViewMode = inPov ? "exterior" : viewMode;
  const hiddenHeadSlot = povHiddenHeadSlot(cameraPreset);

  const isShowroom = envPreset === "showroom";
  const isGolden = envPreset === "golden-hour";

  const bgColor = isShowroom
    ? effectiveUltraFx
      ? "#1B1E24"
      : "#ECEAE6"
    : isGolden
      ? "#D7B99D"
      : "#CAD8E6";
  const floorColor = isShowroom
    ? effectiveUltraFx
      ? "#22262E"
      : "#F6F3F2"
    : isGolden
      ? "#5E5751"
      : "#6F747C";
  const sunPosition: [number, number, number] = isGolden
    ? [18, 3.2, -16]
    : isShowroom
      ? [6, 10, -5]
      : [10, 14, -8];

  const povLabel =
    cameraPreset === "pov-driver"
      ? "Driver POV (RHD Right Seat)"
      : cameraPreset === "pov-front-passenger"
        ? "Front Passenger POV (Left Seat)"
        : cameraPreset === "pov-row2"
          ? "Row 2 Passenger POV"
          : cameraPreset === "pov-row3"
            ? "Row 3 Passenger POV"
            : null;

  return (
    <div
      className={`relative w-full overflow-hidden border border-[#D8D8D8] ${heightClassName}`}
      style={{
        backgroundColor: bgColor,
        cursor: isDragging ? "grabbing" : "grab",
      }}
      onPointerDown={() => setIsDragging(true)}
      onPointerUp={() => setIsDragging(false)}
      onPointerLeave={() => setIsDragging(false)}
    >
      <Canvas
        shadows={effectiveUltraFx ? "percentage" : true}
        dpr={effectiveUltraFx ? [1, 1.75] : [1, 1.25]}
        camera={{
          position: EXTERIOR_CAMERA_PRESETS["cutaway-34"].pos,
          fov: 34,
          near: 0.06,
          far: 120,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isShowroom && effectiveUltraFx ? 1.12 : 1.06,
          powerPreference: effectiveUltraFx ? "high-performance" : "default",
        }}
      >
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[bgColor, 16, 34]} />

        {effectiveUltraFx && <SoftShadows size={22} samples={12} focus={0.45} />}

        {!isShowroom && (
          <Sky
            distance={450000}
            sunPosition={sunPosition}
            inclination={isGolden ? 0.495 : 0.6}
            azimuth={0.25}
            mieCoefficient={isGolden ? 0.012 : 0.004}
            mieDirectionalG={isGolden ? 0.88 : 0.78}
            rayleigh={isGolden ? 2.6 : 1.1}
            turbidity={isGolden ? 8.5 : 3.2}
          />
        )}

        {/* 100% Offline Procedural HDRI Reflections (CSP connect-src 'self' compliant) */}
        <Environment resolution={effectiveUltraFx ? 256 : 128} frames={1}>
          <Lightformer
            form="rect"
            intensity={isShowroom ? 2.8 : isGolden ? 2.4 : 2.6}
            position={[0, 7.5, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[11, 4.2, 1]}
            color={isGolden ? "#FFE2BE" : "#FFFFFF"}
          />
          <Lightformer
            form="rect"
            intensity={isShowroom ? 2.2 : 1.7}
            position={[-7.5, 2.2, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[12, 1.4, 1]}
            color={isGolden ? "#FFD5A6" : "#F5F8FC"}
          />
          <Lightformer
            form="rect"
            intensity={isShowroom ? 2.2 : 1.7}
            position={[7.5, 2.2, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[12, 1.4, 1]}
            color={isGolden ? "#FFE9CC" : "#FFFDF9"}
          />
          <Lightformer
            form="ring"
            intensity={isGolden ? 3.8 : 1.8}
            position={isGolden ? [7, 2.5, -7] : [0, 3.2, -8]}
            scale={3.2}
            color={isGolden ? "#FFB56B" : "#E8F4FA"}
          />
          <Lightformer
            form="rect"
            intensity={1.3}
            position={[0, 3, 8.5]}
            rotation={[0, Math.PI, 0]}
            scale={[8, 2.2, 1]}
            color="#F6F3F2"
          />
        </Environment>

        <ambientLight intensity={inPov ? 0.65 : effectiveUltraFx && isShowroom ? 0.34 : 0.44} />
        <hemisphereLight
          args={[
            isGolden ? "#FFDAB0" : "#E8F2FC",
            effectiveUltraFx && isShowroom ? "#181B22" : "#CFCAC4",
            inPov ? 0.8 : effectiveUltraFx && isShowroom ? 0.45 : 0.6,
          ]}
        />
        {/* Soft cabin dome light when sitting inside Driver/Passenger POV */}
        {inPov && <pointLight position={[0, 1.45, 0.2]} intensity={0.75} distance={4} color="#FFFBF4" />}

        <directionalLight
          position={isGolden ? [8, 4.5, -7] : [5.5, 9, -4.5]}
          intensity={isGolden ? 2.15 : 1.65}
          color={isGolden ? "#FFD7A8" : "#FFFFFF"}
          castShadow
          shadow-mapSize={effectiveUltraFx ? [2048, 2048] : [1024, 1024]}
          shadow-camera-near={1}
          shadow-camera-far={26}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-5, 5, 5]} intensity={0.55} color="#DCEEF8" />

        {effectiveUltraFx ? (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
              <planeGeometry args={[48, 48]} />
              <MeshReflectorMaterial
                mirror={isShowroom ? 0.6 : 0.38}
                blur={[280, 90]}
                resolution={384}
                mixBlur={0.85}
                mixStrength={isShowroom ? 1.75 : 1.0}
                roughness={isShowroom ? 0.24 : 0.42}
                depthScale={0.8}
                minDepthThreshold={0.45}
                maxDepthThreshold={1.35}
                color={floorColor}
                metalness={isShowroom ? 0.42 : 0.18}
              />
            </mesh>
            <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[3.28, 3.34, 64]} />
              <meshStandardMaterial
                color={isShowroom ? "#00AAD2" : "#D8D8D8"}
                emissive={isShowroom ? "#00AAD2" : "#000000"}
                emissiveIntensity={isShowroom ? 0.4 : 0}
                roughness={0.35}
              />
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[0, -0.025, 0]} receiveShadow>
              <cylinderGeometry args={[3.35, 3.45, 0.05, 64]} />
              <meshStandardMaterial color={floorColor} roughness={0.62} metalness={0.08} />
            </mesh>
            <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[3.3, 3.35, 64]} />
              <meshStandardMaterial color="#B7B7B7" roughness={0.5} />
            </mesh>
          </>
        )}

        {effectiveViewMode === "cutaway" && (
          <gridHelper
            args={[
              6.4,
              16,
              effectiveUltraFx && isShowroom ? "#3B4454" : "#B7B7B7",
              effectiveUltraFx && isShowroom ? "#29303D" : "#DFDBD6",
            ]}
            position={[0, 0.004, 0]}
          />
        )}

        <VolumetricLightShafts envPreset={envPreset} visible={effectiveUltraFx && !inPov} />
        <AtmosphericParticles
          envPreset={envPreset}
          visible={effectiveUltraFx && !inPov}
          reducedMotion={reducedMotion}
        />

        {vehicle.cabin3D && (
          <ModelErrorBoundary key={vehicle.id} onError={() => setFailedVehicleId(vehicle.id)}>
            <Suspense fallback={null}>
              <HyundaiVehicle3D
                vehicle={vehicle}
                profile={vehicle.cabin3D}
                seatConfig={seatConfig}
                selectedCargoIds={selectedCargoIds}
                cargoCatalog={cargoCatalog}
                occupants={occupants}
                occupantDisplayStyle={occupantDisplayStyle}
                hiddenHeadSlot={hiddenHeadSlot}
                viewMode={effectiveViewMode}
                paintHex={paintHex}
                tailgateOpen={tailgateOpen}
                reducedMotion={reducedMotion}
                turntable={turntable && !inPov}
                onAnchorsReady={handleAnchorsReady}
              />
            </Suspense>
          </ModelErrorBoundary>
        )}

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.075}
          minDistance={inPov ? 0.15 : 2.8}
          maxDistance={inPov ? 2.6 : 14}
          minPolarAngle={0.14}
          maxPolarAngle={Math.PI / 2 - 0.04}
        />

        <CameraRig
          preset={cameraPreset}
          anchors={seatAnchors}
          reducedMotion={reducedMotion}
          controlsRef={controlsRef}
        />

        <IrlPostProcessing
          enableUltraFx={effectiveUltraFx}
          enableMotionBlur={effectiveUltraFx && !reducedMotion && !inPov}
        />
      </Canvas>

      {(loading || failed) && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border border-[#D8D8D8] bg-[#FFFFFF] px-4 py-2 text-sm text-[#333333]"
        >
          {failed
            ? "The 3D model could not be loaded. Refresh the page to try again."
            : "Loading 3D model..."}
        </div>
      )}

      {/* Top-Left Interior POV Indicator Banner */}
      {povLabel && (
        <div className="pointer-events-none absolute left-3 top-3 border border-[#002C5F] bg-[#002C5F] px-3.5 py-1.5 text-xs font-semibold text-white">
          {povLabel} &middot; Drag to look around cabin
        </div>
      )}

      {/* Bottom architectural HUD scale caption */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 border border-[#D8D8D8] bg-[#FFFFFF]/95 px-3.5 py-2 text-xs text-[#333333]">
        <span className="font-semibold text-[#002C5F]">{vehicle.name}</span>
        <span className="tabular-nums">
          L {vehicle.dimensionsMm.length} x W {vehicle.dimensionsMm.width} x H {vehicle.dimensionsMm.height} mm
        </span>
        {occupants.length > 0 && (
          <span className="font-semibold tabular-nums text-[#002C5F]">
            {occupants.length} Occupants ({occupantDisplayStyle === "silhouette" ? "Silhouette" : "Realistic"})
          </span>
        )}
      </div>
    </div>
  );
}
