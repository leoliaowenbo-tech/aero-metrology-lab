'use client';

/**
 * 3D Metrology Laboratory Environment:
 * - Grade 00 Granite Surface Plate (top face strictly at Y = 0)
 * - PMREM RoomEnvironment studio reflections for realistic stainless steel & chrome
 * - Smooth camera preset interpolation that yields to user OrbitControls immediately
 */

import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Grid, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { MetrologyWorkbenchState } from '@/core/metrology';
import { createGranitePlateTextures } from './materials';

type OrbitControlsHandle = ComponentRef<typeof OrbitControls>;

const CAMERA_PRESETS: Record<
  MetrologyWorkbenchState['cameraPreset'],
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  bench: { pos: [145, 115, 195], target: [0, 32, 0] },
  workpiece: { pos: [84, 86, 138], target: [-6, 46, 0] },
  scale_closeup: { pos: [52, 46, 54], target: [47, 43, 0] },
  top: { pos: [0, 240, 25], target: [0, 20, 0] },
};

export function CameraRig({
  preset,
  closeupOverride,
  orbitEnabled = true,
}: {
  preset: MetrologyWorkbenchState['cameraPreset'];
  closeupOverride?: { pos: [number, number, number]; target: [number, number, number] };
  orbitEnabled?: boolean;
}) {
  const controlsRef = useRef<OrbitControlsHandle | null>(null);
  const { camera } = useThree();
  const isAnimatingRef = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.bench.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.bench.target));

  useEffect(() => {
    const cfg =
      preset === 'scale_closeup' && closeupOverride
        ? closeupOverride
        : CAMERA_PRESETS[preset];
    desiredPos.current.set(...cfg.pos);
    desiredTarget.current.set(...cfg.target);
    isAnimatingRef.current = true;
  }, [preset, closeupOverride]);

  useFrame((_, delta) => {
    if (!isAnimatingRef.current || !controlsRef.current) return;
    const t = 1 - Math.exp(-delta * 6.5);
    camera.position.lerp(desiredPos.current, t);
    controlsRef.current.target.lerp(desiredTarget.current, t);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.3 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.3
    ) {
      isAnimatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.07}
      minDistance={22}
      maxDistance={520}
      maxPolarAngle={Math.PI * 0.495}
      onStart={() => {
        // Yield camera preset lerp immediately when user grabs the viewport
        isAnimatingRef.current = false;
      }}
    />
  );
}

export function LabEnvironment({
  cameraPreset,
  closeupOverride,
  orbitEnabled = true,
}: {
  cameraPreset: MetrologyWorkbenchState['cameraPreset'];
  closeupOverride?: { pos: [number, number, number]; target: [number, number, number] };
  orbitEnabled?: boolean;
}) {
  const granite = useMemo(() => createGranitePlateTextures(), []);

  useEffect(() => {
    return () => {
      granite.map.dispose();
      granite.roughnessMap.dispose();
    };
  }, [granite]);

  return (
    <>
      <color attach="background" args={['#eef2f6']} />
      <fog attach="fog" args={['#eef2f6', 480, 1100]} />

      <CameraRig
        preset={cameraPreset}
        closeupOverride={closeupOverride}
        orbitEnabled={orbitEnabled}
      />

      {/* Studio Metrology Lighting */}
      <ambientLight intensity={0.45} />
      <directionalLight
        position={[140, 260, 160]}
        intensity={1.9}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0002}
        shadow-camera-near={40}
        shadow-camera-far={700}
        shadow-camera-left={-240}
        shadow-camera-right={240}
        shadow-camera-top={240}
        shadow-camera-bottom={-240}
      />
      <directionalLight position={[-150, 120, -120]} intensity={0.7} color="#dbeafe" />

      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="rect" intensity={2.2} position={[0, 5, -9]} scale={[12, 5, 1]} />
          <Lightformer form="rect" intensity={1.4} position={[-6, 3, 4]} scale={[8, 4, 1]} />
          <Lightformer form="rect" intensity={1.8} position={[6, 4, 4]} scale={[8, 4, 1]} />
        </group>
      </Environment>

      {/* Grade 00 Granite Surface Plate: top surface lies exactly at Y = 0 */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, -16, 0]} receiveShadow>
          <boxGeometry args={[420, 32, 280]} />
          <meshStandardMaterial
            map={granite.map}
            roughnessMap={granite.roughnessMap}
            roughness={0.58}
            metalness={0.08}
          />
        </mesh>

        {/* Brushed Steel Workbench Trim Frame */}
        <mesh position={[0, -35, 0]} receiveShadow>
          <boxGeometry args={[444, 6, 304]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
        </mesh>

        {/* Precision Reference Grid on Granite Plate (10 mm minor / 50 mm major) */}
        <Grid
          position={[0, 0.05, 0]}
          args={[410, 270]}
          cellSize={10}
          cellThickness={0.5}
          cellColor="#475569"
          sectionSize={50}
          sectionThickness={1}
          sectionColor="#0284c7"
          fadeDistance={460}
          fadeStrength={1}
        />

        <ContactShadows
          position={[0, 0.08, 0]}
          frames={1}
          resolution={256}
          opacity={0.35}
          scale={360}
          blur={1.8}
          far={120}
        />
      </group>
    </>
  );
}
