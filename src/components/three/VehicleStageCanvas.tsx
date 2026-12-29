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
import {
  CabinCausticsOverlay,
  CabinVolumetricSunbeams,
  InteriorPlanarMirror,
} from "./CabinAtmosphereFx";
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

/** Seated eye-point camera positions (meters, Three.js +X right / +Y up / -Z front). */
function resolvePovEyePosition(
  preset: CameraPreset,
  anchors: VehicleSeatAnchors | null
): { eyePos: THREE.Vector3; defaultYaw: number; defaultPitch: number; fov: number } {
  const r1 = anchors?.row1 ?? { z: -0.10, seatTopY: 0.65, outerX: 0.36 };
  const r2 = anchors?.row2 ?? { z: 0.56, seatTopY: 0.63, outerX: 0.44 };
  const r3 = anchors?.row3 ?? { z: 1.38, seatTopY: 0.61, outerX: 0.35 };
  // Align seated front eyes cleanly with the steering wheel axis & real headrest position
  const frontEyeX = Math.min(r1.outerX, 0.36);
  const frontEyeY = r1.seatTopY + 0.64;

  switch (preset) {
    case "pov-driver":
      return {
        // Indonesian RHD driver (+X right side): eye level looking straight over steering wheel & dual 12.3" display
        eyePos: new THREE.Vector3(frontEyeX, frontEyeY, r1.z + 0.14),
        defaultYaw: 0.06,
        defaultPitch: -0.10,
        fov: 58,
      };
    case "pov-front-passenger":
      return {
        // Front left passenger (-X left side): eye level facing forward & slightly across panoramic display
        eyePos: new THREE.Vector3(-frontEyeX, frontEyeY - 0.03, r1.z + 0.14),
        defaultYaw: -0.08,
        defaultPitch: -0.09,
        fov: 58,
      };
    case "pov-row2":
      return {
        // Row 2 seated passenger checking full panoramic cockpit, door ambient lighting, and roof rear AC / sunroof
        eyePos: new THREE.Vector3(0, r2.seatTopY + 0.63, r2.z - 0.08),
        defaultYaw: 0,
        defaultPitch: -0.10,
        fov: 62,
      };
    case "pov-row3":
    default:
      return {
        // Row 3 seated passenger checking full 3-row visibility and forward legroom
        eyePos: new THREE.Vector3(-r3.outerX * 0.52, r3.seatTopY + 0.59, r3.z - 0.04),
        defaultYaw: -0.04,
        defaultPitch: -0.07,
        fov: 62,
      };
  }
}

const MAX_EYE_YAW_RAD = THREE.MathUtils.degToRad(95); // Natural seated eye/head turn left & right inside cabin
const MIN_EYE_PITCH_RAD = THREE.MathUtils.degToRad(-24); // Glance down at Universal Island Qi / V2L / pedals
const MAX_EYE_PITCH_RAD = THREE.MathUtils.degToRad(42); // Glance up at single-pane panoramic Vision Roof & SOS console

/**
 * Locked Eye-Only POV Camera Controller.
 * Keeps camera position 100% locked inside the selected seat (zero zoom, zero pan, zero escaping the cabin)
 * and rotates strictly like human eyes/head turning left and right.
 */
