"use client";

import { useRef, useState, useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// Seedable pseudo-random number generator to ensure React component purity
function createRandom(seed = 42) {
  let s = seed;
  return function () {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// ─── Camera Rig for Mouse Parallax ──────────────────────────────────────────
function CameraRig() {
  const { camera, pointer } = useThree();
  const targetPosition = useRef(new THREE.Vector3(0, 5, 15));
  const currentLookAt = useRef(new THREE.Vector3(0, 0, 0));
  const targetLookAt = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(() => {
    // Calculate target camera position based on pointer (-1 to 1)
    // Scale pointer effect for subtle parallax
    const xOffset = pointer.x * 3.5;
    const yOffset = pointer.y * 2.5;

    targetPosition.current.set(xOffset, 5 + yOffset, 15);
    camera.position.lerp(targetPosition.current, 0.05);

    // Look slightly towards where the pointer is pointing
    targetLookAt.current.set(xOffset * 0.5, 0, -yOffset * 0.5);
    currentLookAt.current.lerp(targetLookAt.current, 0.05);
    camera.lookAt(currentLookAt.current);
  });

  return null;
}

// ─── Floating Particles ───────────────────────────────────────────────────────
function Particles({ count = 80 }) {
  const pointsRef = useRef<THREE.Points>(null);

  const [positions, speeds] = useMemo(() => {
    const random = createRandom(101);
    const pos = new Float32Array(count * 3);
    const sp = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // Spread particles across a wide 3D space
      pos[i * 3] = (random() - 0.5) * 35;
      pos[i * 3 + 1] = random() * 15 - 2;
      pos[i * 3 + 2] = (random() - 0.5) * 25;
      sp[i] = 0.01 + random() * 0.02;
    }
    return [pos, sp];
  }, [count]);

  useFrame(() => {
    if (!pointsRef.current) return;
    const geo = pointsRef.current.geometry;
    const posArray = geo.attributes.position.array as Float32Array;

    for (let i = 0; i < count; i++) {
      // Rise upward
      posArray[i * 3 + 1] += speeds[i];
      // Reset if too high
      if (posArray[i * 3 + 1] > 13) {
        posArray[i * 3 + 1] = -2;
        posArray[i * 3] = (Math.random() - 0.5) * 35;
      }
    }
    geo.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#0097a7"
        size={0.08}
        transparent
        opacity={0.4}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

// ─── Low Poly City Skyline Primitives ───────────────────────────────────────
interface BuildingData {
  id: number;
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  wireframe: boolean;
}

function CitySkyline() {
  const gridWidth = 9;
  const gridDepth = 6;
  const spacing = 3.5;

  const buildings = useMemo(() => {
    const random = createRandom(202);
    const list: BuildingData[] = [];
    let idCounter = 0;

    for (let x = 0; x < gridWidth; x++) {
      for (let z = 0; z < gridDepth; z++) {
        // Leave central pathways clear for design layout
        if (Math.abs(x - (gridWidth - 1) / 2) < 1 && z < 2) continue;

        // Position coordinates
        const xPos = (x - (gridWidth - 1) / 2) * spacing + (random() - 0.5) * 0.6;
        const zPos = -z * spacing - 2 + (random() - 0.5) * 0.6;

        // Height builds up towards back rows
        const baseHeight = 1.5 + (gridDepth - z) * 1.8;
        const scaleY = baseHeight + random() * 3.5;
        const scaleX = 1.0 + random() * 0.8;
        const scaleZ = 1.0 + random() * 0.8;

        // Choose between deep primary teal accent or soft secondary teal highlights
        const color = random() > 0.4 ? "#0097a7" : "#00bcd4";
        const wireframe = random() > 0.85;

        list.push({
          id: idCounter++,
          position: [xPos, scaleY / 2 - 2, zPos], // Offset base below camera floor level
          scale: [scaleX, scaleY, scaleZ],
          color,
          wireframe,
        });
      }
    }
    return list;
  }, []);

  return (
    <group>
      {buildings.map((b) => (
        <mesh key={b.id} position={b.position} scale={b.scale}>
          <boxGeometry />
          <meshStandardMaterial
            color={b.color}
            roughness={0.2}
            metalness={0.1}
            transparent
            opacity={0.7}
            wireframe={b.wireframe} // Add a few wireframe buildings for wire mesh aesthetic
          />
        </mesh>
      ))}
    </group>
  );
}

// ─── Main Wrapper ────────────────────────────────────────────────────────────
export default function Hero3DBackground() {
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    // Check accessibility reduced-motion setting and screen size
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isMobile = window.innerWidth < 768;

    if (!mediaQuery.matches && !isMobile) {
      setShouldRender(true);
    }
  }, []);

  if (!shouldRender) {
    // Fall back to pure CSS background
    return <div className="absolute inset-0 bg-hero-gradient" aria-hidden="true" />;
  }

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden select-none pointer-events-none z-0 bg-hero-gradient">
      <div className="w-full h-full opacity-60">
        <Canvas
          camera={{ position: [0, 5, 15], fov: 50 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.45} />
          <pointLight position={[10, 15, 10]} intensity={1.5} color="#00bcd4" />
          <directionalLight position={[-5, 8, 5]} intensity={0.8} color="#e0f7fa" />

          {/* Floating Skyline Mesh */}
          CitySkyline
          <CitySkyline />

          {/* Sparkles Rise particles */}
          <Particles count={70} />

          {/* Smooth camera parallax handler */}
          <CameraRig />
        </Canvas>
      </div>
    </div>
  );
}
