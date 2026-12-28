"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, Effect, ToneMappingMode } from "postprocessing";
import { forwardRef, useMemo, useRef } from "react";
import * as THREE from "three";

export type EnvironmentPresetId = "showroom" | "golden-hour" | "daylight";

/**
 * Real-time Camera-Velocity Directional Motion Blur GLSL Effect.
 * Tracks camera angular & positional velocity each frame and applies subtle physical
 * shutter motion blur during camera movement, settling to 0.0 crispness when stationary.
 */
const MOTION_BLUR_FRAGMENT = /* glsl */ `
  uniform vec2 uVelocity;
  uniform float uStrength;

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    float speed = length(uVelocity);
    if (speed < 0.0006 || uStrength <= 0.001) {
      outputColor = inputColor;
      return;
    }

    vec2 dir = uVelocity * uStrength;
    vec4 accum = inputColor * 0.24;
    accum += texture2D(inputBuffer, clamp(uv + dir * 0.35, 0.001, 0.999)) * 0.19;
    accum += texture2D(inputBuffer, clamp(uv - dir * 0.35, 0.001, 0.999)) * 0.19;
    accum += texture2D(inputBuffer, clamp(uv + dir * 0.72, 0.001, 0.999)) * 0.12;
    accum += texture2D(inputBuffer, clamp(uv - dir * 0.72, 0.001, 0.999)) * 0.12;
    accum += texture2D(inputBuffer, clamp(uv + dir * 1.10, 0.001, 0.999)) * 0.07;
    accum += texture2D(inputBuffer, clamp(uv - dir * 1.10, 0.001, 0.999)) * 0.07;
    outputColor = accum;
  }
`;

class CameraMotionBlurEffectImpl extends Effect {
  constructor() {
    super("CameraMotionBlurEffect", MOTION_BLUR_FRAGMENT, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform<unknown>>([
        ["uVelocity", new THREE.Uniform(new THREE.Vector2(0, 0))],
        ["uStrength", new THREE.Uniform(0.6)],
      ]),
    });
  }

  setVelocity(vx: number, vy: number, strength: number) {
    const vel = this.uniforms.get("uVelocity")?.value as THREE.Vector2 | undefined;
    if (vel) vel.set(vx, vy);
    const str = this.uniforms.get("uStrength");
    if (str) str.value = strength;
  }
}

const CameraMotionBlurPass = forwardRef<CameraMotionBlurEffectImpl, { enabled: boolean }>(
  function CameraMotionBlurPass({ enabled }, ref) {
    const effect = useMemo(() => new CameraMotionBlurEffectImpl(), []);
    const { camera } = useThree();
    const prevPos = useRef(new THREE.Vector3());
    const prevQuat = useRef(new THREE.Quaternion());
    const smoothVel = useRef(new THREE.Vector2(0, 0));
    const initialized = useRef(false);

    useFrame((_, delta) => {
      if (!initialized.current) {
        prevPos.current.copy(camera.position);
        prevQuat.current.copy(camera.quaternion);
        initialized.current = true;
        return;
      }
      if (!enabled) {
        effect.setVelocity(0, 0, 0);
        return;
      }
      const dt = Math.max(0.008, delta);
      const posDelta = camera.position.clone().sub(prevPos.current);
      // Project camera lateral motion into screen space
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      const vx = THREE.MathUtils.clamp((posDelta.dot(right) / dt) * 0.0022, -0.018, 0.018);
      const vy = THREE.MathUtils.clamp((posDelta.dot(up) / dt) * 0.0022, -0.014, 0.014);

      smoothVel.current.lerp(new THREE.Vector2(vx, vy), Math.min(1, delta * 14));
      effect.setVelocity(smoothVel.current.x, smoothVel.current.y, 0.85);

      prevPos.current.copy(camera.position);
      prevQuat.current.copy(camera.quaternion);
    });

    return <primitive ref={ref} object={effect} dispose={null} />;
  }
);

/**
 * Custom GLSL Volumetric Light Shafts (soft showroom god-rays / golden-hour sun beams)
 * using Fresnel edge attenuation + vertical falloff + additive blending.
 */