function EyeLookPovController({
  preset,
  anchors,
  reducedMotion,
  targetYawRef,
  targetPitchRef,
  onYawDegreesChange,
}: {
  preset: CameraPreset;
  anchors: VehicleSeatAnchors | null;
  reducedMotion: boolean;
  targetYawRef: React.MutableRefObject<number>;
  targetPitchRef: React.MutableRefObject<number>;
  onYawDegreesChange: (deg: number) => void;
}) {
  const { camera, gl } = useThree();
  const currentYaw = useRef(0);
  const currentPitch = useRef(-0.08);
  const eyePosRef = useRef(new THREE.Vector3(0.35, 1.25, -0.2));
  const lastReportedDeg = useRef<number>(999);

  // Snap eye position & reset gaze forward whenever POV seat or vehicle anchors change
  useEffect(() => {
    const { eyePos, defaultYaw, defaultPitch, fov } = resolvePovEyePosition(preset, anchors);
    eyePosRef.current.copy(eyePos);
    targetYawRef.current = defaultYaw;
    targetPitchRef.current = defaultPitch;
    currentYaw.current = defaultYaw;
    currentPitch.current = defaultPitch;

    camera.position.copy(eyePos);
    camera.rotation.order = "YXZ";
    camera.rotation.set(defaultPitch, defaultYaw, 0, "YXZ");
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const deg = Math.round(THREE.MathUtils.radToDeg(defaultYaw));
    lastReportedDeg.current = deg;
    onYawDegreesChange(deg);
  }, [preset, anchors, camera, targetYawRef, targetPitchRef, onYawDegreesChange]);

  // Pointer drag (horizontal left/right gaze + subtle clamped vertical) & keyboard arrow keys; wheel zoom blocked
  useEffect(() => {
    const dom = gl.domElement;
    let dragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      dom.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;

      // Primary horizontal eye turn left/right (clamped strictly inside cabin)
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current + dx * 0.0044,
        -MAX_EYE_YAW_RAD,
        MAX_EYE_YAW_RAD
      );
      // Smooth vertical glance (clamped inside cabin to inspect Vision Roof up or Qi/V2L console down)
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current + dy * 0.0024,
        MIN_EYE_PITCH_RAD,
        MAX_EYE_PITCH_RAD
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      if (dom.hasPointerCapture(e.pointerId)) {
        dom.releasePointerCapture(e.pointerId);
      }
    };

    const onWheel = (e: WheelEvent) => {
      // Prevent wheel zoom so camera never leaves the seat or clips through windshield/roof
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        targetYawRef.current = THREE.MathUtils.clamp(
          targetYawRef.current + THREE.MathUtils.degToRad(14),
          -MAX_EYE_YAW_RAD,
          MAX_EYE_YAW_RAD
        );
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        targetYawRef.current = THREE.MathUtils.clamp(
          targetYawRef.current - THREE.MathUtils.degToRad(14),
          -MAX_EYE_YAW_RAD,
          MAX_EYE_YAW_RAD
        );
      } else if (e.key === "r" || e.key === "R") {
        targetYawRef.current = 0;
        targetPitchRef.current = -0.08;
      }
    };

    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("pointercancel", onPointerUp);
    dom.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointercancel", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [gl, targetYawRef, targetPitchRef]);

  useFrame((_, delta) => {
    const step = reducedMotion ? 1 : Math.min(1, delta * 9.5);
    currentYaw.current = THREE.MathUtils.lerp(currentYaw.current, targetYawRef.current, step);
    currentPitch.current = THREE.MathUtils.lerp(currentPitch.current, targetPitchRef.current, step);

    // Strictly lock camera position to seated eye point every frame — impossible to leave cabin!
    camera.position.copy(eyePosRef.current);
    camera.rotation.order = "YXZ";
    camera.rotation.set(currentPitch.current, currentYaw.current, 0, "YXZ");

    const deg = Math.round(THREE.MathUtils.radToDeg(currentYaw.current));
    if (deg !== lastReportedDeg.current) {
      lastReportedDeg.current = deg;
      onYawDegreesChange(deg);
    }
  });

  return null;
}

