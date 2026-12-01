import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import * as THREE from "three";
import type { SectionId } from "../data";
import CameraRig from "./CameraRig";
import Room from "./Room";

export default function Scene({ section, night }: { section: SectionId; night: boolean }) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ fov: 30, near: 0.1, far: 60, position: [7.6, 5.3, 9.6] }}
      gl={{ antialias: true, toneMapping: THREE.NoToneMapping }}
      onCreated={({ gl }) => {
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
      }}
    >
      <color attach="background" args={[night ? "#171a2c" : "#f3f1fa"]} />
      <ambientLight intensity={night ? 0.95 : 1.15} color={night ? "#b4bcff" : "#ffffff"} />
      <hemisphereLight args={night ? ["#8a95e6", "#4a3f66", 0.8] : ["#f6f3ff", "#e6dcc8", 0.7]} />
      <directionalLight
        position={[5, 8, 6]}
        intensity={night ? 0.9 : 1.5}
        color={night ? "#a9b8ff" : "#ffffff"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />
      <pointLight position={[0.2, 2.4, -1.2]} intensity={night ? 9 : 6} distance={night ? 7 : 5} color={night ? "#ffc58a" : "#ffe6c9"} />
      {night && <pointLight position={[-0.2, 1.9, -1.6]} intensity={3} distance={4} color="#8fb4ff" />}
      <Suspense fallback={null}>
        <Room />
      </Suspense>
      <CameraRig section={section} />
    </Canvas>
  );
}
