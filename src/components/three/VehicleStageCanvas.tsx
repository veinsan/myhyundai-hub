"use client";

import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
  Sky,
  SoftShadows,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { FamilyOccupantSpec } from "@/data/familyOccupants";
import type { CargoItemSpec, SeatConfiguration, VehicleSpec } from "@/data/vehicles";
import { HyundaiVehicle3D } from "./HyundaiVehicle3D";
import {
  AtmosphericParticles,
  type EnvironmentPresetId,
  IrlPostProcessing,
  VolumetricLightShafts,
} from "./IrlPostEffects";

export type CameraPreset = "cutaway-34" | "rear-trunk" | "top-plan" | "side-profile";

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  "cutaway-34": { pos: [4.15, 2.05, -3.95], target: [0, 0.74, 0.05] },
  "rear-trunk": { pos: [0.55, 1.55, 4.85], target: [0, 0.75, 0.8] },
  "top-plan": { pos: [0.01, 6.2, 0.35], target: [0, 0.4, 0.1] },
  "side-profile": { pos: [5.4, 1.18, 0.05], target: [0, 0.78, 0.05] },
};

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
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset].target));
  const transitioning = useRef(false);

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    desiredPos.current.set(...cfg.pos);
    desiredTarget.current.set(...cfg.target);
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
  }, [preset, reducedMotion, camera, controlsRef]);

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

export interface VehicleStageCanvasProps {
  vehicle: VehicleSpec;
  seatConfig: SeatConfiguration;
  selectedCargoIds: string[];
  cargoCatalog: CargoItemSpec[];
  occupants?: FamilyOccupantSpec[];
  viewMode: "cutaway" | "exterior";
  paintHex: string;
  tailgateOpen: boolean;
  cameraPreset: CameraPreset;
  envPreset?: EnvironmentPresetId;
  ultraFx?: boolean;
  turntable?: boolean;
  heightClassName?: string;
}