function ExteriorCameraRig({
  preset,
  reducedMotion,
  controlsRef,
}: {
  preset: "cutaway-34" | "rear-trunk" | "top-plan" | "side-profile";
  reducedMotion: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const pullBack = useThree(({ size }) => Math.max(1, PRESET_ASPECT / (size.width / size.height)));
  const desiredPos = useRef(new THREE.Vector3(...EXTERIOR_CAMERA_PRESETS["cutaway-34"].pos));
  const desiredTarget = useRef(new THREE.Vector3(...EXTERIOR_CAMERA_PRESETS["cutaway-34"].target));
  const transitioning = useRef(false);

  useEffect(() => {
    const cfg = EXTERIOR_CAMERA_PRESETS[preset];
    const target = new THREE.Vector3(...cfg.target);
    const pos = new THREE.Vector3(...cfg.pos)
      .sub(target)
      .multiplyScalar(pullBack)
      .add(target);

    desiredPos.current.copy(pos);
    desiredTarget.current.copy(target);

    if (reducedMotion) {
      camera.position.copy(desiredPos.current);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = 34;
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
  }, [preset, reducedMotion, camera, controlsRef, pullBack]);

  useFrame((_, delta) => {
    if (!transitioning.current) return;
    const step = Math.min(1, delta * 5.6);
    camera.position.lerp(desiredPos.current, step);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, 34, step);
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
  const povTargetYawRef = useRef<number>(0);
  const povTargetPitchRef = useRef<number>(-0.08);
  const [povYawDeg, setPovYawDeg] = useState<number>(0);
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

  const setPovGlanceDegrees = useCallback((deg: number) => {
    povTargetYawRef.current = THREE.MathUtils.clamp(
      THREE.MathUtils.degToRad(deg),
      -MAX_EYE_YAW_RAD,
      MAX_EYE_YAW_RAD
    );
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
      ? "POV Pengemudi (Kursi Kanan / RHD)"
      : cameraPreset === "pov-front-passenger"
        ? "POV Penumpang Depan (Kursi Kiri)"
        : cameraPreset === "pov-row2"
          ? "POV Penumpang Baris 2"
          : cameraPreset === "pov-row3"
            ? "POV Penumpang Baris 3"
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

        {(!isShowroom || inPov) && (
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
        {/* Studio daylight Vision Roof skylight bounce + soft blue door ambient wash when inside POV */}
        {inPov && (
          <>
            <pointLight position={[0, 1.44, -0.35]} intensity={1.45} distance={4.5} color="#F2F7FC" />
            <pointLight position={[0, 1.44, 0.45]} intensity={1.15} distance={4.5} color="#EAF3FA" />
            <pointLight position={[0.58, 0.94, -0.25]} intensity={0.32} distance={1.1} color="#3B82F6" />
            <pointLight position={[-0.58, 0.94, -0.25]} intensity={0.32} distance={1.1} color="#3B82F6" />
          </>
        )}

        <directionalLight
          position={isGolden ? [8, 4.5, -7] : inPov ? [2.8, 5.2, -3.2] : [5.5, 9, -4.5]}
          intensity={isGolden ? 2.15 : inPov ? 2.0 : 1.65}
          color={isGolden ? "#FFD7A8" : "#FFFFFF"}
          castShadow
          shadow-mapSize={effectiveUltraFx ? [2048, 2048] : [1024, 1024]}
          shadow-camera-near={0.5}
          shadow-camera-far={inPov ? 14 : 26}
          shadow-camera-left={inPov ? -1.6 : -5}
          shadow-camera-right={inPov ? 1.6 : 5}
          shadow-camera-top={inPov ? 1.6 : 5}
          shadow-camera-bottom={inPov ? -1.6 : -5}
          shadow-bias={inPov ? -0.00025 : -0.0004}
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

        {/* Cabin-Scale Photorealistic POV Atmosphere: Glass Caustics, Vision Roof Volumetric Sunbeams & Planar Rearview Mirror */}
        <CabinCausticsOverlay
          visible={inPov}
          envPreset={envPreset}
          reducedMotion={reducedMotion}
        />
        <CabinVolumetricSunbeams
          visible={effectiveUltraFx && inPov}
          envPreset={envPreset}
          reducedMotion={reducedMotion}
        />
        <InteriorPlanarMirror
          visible={effectiveUltraFx && inPov && vehicle.id === "ioniq5"}
          mirrorPos={[0, 1.355, -0.308]}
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
                inPov={inPov}
                paintHex={paintHex}
                tailgateOpen={tailgateOpen}
                reducedMotion={reducedMotion}
                turntable={turntable && !inPov}
                onAnchorsReady={handleAnchorsReady}
              />
            </Suspense>
          </ModelErrorBoundary>
        )}

        {inPov ? (
          <EyeLookPovController
            preset={cameraPreset}
            anchors={seatAnchors}
            reducedMotion={reducedMotion}
            targetYawRef={povTargetYawRef}
            targetPitchRef={povTargetPitchRef}
            onYawDegreesChange={setPovYawDeg}
          />
        ) : (
          <>
            <OrbitControls
              ref={controlsRef}
              makeDefault
              enablePan={false}
              enableDamping
              dampingFactor={0.075}
              minDistance={2.8}
              maxDistance={14}
              minPolarAngle={0.14}
              maxPolarAngle={Math.PI / 2 - 0.04}
            />
            <ExteriorCameraRig
              preset={cameraPreset as "cutaway-34" | "rear-trunk" | "top-plan" | "side-profile"}
              reducedMotion={reducedMotion}
              controlsRef={controlsRef}
            />
          </>
        )}

        <IrlPostProcessing
          enableUltraFx={effectiveUltraFx}
          enableMotionBlur={effectiveUltraFx && !reducedMotion && !inPov}
          inPov={inPov}
        />
      </Canvas>

      {(loading || failed) && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border border-[#D8D8D8] bg-[#FFFFFF] px-4 py-2 text-sm text-[#444444]"
        >
          {failed
            ? "Model 3D gagal dimuat. Muat ulang halaman untuk mencoba kembali."
            : "Memuat model 3D..."}
        </div>
      )}

      {/* Top-Left Interior POV Indicator Banner */}
      {povLabel && (
        <div className="pointer-events-none absolute left-3 top-3 border border-[#002C5F] bg-[#002C5F] px-3.5 py-1.5 text-xs font-semibold text-white">
          {povLabel} &middot; Gerak Kamera Terkunci di Dalam Kabin
        </div>
      )}

      {/* Bottom-Center Eye-Only Left/Center/Right Glance Bar during Interior POV */}
      {inPov && (
        <div
          className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center border border-[#D8D8D8] bg-[#FFFFFF]/95 text-xs"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setPovGlanceDegrees(54)}
            className="min-h-[36px] whitespace-nowrap px-3.5 font-semibold text-[#002C5F] transition-colors hover:bg-[#F6F3F2]"
          >
            &larr; Lihat Kiri
          </button>
          <button
            type="button"
            onClick={() => {
              setPovGlanceDegrees(0);
              povTargetPitchRef.current = -0.08;
            }}
            className="min-h-[36px] whitespace-nowrap border-x border-[#D8D8D8] px-3.5 font-semibold tabular-nums text-[#000000] transition-colors hover:bg-[#F6F3F2]"
            title="Kembalikan pandangan lurus ke depan"
          >
            {Math.abs(povYawDeg) <= 4
              ? "Tengah (0°)"
              : povYawDeg > 0
                ? `Kiri ${povYawDeg}°`
                : `Kanan ${Math.abs(povYawDeg)}°`}
          </button>
          <button
            type="button"
            onClick={() => {
              setPovGlanceDegrees(0);
              povTargetPitchRef.current = THREE.MathUtils.degToRad(34);
            }}
            className="min-h-[36px] whitespace-nowrap border-l border-[#D8D8D8] px-3 font-semibold text-[#002C5F] transition-colors hover:bg-[#F6F3F2]"
          >
            Vision Roof &uarr;
          </button>
          <button
            type="button"
            onClick={() => setPovGlanceDegrees(-54)}
            className="min-h-[36px] whitespace-nowrap border-l border-[#D8D8D8] px-3.5 font-semibold text-[#002C5F] transition-colors hover:bg-[#F6F3F2]"
          >
            Lihat Kanan &rarr;
          </button>
        </div>
      )}

      {/* Bottom architectural HUD scale caption (exterior & cutaway views) */}
      {!inPov && (
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 border border-[#D8D8D8] bg-[#FFFFFF]/95 px-3.5 py-2 text-xs text-[#444444]">
          <span className="font-semibold text-[#002C5F]">{vehicle.name}</span>
          <span className="tabular-nums">
            P {vehicle.dimensionsMm.length} x L {vehicle.dimensionsMm.width} x T {vehicle.dimensionsMm.height} mm
          </span>
          {occupants.length > 0 && (
            <span className="font-semibold tabular-nums text-[#002C5F]">
              {occupants.length} Penumpang ({occupantDisplayStyle === "silhouette" ? "Siluet X-Ray" : "3D Realistis"})
            </span>
          )}
        </div>
      )}
    </div>
  );
}
