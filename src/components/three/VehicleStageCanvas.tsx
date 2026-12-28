"use client";

import { Environment, Lightformer, OrbitControls, useProgress } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { CargoItemSpec, SeatConfiguration, VehicleSpec } from "@/data/vehicles";
import { HyundaiVehicle3D } from "./HyundaiVehicle3D";

export type CameraPreset = "cutaway-34" | "rear-trunk" | "top-plan" | "side-profile";

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  "cutaway-34": { pos: [4.6, 2.15, -4.45], target: [0, 0.74, 0.05] },
  "rear-trunk": { pos: [0.75, 1.95, 6.1], target: [0, 0.95, 0.8] },
  "top-plan": { pos: [0.01, 8.6, 0.35], target: [0, 0.4, 0.1] },
  "side-profile": { pos: [7.6, 1.3, 0.05], target: [0, 0.82, 0.05] },
};

/** Presets are framed for this canvas ratio; narrower canvases pull the camera back. */
const PRESET_ASPECT = 1.36;

function CameraRig({
  preset,
  reducedMotion,
  controlsRef,
}: {
  preset: CameraPreset;
  reducedMotion: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const pullBack = useThree(({ size }) => Math.max(1, PRESET_ASPECT / (size.width / size.height)));
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].target));
  const transitioning = useRef(false);

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    desiredPos.current.set(...cfg.pos);
    desiredTarget.current.set(...cfg.target);
    desiredPos.current.sub(desiredTarget.current).multiplyScalar(pullBack).add(desiredTarget.current);
    if (reducedMotion) {
      camera.position.copy(desiredPos.current);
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
    const step = Math.min(1, delta * 5.2);
    camera.position.lerp(desiredPos.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.04) {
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
  viewMode: "cutaway" | "exterior";
  paintHex: string;
  tailgateOpen: boolean;
  cameraPreset: CameraPreset;
  turntable?: boolean;
  heightClassName?: string;
}

export function VehicleStageCanvas({
  vehicle,
  seatConfig,
  selectedCargoIds,
  cargoCatalog,
  viewMode,
  paintHex,
  tailgateOpen,
  cameraPreset,
  turntable = false,
  heightClassName = "h-[420px] sm:h-[500px]",
}: VehicleStageCanvasProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [failedVehicleId, setFailedVehicleId] = useState<string | null>(null);
  const loading = useProgress((state) => state.active);
  const failed = failedVehicleId === vehicle.id;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return (
    <div
      className={`relative w-full overflow-hidden border border-[#D8D8D8] bg-[#ECEAE6] ${heightClassName}`}
      style={{ cursor: isDragging ? "grabbing" : "grab" }}
      onPointerDown={() => setIsDragging(true)}
      onPointerUp={() => setIsDragging(false)}
      onPointerLeave={() => setIsDragging(false)}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: CAMERA_PRESETS[cameraPreset].pos,
          fov: 34,
          near: 0.1,
          far: 60,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          powerPreference: "high-performance",
        }}
      >
        <color attach="background" args={["#ECEAE6"]} />
        <fog attach="fog" args={["#ECEAE6", 16, 32]} />

        {/* Automotive Showroom Studio HDR Reflections (100% offline procedural Lightformers) */}
        <Environment resolution={256} frames={1}>
          {/* Main overhead showroom softbox strip */}
          <Lightformer
            form="rect"
            intensity={2.4}
            position={[0, 7, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[10, 4, 1]}
            color="#FFFFFF"
          />
          {/* Left & Right horizontal metallic highlight strips (gives sleek reflections along car doors!) */}
          <Lightformer
            form="rect"
            intensity={2.0}
            position={[-7, 2.2, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[12, 1.4, 1]}
            color="#F5F8FC"
          />
          <Lightformer
            form="rect"
            intensity={2.0}
            position={[7, 2.2, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[12, 1.4, 1]}
            color="#FFFDF9"
          />
          {/* Front cool rim lightformer */}
          <Lightformer
            form="rect"
            intensity={1.6}
            position={[0, 3.2, -8]}
            scale={[8, 2.5, 1]}
            color="#E8F4FA"
          />
          {/* Rear warm fill */}
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[0, 3, 8]}
            rotation={[0, Math.PI, 0]}
            scale={[8, 2, 1]}
            color="#F6F3F2"
          />
        </Environment>

        <ambientLight intensity={0.42} />
        <directionalLight
          position={[5.5, 9, -4.5]}
          intensity={1.5}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={1}
          shadow-camera-far={24}
          shadow-camera-left={-4.5}
          shadow-camera-right={4.5}
          shadow-camera-top={4.5}
          shadow-camera-bottom={-4.5}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-5, 5, 5]} intensity={0.55} color="#DCEEF8" />

        {/* Architectural Showroom Turntable Plinth + Calibration Ring */}
        <mesh position={[0, -0.025, 0]} receiveShadow>
          <cylinderGeometry args={[3.35, 3.45, 0.05, 64]} />
          <meshStandardMaterial color="#F6F3F2" roughness={0.62} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.3, 3.35, 64]} />
          <meshStandardMaterial color="#B7B7B7" roughness={0.5} />
        </mesh>

        {viewMode === "cutaway" && (
          <gridHelper args={[6.4, 16, "#B7B7B7", "#DFDBD6"]} position={[0, 0.004, 0]} />
        )}

        {vehicle.cabin3D && (
          <ModelErrorBoundary key={vehicle.id} onError={() => setFailedVehicleId(vehicle.id)}>
            <Suspense fallback={null}>
              <HyundaiVehicle3D
                vehicle={vehicle}
                profile={vehicle.cabin3D}
                seatConfig={seatConfig}
                selectedCargoIds={selectedCargoIds}
                cargoCatalog={cargoCatalog}
                viewMode={viewMode}
                paintHex={paintHex}
                tailgateOpen={tailgateOpen}
                reducedMotion={reducedMotion}
                turntable={turntable}
              />
            </Suspense>
          </ModelErrorBoundary>
        )}

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enablePan={false}
          minDistance={2.8}
          maxDistance={14}
          minPolarAngle={0.14}
          maxPolarAngle={Math.PI / 2 - 0.04}
        />

        <CameraRig preset={cameraPreset} reducedMotion={reducedMotion} controlsRef={controlsRef} />
      </Canvas>

      {(loading || failed) && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border border-[#D8D8D8] bg-[#FFFFFF] px-4 py-2 text-sm text-[#444444]"
        >
          {failed ? "The 3D model could not be loaded. Refresh the page to try again." : "Loading 3D model..."}
        </div>
      )}

      {/* Bottom architectural HUD scale caption */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 border border-[#D8D8D8] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#444444]">
        <span className="font-semibold text-[#002C5F]">{vehicle.name}</span>
        <span className="tabular-nums">
          L {vehicle.dimensionsMm.length} x W {vehicle.dimensionsMm.width} x H {vehicle.dimensionsMm.height} mm
        </span>
        <span className="hidden sm:inline text-[#595959]">Drag to orbit, scroll to zoom</span>
      </div>
    </div>
  );
}
