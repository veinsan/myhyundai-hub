"use client";

import { Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type {
  PowertrainLiveState,
  PowertrainModelProfile,
} from "@/data/powertrain";

const POWERTRAIN_GLB_URL = "/models/powertrain-chassis.glb";

/**
 * Animated 3D energy conduit tube + glowing pulsing beads moving along a CatmullRom path.
 * Positive direction = forward power delivery; negative = regenerative braking reverse flow.
 */
function EnergyFlowConduit3D({
  points,
  color,
  direction,
  speedMultiplier,
  visible,
  reducedMotion,
}: {
  points: [number, number, number][];
  color: string;
  direction: "forward" | "reverse";
  speedMultiplier: number;
  visible: boolean;
  reducedMotion: boolean;
}) {
  const beadRefs = useRef<(THREE.Mesh | null)[]>([]);
  const progressRef = useRef(0);

  const { curve, tubeGeom } = useMemo(() => {
    const vectors = points.map((p) => new THREE.Vector3(...p));
    const c = new THREE.CatmullRomCurve3(vectors);
    const g = new THREE.TubeGeometry(c, 28, 0.024, 10, false);
    return { curve: c, tubeGeom: g };
  }, [points]);

  useEffect(() => () => tubeGeom.dispose(), [tubeGeom]);

  const beadCount = 5;

  useFrame((_, delta) => {
    if (!visible) return;
    const rate = reducedMotion ? 0 : delta * (0.45 + speedMultiplier * 0.65);
    progressRef.current = (progressRef.current + rate) % 1;
    for (let i = 0; i < beadCount; i++) {
      const mesh = beadRefs.current[i];
      if (!mesh) continue;
      const rawT = (progressRef.current + i / beadCount) % 1;
      const t = direction === "forward" ? rawT : 1 - rawT;
      const pt = curve.getPointAt(t);
      mesh.position.copy(pt);
    }
  });

  if (!visible) return null;

  return (
    <group>
      <mesh geometry={tubeGeom}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.1}
          transparent
          opacity={0.72}
          roughness={0.2}
        />
      </mesh>
      {Array.from({ length: beadCount }).map((_, idx) => (
        <mesh
          key={`bead-${idx}`}
          ref={(el) => {
            beadRefs.current[idx] = el;
          }}
        >
          <sphereGeometry args={[0.048, 12, 12]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive={color}
            emissiveIntensity={2.0}
          />
        </mesh>
      ))}
    </group>
  );
}

function PowertrainChassisRig({
  profile,
  liveState,
  speedKmh,
  reducedMotion,
}: {
  profile: PowertrainModelProfile;
  liveState: PowertrainLiveState;
  speedKmh: number;
  reducedMotion: boolean;
}) {
  const { scene: source } = useGLTF(POWERTRAIN_GLB_URL, false, false);
  const rigScene = useMemo(() => source.clone(true), [source]);

  const wheelsRef = useRef<THREE.Object3D[]>([]);

  useEffect(() => {
    const wheels: THREE.Object3D[] = [];
    rigScene.traverse((obj) => {
      if (obj.name === "ev_battery_pack") obj.visible = profile.hasEvPack;
      if (obj.name === "hev_battery_pack") obj.visible = profile.hasHevPack;
      if (obj.name === "ice_engine_block") obj.visible = profile.hasIceEngine;
      if (obj.name === "electric_motor") obj.visible = profile.hasElectricMotor;
      if (obj.name === "inverter_pe") obj.visible = profile.hasElectricMotor;
      if (obj.name === "transmission") obj.visible = profile.hasIceEngine;
      if (obj.name === "fuel_tank") obj.visible = profile.hasFuelTank;
      if (["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"].includes(obj.name)) {
        wheels.push(obj);
      }
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    wheelsRef.current = wheels;
  }, [rigScene, profile]);

  // Spin wheels smoothly proportional to live speedKmh (facing -Z in Three.js -> rotate around -X)
  useFrame((_, delta) => {
    if (reducedMotion || speedKmh <= 0) return;
    const speedMs = speedKmh / 3.6;
    const angularVel = speedMs / 0.355; // rad/s
    const dAngle = angularVel * delta * 0.45;
    for (const w of wheelsRef.current) {
      w.rotation.x -= dAngle;
    }
  });

  const speedNorm = Math.min(1.5, speedKmh / 90);
  const isRegen = liveState.batteryToMotorFlow === "reverse";
  const elecColor = isRegen ? "#15803D" : "#00AAD2";

  // Coordinates in Three.js (export_yup=True maps Blender +Y -> -Z front, +Z -> +Y up)
  const evBatteryToInverterPath: [number, number, number][] = profile.hasEvPack
    ? [
        [0.0, 0.38, 0.35],
        [0.12, 0.45, -0.55],
        [0.2, 0.62, -1.24],
        [0.18, 0.44, -1.38],
      ]
    : [
        [0.26, 0.42, 0.72],
        [0.26, 0.46, 0.0],
        [0.22, 0.58, -0.95],
        [0.2, 0.62, -1.28],
        [0.18, 0.44, -1.38],
      ];

  const motorToFrontWheelsLeft: [number, number, number][] = [
    [0.16, 0.40, -1.38],
    [-0.25, 0.37, -1.40],
    [-0.78, 0.36, -1.40],
  ];
  const motorToFrontWheelsRight: [number, number, number][] = [
    [0.22, 0.40, -1.38],
    [0.52, 0.37, -1.40],
    [0.78, 0.36, -1.40],
  ];

  const fuelToEnginePath: [number, number, number][] = [
    [0.16, 0.35, 1.12],
    [-0.14, 0.34, 0.35],
    [-0.18, 0.44, -0.65],
    [-0.18, 0.56, -1.34],
  ];

  const engineToAxleLeft: [number, number, number][] = [
    [-0.18, 0.52, -1.38],
    [-0.04, 0.42, -1.38],
    [-0.45, 0.36, -1.40],
    [-0.78, 0.36, -1.40],
  ];
  const engineToAxleRight: [number, number, number][] = [
    [-0.18, 0.52, -1.38],
    [0.04, 0.42, -1.38],
    [0.45, 0.36, -1.40],
    [0.78, 0.36, -1.40],
  ];

  const showElectricDrive = liveState.batteryToMotorFlow !== "off";
  const showEngineDrive = liveState.engineToWheelFlow === "forward";

  return (
    <group>
      <primitive object={rigScene} />

      {/* Electric Battery <-> Inverter <-> Electric Motor Conduit */}
      <EnergyFlowConduit3D
        points={evBatteryToInverterPath}
        color={elecColor}
        direction={isRegen ? "reverse" : "forward"}
        speedMultiplier={speedNorm}
        visible={showElectricDrive}
        reducedMotion={reducedMotion}
      />

      {/* Engine -> Hybrid Battery Smart Recharge Conduit (Medium Speed Hybrid Cruising!) */}
      <EnergyFlowConduit3D
        points={evBatteryToInverterPath}
        color="#15803D"
        direction="reverse"
        speedMultiplier={0.75}
        visible={liveState.engineToBatteryChargeFlow}
        reducedMotion={reducedMotion}
      />

      {/* Electric Motor -> Front Wheels */}
      <EnergyFlowConduit3D
        points={motorToFrontWheelsLeft}
        color={elecColor}
        direction={isRegen ? "reverse" : "forward"}
        speedMultiplier={speedNorm}
        visible={showElectricDrive}
        reducedMotion={reducedMotion}
      />
      <EnergyFlowConduit3D
        points={motorToFrontWheelsRight}
        color={elecColor}
        direction={isRegen ? "reverse" : "forward"}
        speedMultiplier={speedNorm}
        visible={showElectricDrive}
        reducedMotion={reducedMotion}
      />

      {/* Petrol Fuel Tank -> Engine -> Transmission -> Front Wheels */}
      <EnergyFlowConduit3D
        points={fuelToEnginePath}
        color="#D97706"
        direction="forward"
        speedMultiplier={speedNorm}
        visible={showEngineDrive}
        reducedMotion={reducedMotion}
      />
      <EnergyFlowConduit3D
        points={engineToAxleLeft}
        color="#D97706"
        direction="forward"
        speedMultiplier={speedNorm}
        visible={showEngineDrive}
        reducedMotion={reducedMotion}
      />
      <EnergyFlowConduit3D
        points={engineToAxleRight}
        color="#D97706"
        direction="forward"
        speedMultiplier={speedNorm}
        visible={showEngineDrive}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

export function PowertrainStageCanvas({
  profile,
  liveState,
  speedKmh,
}: {
  profile: PowertrainModelProfile;
  liveState: PowertrainLiveState;
  speedKmh: number;
}) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return (
    <div className="relative h-[420px] w-full overflow-hidden border border-[#D8D8D8] bg-[#1C1F26] sm:h-[480px]">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [4.2, 2.75, -3.7], fov: 35, near: 0.1, far: 60 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        <color attach="background" args={["#1C1F26"]} />
        <fog attach="fog" args={["#1C1F26", 12, 28]} />

        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.6}
            position={[0, 7, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[10, 4, 1]}
            color="#FFFFFF"
          />
          <Lightformer
            form="rect"
            intensity={1.8}
            position={[-7, 3, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[10, 2, 1]}
            color="#DDF2FF"
          />
          <Lightformer
            form="rect"
            intensity={1.8}
            position={[7, 3, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[10, 2, 1]}
            color="#FFF5E6"
          />
        </Environment>

        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, -4]} intensity={1.65} castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[-5, 4, 5]} intensity={0.65} color="#BFE7FA" />

        {/* Technical Engineering Stage Floor & Grid */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
          <planeGeometry args={[36, 36]} />
          <meshStandardMaterial color="#232730" roughness={0.55} metalness={0.25} />
        </mesh>
        <gridHelper args={[10, 20, "#3D4554", "#2C323E"]} position={[0, 0.002, 0]} />

        <Suspense fallback={null}>
          <PowertrainChassisRig
            profile={profile}
            liveState={liveState}
            speedKmh={speedKmh}
            reducedMotion={reducedMotion}
          />
        </Suspense>

        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={2.8}
          maxDistance={9.5}
          minPolarAngle={0.18}
          maxPolarAngle={Math.PI / 2 - 0.06}
        />
      </Canvas>

      {/* Legend Overlay */}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 border border-[#3D4554] bg-[#1C1F26]/90 px-3 py-1 text-xs font-semibold text-white">
          <span className="h-2.5 w-2.5 bg-[#00AAD2]" aria-hidden="true" /> Electric Power (EV)
        </span>
        <span className="inline-flex items-center gap-1.5 border border-[#3D4554] bg-[#1C1F26]/90 px-3 py-1 text-xs font-semibold text-white">
          <span className="h-2.5 w-2.5 bg-[#D97706]" aria-hidden="true" /> Petrol Engine Power
        </span>
        <span className="inline-flex items-center gap-1.5 border border-[#3D4554] bg-[#1C1F26]/90 px-3 py-1 text-xs font-semibold text-white">
          <span className="h-2.5 w-2.5 bg-[#15803D]" aria-hidden="true" /> Regen / Battery Recharge
        </span>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 border border-[#D8D8D8] bg-[#FFFFFF]/95 px-3.5 py-1.5 text-xs font-medium text-[#333333]">
        <strong className="text-[#002C5F]">{profile.vehicleName}</strong> &middot; {profile.systemTitle} &middot; Drag to inspect chassis
      </div>
    </div>
  );
}
