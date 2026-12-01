import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

export const RestaurantCloche = () => {
  const groupRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const orbsRef = useRef([]);

  useFrame((state, delta) => {
    // Gentle continuous rotation
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.2;
    }

    // Counter-rotating luxury golden orbital rings
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.35;
      ring1Ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.2;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.25;
      ring2Ref.current.rotation.y = Math.cos(state.clock.elapsedTime * 0.4) * 0.3;
    }
  });

  return (
    <Float speed={2.2} rotationIntensity={0.3} floatIntensity={0.6}>
      <group ref={groupRef} position={[0, -0.2, 0]}>
        {/* Tray Base / Silver Platter */}
        <mesh position={[0, -0.8, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[2.1, 2.3, 0.12, 64]} />
          <meshStandardMaterial
            color="#EAE5F5"
            metalness={0.9}
            roughness={0.15}
          />
        </mesh>

        {/* Platter Inner Lip */}
        <mesh position={[0, -0.72, 0]} receiveShadow castShadow>
          <torusGeometry args={[1.9, 0.06, 16, 64]} />
          <meshStandardMaterial
            color="#D8B4E2"
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>

        {/* Cloche Dome Shell */}
        <mesh position={[0, -0.3, 0]} castShadow receiveShadow>
          <sphereGeometry args={[1.65, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial
            color="#F4EDFA"
            metalness={0.88}
            roughness={0.12}
            envMapIntensity={1.2}
          />
        </mesh>

        {/* Cloche Lower Trim Band (Burgundy Accent Ring) */}
        <mesh position={[0, -0.3, 0]} castShadow>
          <torusGeometry args={[1.66, 0.05, 16, 64]} />
          <meshStandardMaterial
            color="#720F2A"
            metalness={0.6}
            roughness={0.3}
          />
        </mesh>

        {/* Dome Crown Finial Neck */}
        <mesh position={[0, 1.4, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.25, 0.2, 32]} />
          <meshStandardMaterial
            color="#DB2777"
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>

        {/* Dome Crown Finial Sphere (Handle) */}
        <mesh position={[0, 1.6, 0]} castShadow>
          <sphereGeometry args={[0.22, 32, 32]} />
          <meshStandardMaterial
            color="#720F2A"
            metalness={0.9}
            roughness={0.15}
          />
        </mesh>

        {/* Golden Gastro Halo Ring 1 */}
        <mesh ref={ring1Ref} position={[0, 0.2, 0]}>
          <torusGeometry args={[2.5, 0.02, 16, 100]} />
          <meshStandardMaterial
            color="#F59E0B"
            metalness={0.95}
            roughness={0.1}
            emissive="#B45309"
            emissiveIntensity={0.2}
          />
        </mesh>

        {/* Magenta Gastro Halo Ring 2 */}
        <mesh ref={ring2Ref} position={[0, 0.2, 0]}>
          <torusGeometry args={[2.8, 0.015, 16, 100]} />
          <meshStandardMaterial
            color="#DB2777"
            metalness={0.8}
            roughness={0.2}
            emissive="#9D174D"
            emissiveIntensity={0.3}
          />
        </mesh>

        {/* Floating Gourmet Culinary Orbs */}
        {/* Truffle Orb 1 */}
        <mesh position={[1.8, 0.9, 0.8]} castShadow>
          <sphereGeometry args={[0.22, 32, 32]} />
          <meshStandardMaterial
            color="#5A0D23"
            metalness={0.4}
            roughness={0.6}
          />
        </mesh>

        {/* Golden Berry Orb 2 */}
        <mesh position={[-1.7, 0.4, 1.2]} castShadow>
          <sphereGeometry args={[0.18, 32, 32]} />
          <meshStandardMaterial
            color="#F59E0B"
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Magenta Essence Orb 3 */}
        <mesh position={[0.8, 1.8, -0.9]} castShadow>
          <sphereGeometry args={[0.15, 32, 32]} />
          <meshStandardMaterial
            color="#DB2777"
            metalness={0.6}
            roughness={0.3}
            emissive="#DB2777"
            emissiveIntensity={0.4}
          />
        </mesh>

        {/* Pearl Orb 4 */}
        <mesh position={[-1.2, 1.5, -0.6]} castShadow>
          <sphereGeometry args={[0.14, 32, 32]} />
          <meshStandardMaterial
            color="#FAF5FF"
            metalness={0.95}
            roughness={0.1}
          />
        </mesh>
      </group>
    </Float>
  );
};
