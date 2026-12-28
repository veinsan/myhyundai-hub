"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { PlacedCargoItem } from "./cargoPlacement";

/**
 * Detailed physical 3D family cargo objects (curved 19L water jugs, beveled spinner luggage,
 * tubular folded stroller, twin grocery crates, family cooler).
 */
export function CargoMesh3D({ placed }: { placed: PlacedCargoItem }) {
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
                color={overflows ? "#B91C1C" : "#00AAD2"}
                roughness={0.12}
                metalness={0.05}
                clearcoat={0.9}
                transparent
                opacity={0.82}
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