export function VehicleStageCanvas({
  vehicle,
  seatConfig,
  selectedCargoIds,
  cargoCatalog,
  occupants = [],
  viewMode,
  paintHex,
  tailgateOpen,
  cameraPreset,
  envPreset = "showroom",
  ultraFx = true,
  turntable = false,
  heightClassName = "h-[440px] sm:h-[520px]",
}: VehicleStageCanvasProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const isShowroom = envPreset === "showroom";
  const isGolden = envPreset === "golden-hour";

  const bgColor = isShowroom ? "#1B1E24" : isGolden ? "#D7B99D" : "#CAD8E6";
  const floorColor = isShowroom ? "#22262E" : isGolden ? "#5E5751" : "#6F747C";
  const sunPosition: [number, number, number] = isGolden
    ? [18, 3.2, -16]
    : isShowroom
      ? [6, 10, -5]
      : [10, 14, -8];

  return (
    <div
      className={`relative w-full overflow-hidden border border-[#D8D8D8] bg-[#1B1E24] ${heightClassName}`}
      style={{ cursor: isDragging ? "grabbing" : "grab" }}
      onPointerDown={() => setIsDragging(true)}
      onPointerUp={() => setIsDragging(false)}
      onPointerLeave={() => setIsDragging(false)}
    >
      <Canvas
        shadows="percentage"
        dpr={ultraFx ? [1, 2] : [1, 1.5]}
        camera={{
          position: CAMERA_PRESETS[cameraPreset].pos,
          fov: 34,
          near: 0.1,
          far: 120,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isShowroom ? 1.12 : 1.02,
          powerPreference: "high-performance",
        }}
      >
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[bgColor, 14, 34]} />

        {/* Real PCSS Soft Shadows (distance-dependent penumbra) */}
        {ultraFx && <SoftShadows size={24} samples={14} focus={0.45} />}

        {/* Physical Atmospheric HDRI Sky Dome for Outdoor Golden Hour & Daylight */}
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

        {/* Procedural HDRI Sky & Studio Softbox Reflections (100% offline zero-CDN HDRI!) */}
        <Environment resolution={256} frames={1}>
          {/* Overhead sky / main architectural skylight softbox */}
          <Lightformer
            form="rect"
            intensity={isShowroom ? 3.2 : isGolden ? 2.4 : 2.8}
            position={[0, 8, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[12, 4.5, 1]}
            color={isGolden ? "#FFE2BE" : "#FFFFFF"}
          />
          {/* Left & Right horizontal studio reflection ribbons (carves crisp body shoulder highlights) */}
          <Lightformer
            form="rect"
            intensity={isShowroom ? 2.6 : 1.8}
            position={[-8, 2.2, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[14, 1.3, 1]}
            color={isGolden ? "#FFD5A6" : "#F0F6FF"}
          />
          <Lightformer
            form="rect"
            intensity={isShowroom ? 2.6 : 1.8}
            position={[8, 2.2, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[14, 1.3, 1]}
            color={isGolden ? "#FFE9CC" : "#FFFDF9"}
          />
          {/* Sun / Key specular ring */}
          <Lightformer
            form="ring"
            intensity={isGolden ? 4.2 : 2.2}
            position={isGolden ? [7, 2.5, -7] : [0, 3.5, -9]}
            scale={3.5}
            color={isGolden ? "#FFB56B" : "#DCEEFF"}
          />
          {/* Rear cool rim strip */}
          <Lightformer
            form="rect"
            intensity={1.5}
            position={[0, 3, 9]}
            rotation={[0, Math.PI, 0]}
            scale={[9, 2.2, 1]}
            color="#CFE8F7"
          />
        </Environment>

        {/* Primary Physical Key & Fill Lights */}
        <ambientLight intensity={isShowroom ? 0.34 : 0.42} />
        <hemisphereLight
          args={[
            isGolden ? "#FFDAB0" : "#E8F2FC",
            isShowroom ? "#181B22" : "#544C44",
            isShowroom ? 0.45 : 0.65,
          ]}
        />
        <directionalLight
          position={isGolden ? [8, 4.5, -7] : [5.5, 9.5, -4.5]}
          intensity={isGolden ? 2.25 : 1.85}
          color={isGolden ? "#FFD7A8" : "#FFFFFF"}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-near={1}
          shadow-camera-far={28}
          shadow-camera-left={-5.2}
          shadow-camera-right={5.2}
          shadow-camera-top={5.2}
          shadow-camera-bottom={-5.2}
          shadow-bias={-0.0003}
          shadow-normalBias={0.025}
        />
        <directionalLight
          position={[-6, 4.5, 5.5]}
          intensity={isShowroom ? 0.72 : 0.5}
          color="#C5E6F8"
        />

        {/* Real-Time Planar Reflection Showroom Floor (MeshReflectorMaterial) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
          <planeGeometry args={[48, 48]} />
          {ultraFx ? (
            <MeshReflectorMaterial
              mirror={isShowroom ? 0.65 : 0.42}
              blur={[320, 110]}
              resolution={512}
              mixBlur={0.86}
              mixStrength={isShowroom ? 1.85 : 1.1}
              roughness={isShowroom ? 0.24 : 0.42}
              depthScale={0.85}
              minDepthThreshold={0.45}
              maxDepthThreshold={1.35}
              color={floorColor}
              metalness={isShowroom ? 0.45 : 0.2}
            />
          ) : (
            <meshStandardMaterial color={floorColor} roughness={0.48} metalness={0.25} />
          )}
        </mesh>

        {/* Subtle Architectural Showroom Turntable Ring */}
        <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.28, 3.34, 72]} />
          <meshStandardMaterial
            color={isShowroom ? "#00AAD2" : "#D8D8D8"}
            emissive={isShowroom ? "#00AAD2" : "#000000"}
            emissiveIntensity={isShowroom ? 0.45 : 0}
            roughness={0.35}
          />
        </mesh>

        {viewMode === "cutaway" && (
          <gridHelper
            args={[6.4, 16, isShowroom ? "#3B4454" : "#9A9690", isShowroom ? "#29303D" : "#B8B3AC"]}
            position={[0, 0.005, 0]}
          />
        )}

        {/* Volumetric Light Shafts & Suspended Atmospheric Particles */}
        <VolumetricLightShafts envPreset={envPreset} visible={ultraFx} />
        <AtmosphericParticles
          envPreset={envPreset}
          visible={ultraFx}
          reducedMotion={reducedMotion}
        />

        {/* Sculpted Hyundai 3D Vehicle + Articulated Family Occupants + 3D Cargo */}
        <HyundaiVehicle3D
          vehicle={vehicle}
          seatConfig={seatConfig}
          selectedCargoIds={selectedCargoIds}
          cargoCatalog={cargoCatalog}
          occupants={occupants}
          viewMode={viewMode}
          paintHex={paintHex}
          tailgateOpen={tailgateOpen}
          reducedMotion={reducedMotion}
          turntable={turntable}
        />

        {/* Deep Grounded Contact Shadows under Tires */}
        <ContactShadows
          position={[0, 0.006, 0]}
          opacity={isShowroom ? 0.72 : 0.56}
          scale={9}
          blur={1.65}
          far={3.4}
          color="#050608"
        />

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.075}
          minDistance={2.8}
          maxDistance={9.2}
          minPolarAngle={0.14}
          maxPolarAngle={Math.PI / 2 - 0.04}
        />

        <CameraRig preset={cameraPreset} reducedMotion={reducedMotion} controlsRef={controlsRef} />

        {/* IRL Post-Processing: N8AO Ambient Occlusion + Bloom + Camera Motion Blur + Vignette + ACES */}
        <IrlPostProcessing
          enableUltraFx={ultraFx}
          enableMotionBlur={ultraFx && !reducedMotion}
        />
      </Canvas>

      {/* Bottom Architectural Scale & IRL Render HUD */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 border border-[#D8D8D8] bg-[#FFFFFF]/95 px-3 py-1.5 text-xs text-[#444444]">
        <span className="font-semibold text-[#002C5F]">{vehicle.name}</span>
        <span className="tabular-nums">
          L {vehicle.dimensionsMm.length} x W {vehicle.dimensionsMm.width} x H {vehicle.dimensionsMm.height} mm
        </span>
        {occupants.length > 0 && (
          <span className="font-semibold tabular-nums text-[#002C5F]">
            {occupants.length} Family Occupants
          </span>
        )}
        <span className="hidden sm:inline text-[#595959]">
          {ultraFx
            ? "AO + Planar Reflections + Volumetric + SSS + Motion Blur"
            : "Balanced Mode"}
        </span>
      </div>
    </div>
  );
}
