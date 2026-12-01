import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { RestaurantCloche } from './RestaurantCloche';

// Mouse Parallax Controller
const ParallaxRig = ({ children }) => {
  const outerGroup = useRef();

  useFrame((state) => {
    // Smooth lerp based on mouse / pointer position
    const targetX = (state.pointer.x * Math.PI) / 10;
    const targetY = (state.pointer.y * Math.PI) / 12;

    if (outerGroup.current) {
      outerGroup.current.rotation.y = THREE.MathUtils.lerp(
        outerGroup.current.rotation.y,
        targetX,
        0.05
      );
      outerGroup.current.rotation.x = THREE.MathUtils.lerp(
        outerGroup.current.rotation.x,
        -targetY,
        0.05
      );
    }
  });

  return <group ref={outerGroup}>{children}</group>;
};

export const RestaurantHeroScene = () => {
  return (
    <div className="w-full h-full relative cursor-grab active:cursor-grabbing select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        className="w-full h-full"
      >
        <PerspectiveCamera makeDefault position={[0, 0.4, 6]} fov={45} />

        {/* Studio Soft Lighting */}
        <ambientLight intensity={0.8} />
        
        {/* Main Key Light */}
        <directionalLight
          position={[5, 8, 5]}
          intensity={1.5}
          castShadow
          shadow-mapSize={1024}
          shadow-bias={-0.0001}
        />

        {/* Burgundy/Magenta Rim Light */}
        <pointLight position={[-4, 2, -2]} intensity={2.0} color="#DB2777" />

        {/* Warm Golden Fill Light */}
        <pointLight position={[3, -2, 2]} intensity={1.2} color="#F59E0B" />

        {/* Cloche & Floating Elements with Mouse Parallax */}
        <ParallaxRig>
          <RestaurantCloche />
        </ParallaxRig>

        {/* Realistic Floor Contact Shadow */}
        <ContactShadows
          position={[0, -1.9, 0]}
          opacity={0.45}
          scale={7}
          blur={2.4}
          far={4}
          color="#380514"
        />
      </Canvas>
    </div>
  );
};