const VOLUMETRIC_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const VOLUMETRIC_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float fresnel = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.75);
    float verticalFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
    float alpha = fresnel * verticalFade * uIntensity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export function VolumetricLightShafts({
  envPreset,
  visible,
}: {
  envPreset: EnvironmentPresetId;
  visible: boolean;
}) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VOLUMETRIC_VERT,
        fragmentShader: VOLUMETRIC_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color("#FFFFFF") },
          uIntensity: { value: 0.095 },
        },
      }),
    []
  );

  useFrame(() => {
    if (envPreset === "golden-hour") {
      mat.uniforms.uColor.value.set("#FFD6A3");
      mat.uniforms.uIntensity.value = 0.13;
    } else if (envPreset === "daylight") {
      mat.uniforms.uColor.value.set("#EBF6FF");
      mat.uniforms.uIntensity.value = 0.075;
    } else {
      mat.uniforms.uColor.value.set("#F4F8FF");
      mat.uniforms.uIntensity.value = 0.1;
    }
  });

  if (!visible) return null;

  const isGolden = envPreset === "golden-hour";

  return (
    <group>
      {/* Primary Overhead / Sun Volumetric Shaft */}
      <mesh
        position={isGolden ? [1.8, 3.8, -1.6] : [-0.4, 4.1, -0.5]}
        rotation={isGolden ? [0.32, 0.2, -0.45] : [0.08, 0, -0.14]}
        material={mat}
      >
        <cylinderGeometry args={[1.15, 2.95, 8.2, 32, 1, true]} />
      </mesh>
      {/* Secondary Fill Shaft */}
      <mesh
        position={isGolden ? [-1.6, 3.6, 1.4] : [1.3, 4.0, 1.1]}
        rotation={isGolden ? [0.28, 0.1, -0.42] : [-0.08, 0, 0.16]}
        material={mat}
      >
        <cylinderGeometry args={[0.9, 2.35, 7.8, 28, 1, true]} />
      </mesh>
    </group>
  );
}

/**
 * Suspended IRL Atmospheric Dust / Light Motes drifting gently through the volumetric beams.
 */
export function AtmosphericParticles({
  envPreset,
  visible,
  reducedMotion,
}: {
  envPreset: EnvironmentPresetId;
  visible: boolean;
  reducedMotion: boolean;
}) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, phases } = useMemo(() => {
    const count = 160;
    const pos = new Float32Array(count * 3);
    const ph = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution inside the showroom air volume
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233 + 1.7) * 43758.5453;
      const s3 = Math.sin(i * 39.425 + 4.3) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      pos[i * 3] = (r1 - 0.5) * 9.5;
      pos[i * 3 + 1] = 0.25 + r2 * 4.2;
      pos[i * 3 + 2] = (r3 - 0.5) * 9.5;
      ph[i] = r1 * Math.PI * 2;
    }
    return { positions: pos, phases: ph };
  }, []);

  useFrame(({ clock }) => {
    if (!visible || reducedMotion || !pointsRef.current) return;
    const geom = pointsRef.current.geometry;
    const posAttr = geom.getAttribute("position") as THREE.BufferAttribute;
    const t = clock.getElapsedTime();
    for (let i = 0; i < phases.length; i++) {
      const y = posAttr.getY(i);
      const nextY = y + 0.0014 + Math.sin(t * 0.6 + phases[i]) * 0.0008;
      posAttr.setY(i, nextY > 4.5 ? 0.3 : nextY);
    }
    posAttr.needsUpdate = true;
  });

  if (!visible) return null;

  const moteColor =
    envPreset === "golden-hour"
      ? "#FFE0B2"
      : envPreset === "daylight"
        ? "#FFFFFF"
        : "#E6F0FA";

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color={moteColor}
        size={0.032}
        sizeAttenuation
        transparent
        opacity={0.42}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/**
 * Full IRL Post-Processing Stack:
 * - N8AO real-time Screen-Space Ambient Occlusion
 * - Physical HDR Bloom for LED DRLs & Pixel Tail Lamps
 * - Real-Time Camera-Velocity Motion Blur
 * - ACES Filmic Tone Mapping + subtle lens Vignette
 */
export function IrlPostProcessing({
  enableUltraFx,
  enableMotionBlur,
  inPov = false,
}: {
  enableUltraFx: boolean;
  enableMotionBlur: boolean;
  inPov?: boolean;
}) {
  if (!enableUltraFx) return null;

  return (
    <EffectComposer multisampling={4}>
      <N8AO
        aoRadius={inPov ? 0.28 : 0.62}
        distanceFalloff={inPov ? 0.85 : 1.2}
        intensity={inPov ? 2.5 : 2.1}
        color="#111317"
        halfRes={!inPov}
      />
      <Bloom
        mipmapBlur
        luminanceThreshold={inPov ? 1.05 : 1.1}
        luminanceSmoothing={0.22}
        intensity={inPov ? 0.34 : 0.42}
      />
      <CameraMotionBlurPass enabled={enableMotionBlur} />
      <Vignette offset={0.34} darkness={inPov ? 0.22 : 0.28} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
