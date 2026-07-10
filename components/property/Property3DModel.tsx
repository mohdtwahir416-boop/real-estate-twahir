"use client";

import { useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Center } from "@react-three/drei";

function HouseModel({ propertyType = "apartment" }) {
  const isVilla = propertyType === "villa";
  const isCommercial = propertyType === "commercial";

  return (
    <group rotation={[0, Math.PI / 4, 0]}>
      {/* ─── Ground Base ─── */}
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[6, 0.2, 6]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
      </mesh>

      {/* ─── Villa Primitive ─── */}
      {isVilla && (
        <group>
          {/* Main House Body */}
          <mesh position={[0, 1.25, 0]}>
            <boxGeometry args={[4, 2.5, 3.5]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>

          {/* Roof */}
          <mesh position={[0, 3.0, 0]} rotation={[0, 0, 0]}>
            <coneGeometry args={[3.2, 1.5, 4]} />
            <meshStandardMaterial color="#0097a7" roughness={0.4} flatShading />
          </mesh>

          {/* Door */}
          <mesh position={[0, 0.6, 1.76]}>
            <boxGeometry args={[0.8, 1.2, 0.05]} />
            <meshStandardMaterial color="#334155" roughness={0.7} />
          </mesh>

          {/* Windows */}
          <mesh position={[-1.2, 1.4, 1.76]}>
            <boxGeometry args={[0.8, 0.8, 0.05]} />
            <meshStandardMaterial color="#26c6da" emissive="#00acc1" emissiveIntensity={0.5} roughness={0.1} />
          </mesh>
          <mesh position={[1.2, 1.4, 1.76]}>
            <boxGeometry args={[0.8, 0.8, 0.05]} />
            <meshStandardMaterial color="#26c6da" emissive="#00acc1" emissiveIntensity={0.5} roughness={0.1} />
          </mesh>

          {/* Chimney */}
          <mesh position={[1.2, 2.8, -0.6]}>
            <boxGeometry args={[0.4, 1.2, 0.4]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
          </mesh>
        </group>
      )}

      {/* ─── Commercial Skyscraper Primitive ─── */}
      {isCommercial && (
        <group>
          {/* Glass Tower Body */}
          <mesh position={[0, 2.5, 0]}>
            <boxGeometry args={[3.2, 5.0, 3.2]} />
            <meshStandardMaterial color="#00bcd4" transparent opacity={0.8} roughness={0.1} metalness={0.9} />
          </mesh>

          {/* Steel Frame Pillars */}
          <mesh position={[1.65, 2.5, 1.65]}>
            <boxGeometry args={[0.15, 5.0, 0.15]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[-1.65, 2.5, 1.65]}>
            <boxGeometry args={[0.15, 5.0, 0.15]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[1.65, 2.5, -1.65]}>
            <boxGeometry args={[0.15, 5.0, 0.15]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[-1.65, 2.5, -1.65]}>
            <boxGeometry args={[0.15, 5.0, 0.15]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
          </mesh>

          {/* Roof Heliport Deck */}
          <mesh position={[0, 5.05, 0]}>
            <boxGeometry args={[3.4, 0.1, 3.4]} />
            <meshStandardMaterial color="#475569" roughness={0.7} />
          </mesh>
        </group>
      )}

      {/* ─── Standard Apartment Primitive (Default) ─── */}
      {!isVilla && !isCommercial && (
        <group>
          {/* Main Apartment Block Floor 1 */}
          <mesh position={[0, 1.0, 0]}>
            <boxGeometry args={[4.2, 2.0, 4.2]} />
            <meshStandardMaterial color="#ffffff" roughness={0.6} />
          </mesh>
          {/* Apartment Block Floor 2 */}
          <mesh position={[0, 3.0, 0]}>
            <boxGeometry args={[4.2, 2.0, 4.2]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>

          {/* Balconies */}
          <mesh position={[0, 1.8, 2.15]}>
            <boxGeometry args={[2.5, 0.4, 0.5]} />
            <meshStandardMaterial color="#0097a7" roughness={0.3} />
          </mesh>
          <mesh position={[0, 3.8, 2.15]}>
            <boxGeometry args={[2.5, 0.4, 0.5]} />
            <meshStandardMaterial color="#0097a7" roughness={0.3} />
          </mesh>

          {/* Sliding Glass Doors */}
          <mesh position={[0, 1.0, 2.11]}>
            <boxGeometry args={[1.8, 1.2, 0.05]} />
            <meshStandardMaterial color="#26c6da" emissive="#00acc1" emissiveIntensity={0.4} roughness={0.1} />
          </mesh>
          <mesh position={[0, 3.0, 2.11]}>
            <boxGeometry args={[1.8, 1.2, 0.05]} />
            <meshStandardMaterial color="#26c6da" emissive="#00acc1" emissiveIntensity={0.4} roughness={0.1} />
          </mesh>
        </group>
      )}

      {/* ─── Garden Accent Elements ─── */}
      <group position={[-2.2, 0.4, 2.2]}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 0.8, 8]} />
          <meshStandardMaterial color="#78350f" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <sphereGeometry args={[0.5, 8, 8]} />
          <meshStandardMaterial color="#0d9488" roughness={0.9} flatShading />
        </mesh>
      </group>
    </group>
  );
}

export default function Property3DModel({ propertyType = "apartment" }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-full h-80 bg-gray-50 flex items-center justify-center rounded-xl animate-pulse border border-gray-100">
        <p className="text-sm text-gray-400">Loading 3D viewport canvas...</p>
      </div>
    );
  }

  return (
    <div className="w-full card p-4 bg-white border border-gray-200/50 shadow-card">
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
        <div>
          <h2 className="text-lg font-heading font-600 text-gray-900">Interactive 3D Virtual Tour</h2>
          <p className="text-xs text-gray-400">Drag to rotate the model, pinch or scroll to zoom</p>
        </div>
        <span className="badge badge-accent">Interactive 3D</span>
      </div>

      <div className="w-full h-80 bg-slate-50/50 rounded-xl overflow-hidden relative border border-gray-200/40">
        <Canvas camera={{ position: [8, 8, 8], fov: 40 }} gl={{ antialias: true }}>
          <ambientLight intensity={0.6} />
          <directionalLight position={[10, 15, 5]} intensity={1.2} color="#ffffff" castShadow />
          <pointLight position={[-10, 8, -10]} intensity={0.5} color="#e0f7fa" />

          <Center>
            <HouseModel propertyType={propertyType} />
          </Center>

          <OrbitControls
            enableZoom={true}
            enablePan={false}
            minDistance={4}
            maxDistance={15}
            maxPolarAngle={Math.PI / 2.1} // Prevent looking directly underneath ground
          />
        </Canvas>
      </div>
    </div>
  );
}
