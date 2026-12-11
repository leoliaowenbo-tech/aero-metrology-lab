'use client';

/**
 * Phase C: Dedicated Industrial CAD 3D Scenes for Task 2
 * (航空轴承故障精密诊断 — Steps 0, 1, 2, 4; Step 3 uses MetrologyWorkbench).
 *
 * Uses OpenCASCADE 8.0 B-rep CAD meshes (.glb, 1 unit = 1 mm):
 * - Step 0: Fault Morphology Anatomy (Pitting Spall / Fretting Wear / Trilobe Misalignment)
 * - Step 1: Targeted Metrology Zone & Probe Visualization (Dimension / Roundness / Roughness / Morphology)
 * - Step 2: Precision Metrology Instrument Inspection Stage (Dial Indicator + 3-Jaw Chuck / Micrometer / Profilometer / Caliper)
 * - Step 4: Full Industrial Bearing Fault Simulation Test Rig (VFD Motor + Coupling + Flywheel + Pedestal + 6206 Bearing + IEPE Accelerometer + BNC DAQ)
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  Line,
  OrbitControls,
  useGLTF,
} from '@react-three/drei';
import * as THREE from 'three';
import { CalloutSprite3D } from './CalloutSprite3D';
import type {
  DefectPinEvalResult,
  SensorMountLocation,
  Task2FaultKind,
} from '@/core/metrology';

export interface DiagnosisStageCanvasProps {
  readonly stepIndex: number; // 0, 1, 2, or 4
  readonly faultKind: Task2FaultKind;
  readonly metricKind: string;
  readonly toolKind: string;
  readonly testRigRpm: number;
  readonly sensorMount?: SensorMountLocation;
  readonly bncConnected?: boolean;
  readonly defectPinResult?: DefectPinEvalResult | null;
  readonly onDefectPinClick?: (localPosMm: readonly [number, number, number]) => void;
  readonly isExploded: boolean;
  readonly isSpinning: boolean;
  readonly showLabels: boolean;
}

const RIG_PATHS = {
  bearing: '/models/parts/occt_bearing_6206.glb',
  chuck: '/models/parts/bench_3jaw_chuck.glb',
  bed: '/models/parts/occt_test_rig_bed.glb',
  motor: '/models/parts/occt_test_rig_motor.glb',
  pedestal: '/models/parts/occt_test_rig_pedestal.glb',
  daq: '/models/parts/occt_test_rig_daq.glb',
} as const;

/* ============================================================================
 * STEP 0: 3D Macroscopic Fault Morphology Inspection (ISO 15243)
 * ==========================================================================*/
function FaultAnatomy3D({
  faultKind,
  isExploded,
  isSpinning,
  defectPinResult,
  onDefectPinClick,
}: {
  faultKind: Task2FaultKind;
  isExploded: boolean;
  isSpinning: boolean;
  defectPinResult?: DefectPinEvalResult | null;
  onDefectPinClick?: (localPosMm: readonly [number, number, number]) => void;
}) {
  const gltf = useGLTF(RIG_PATHS.bearing);
  const cloned = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const rootGroupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const clipPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 4), []);

  useEffect(() => {
    const offsets: Record<string, number> = isExploded
      ? { outer_ring: 20, cage: 7, rolling_elements: -7, inner_ring: -20 }
      : { outer_ring: 0, cage: 0, rolling_elements: 0, inner_ring: 0 };

    cloned.traverse((obj) => {
      if (obj.name in offsets) obj.position.z = offsets[obj.name];
      if (obj instanceof THREE.Mesh) {
        const mat = (obj.material as THREE.MeshStandardMaterial).clone();
        const partName = obj.name || obj.parent?.name || '';
        // Cut top half of outer_ring when not exploded so internal raceway fault is visible
        const clip = !isExploded && partName === 'outer_ring';
        mat.clippingPlanes = clip ? [clipPlane] : [];
        mat.side = clip ? THREE.DoubleSide : THREE.FrontSide;
        obj.material = mat;
        obj.castShadow = true;
      }
    });
  }, [cloned, isExploded, clipPlane]);

  useFrame((state, dt) => {
    if (isSpinning) {
      const inner = cloned.getObjectByName('inner_ring');
      const rollers = cloned.getObjectByName('rolling_elements');
      const cage = cloned.getObjectByName('cage');
      if (inner) inner.rotation.z += dt * 1.15;
      if (rollers) rollers.rotation.z += dt * 0.48;
      if (cage) cage.rotation.z += dt * 0.48;
    }
    if (pulseRef.current) {
      const s = 1 + 0.35 * Math.abs(Math.sin(state.clock.elapsedTime * 5.2));
      pulseRef.current.scale.set(s, s, s);
    }
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!onDefectPinClick || !rootGroupRef.current) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const localPt = rootGroupRef.current.worldToLocal(e.point.clone());
    const onWinUp = (ev: PointerEvent) => {
      window.removeEventListener('pointerup', onWinUp);
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) <= 6) {
        onDefectPinClick([localPt.x, localPt.y, localPt.z]);
      }
    };
    window.addEventListener('pointerup', onWinUp);
  };

  return (
    <group
      ref={rootGroupRef}
      rotation={[0.35, -0.45, 0]}
      scale={[1.45, 1.45, 1.45]}
      onPointerDown={handlePointerDown}
    >
      <primitive object={cloned} />

      {/* 3D Laser Pin Marker placed directly at student's clicked surface point */}
      {defectPinResult && (
        <group position={[defectPinResult.clickedPosMm[0], defectPinResult.clickedPosMm[1], defectPinResult.clickedPosMm[2]]}>
          <mesh>
            <sphereGeometry args={[2.3, 16, 16]} />
            <meshStandardMaterial
              color={defectPinResult.hit ? '#10b981' : '#f59e0b'}
              emissive={defectPinResult.hit ? '#059669' : '#d97706'}
              emissiveIntensity={1.5}
            />
          </mesh>
          <mesh position={[0, 0, 10]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 20, 12]} />
            <meshStandardMaterial
              color={defectPinResult.hit ? '#34d399' : '#fbbf24'}
              emissive={defectPinResult.hit ? '#10b981' : '#f59e0b'}
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>
      )}

      {/* Fault Overlay 1: Spalling Pit strictly anchored on Outer Raceway Load Zone */}
      {faultKind === 'pitting' && (() => {
        const zO = isExploded ? 20 : 0;
        return (
          <group position={[0, -25.4, zO]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[3.2, 2.0, 1.8, 18]} />
              <meshStandardMaterial color="#7f1d1d" emissive="#dc2626" emissiveIntensity={0.65} roughness={0.7} />
            </mesh>
            <mesh ref={pulseRef} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[4.4, 0.4, 12, 32]} />
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.1} transparent opacity={0.85} />
            </mesh>
            <CalloutSprite3D
              anchor={[0, 0, 0]}
              labelPos={[18, 12, 0]}
              text="外圈滚道疲劳剥落坑 (Δh=45μm)"
              tone="danger"
              scale={0.72}
            />
          </group>
        );
      })()}

      {/* Fault Overlay 2: Circumferential Fretting Wear Oxide Band strictly on Inner Bore */}
      {faultKind === 'wear' && (() => {
        const zI = isExploded ? -20 : 0;
        return (
          <group position={[0, 0, zI]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[15.15, 15.15, 14.5, 48, 1, true]} />
              <meshStandardMaterial
                color="#9a3412"
                emissive="#c2410c"
                emissiveIntensity={0.45}
                roughness={0.82}
                side={THREE.DoubleSide}
              />
            </mesh>
            <CalloutSprite3D
              anchor={[0, -15.1, 4]}
              labelPos={[18, -22, 4]}
              text="内孔 Ø30 微动氧化磨损带 (Fe₂O₃)"
              tone="danger"
              scale={0.72}
            />
          </group>
        );
      })()}

      {/* Fault Overlay 3: 3-Lobe Trilobe Clamping Distortion strictly on Outer Ring */}
      {faultKind === 'misalignment' && (() => {
        const zO = isExploded ? 20 : 0;
        return (
          <group position={[0, 0, zO]}>
            {[0, 120, 240].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const x = Math.cos(rad) * 35;
              const y = Math.sin(rad) * 35;
              return (
                <mesh key={deg} position={[x, y, 0]} rotation={[0, 0, rad + Math.PI / 2]}>
                  <coneGeometry args={[2.4, 8.0, 16]} />
                  <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.5} />
                </mesh>
              );
            })}
            <mesh>
              <torusGeometry args={[32.2, 0.65, 12, 64]} />
              <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.6} />
            </mesh>
            <CalloutSprite3D
              anchor={[32, 0, 0]}
              labelPos={[22, 24, 0]}
              text="外圈 120° 三爪夹紧三棱圆变形 (C3)"
              tone="danger"
              scale={0.72}
            />
          </group>
        );
      })()}
    </group>
  );
}

/* ============================================================================
 * STEP 1: Targeted Metrology Zone & Probe Visualization
 * ==========================================================================*/
function MetrologyTarget3D({
  metricKind,
  isExploded,
  isSpinning,
}: {
  metricKind: string;
  isExploded: boolean;
  isSpinning: boolean;
}) {
  const gltf = useGLTF(RIG_PATHS.bearing);
  const cloned = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const probeRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const offsets: Record<string, number> = isExploded
      ? { outer_ring: 18, cage: 6, rolling_elements: -6, inner_ring: -18 }
      : { outer_ring: 0, cage: 0, rolling_elements: 0, inner_ring: 0 };
    cloned.traverse((obj) => {
      if (obj.name in offsets) obj.position.z = offsets[obj.name];
    });
  }, [cloned, isExploded]);

  useFrame((state, dt) => {
    if (probeRef.current && isSpinning) {
      if (metricKind === 'roundness') {
        probeRef.current.rotation.z += dt * 1.6;
      } else if (metricKind === 'roughness') {
        probeRef.current.position.z = Math.sin(state.clock.elapsedTime * 2.5) * 5.5;
      }
    }
  });

  const zInner = isExploded ? -18 : 0;
  const zOuter = isExploded ? 18 : 0;

  return (
    <group rotation={[0.32, -0.48, 0]} scale={[1.38, 1.38, 1.38]}>
      <primitive object={cloned} />

      {/* Metric 1: Two-point Diameter Δdmp (Inner Bore) & ΔDmp (Outer OD) — Strictly Ring-Locked */}
      {metricKind === 'dimension' && (
        <group>
          {/* Inner Bore Ø30 Measurement Line */}
          <group position={[0, 0, zInner]}>
            <Line points={[[-15, 0, 0], [15, 0, 0]]} color="#10b981" lineWidth={3} />
            <mesh position={[-13.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[1.3, 3.6, 12]} />
              <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[13.5, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[1.3, 3.6, 12]} />
              <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.6} />
            </mesh>
            <mesh>
              <torusGeometry args={[15.05, 0.55, 14, 48]} />
              <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.65} />
            </mesh>
            <CalloutSprite3D
              anchor={[0, 0, 0]}
              labelPos={[-18, -24, 0]}
              text="内孔两点直径 Ø30 (Δdmp)"
              tone="success"
              scale={0.75}
            />
          </group>
          {/* Outer OD Ø62 Measurement Line */}
          <group position={[0, 0, zOuter]}>
            <Line points={[[-31, 0, 0], [31, 0, 0]]} color="#0284c7" lineWidth={2.5} />
            <CalloutSprite3D
              anchor={[31, 0, 0]}
              labelPos={[14, 24, -12]}
              text="外径两点直径 Ø62 (ΔDmp)"
              tone="accent"
              scale={0.62}
            />
          </group>
        </group>
      )}

      {/* Metric 2: 360° Polar Roundness RONt + Orbiting Dial Probe — Strictly Locked to Inner Ring */}
      {metricKind === 'roundness' && (
        <group position={[0, 0, zInner]}>
          <mesh>
            <torusGeometry args={[15.1, 0.65, 14, 64]} />
            <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.85} />
          </mesh>
          <group ref={probeRef}>
            <mesh position={[12.4, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[1.35, 5.2, 12]} />
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.7} />
            </mesh>
          </group>
          <CalloutSprite3D
            anchor={[0, -15.1, 0]}
            labelPos={[18, -24, 2]}
            text="内孔 360° 极坐标圆度扫查 (RONt / TIR)"
            tone="danger"
            scale={0.72}
          />
        </group>
      )}

      {/* Metric 3: Surface Roughness Ra/Rz Axial Stylus — Strictly Inside Open Inner Bore (Zero Clipping!) */}
      {metricKind === 'roughness' && (
        <group position={[0, 0, zInner]}>
          {/* Axial Scan Track Line along Bottom of Inner Bore */}
          <Line points={[[0, -14.8, -6.5], [0, -14.8, 6.5]]} color="#38bdf8" lineWidth={3} />
          <group ref={probeRef}>
            {/* Diamond Stylus Tip touching Inner Bore Bottom */}
            <mesh position={[0, -12.4, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.9, 4.6, 12]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.8} />
            </mesh>
            {/* Stylus Skid Arm inside Bore */}
            <mesh position={[0, -9.2, 6]}>
              <boxGeometry args={[3.2, 2.6, 14]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
          <CalloutSprite3D
            anchor={[0, -14.8, 4]}
            labelPos={[18, -24, 4]}
            text="触针粗糙度轴向扫描 (Ra/Rz · λc=0.8mm)"
            tone="accent"
            scale={0.72}
          />
        </group>
      )}

      {/* Metric 4: Localized Spall Morphology Laser Profiler — Strictly Locked to Outer Ring Raceway */}
      {metricKind === 'morphology' && (
        <group position={[0, -25.4, zOuter]}>
          {/* Realistic Dark-Crimson Spalling Crater Patch seated flush on Outer Raceway */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[3.4, 2.4, 1.4, 20]} />
            <meshStandardMaterial color="#7f1d1d" emissive="#dc2626" emissiveIntensity={0.75} roughness={0.75} />
          </mesh>
          {/* Crisp Cyan Optical Width/Depth Crosshair Bracket */}
          <Line points={[[-4.5, 0.8, 0], [4.5, 0.8, 0]]} color="#38bdf8" lineWidth={2.5} />
          <Line points={[[0, 0.8, -4.0], [0, 0.8, 4.0]]} color="#38bdf8" lineWidth={2.5} />
          {/* Vertical Confocal Laser Measurement Beam from Open Inner Cavity onto Crater */}
          <Line points={[[0, 14, 0], [0, 0.8, 0]]} color="#10b981" lineWidth={2.5} />
          <mesh position={[0, 15.5, 0]}>
            <boxGeometry args={[5.5, 3.6, 5.5]} />
            <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.28} />
          </mesh>
          <CalloutSprite3D
            anchor={[0, 0.5, 0]}
            labelPos={[18, 12, -8]}
            text="外圈滚道剥落坑激光形貌 (深45μm · 宽3.2mm)"
            tone="danger"
            scale={0.62}
          />
        </group>
      )}
    </group>
  );
}

/* ============================================================================
 * STEP 2: Precision Metrology Instrument Inspection Stage
 * ==========================================================================*/
function MetrologyToolShowcase3D({
  toolKind,
  isSpinning,
}: {
  toolKind: string;
  isSpinning: boolean;
}) {
  const chuckGltf = useGLTF(RIG_PATHS.chuck);
  const bearingGltf = useGLTF(RIG_PATHS.bearing);
  const chuckScene = useMemo(() => chuckGltf.scene.clone(true), [chuckGltf.scene]);
  const bearingScene = useMemo(() => bearingGltf.scene.clone(true), [bearingGltf.scene]);
  const rotRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (rotRef.current && isSpinning) {
      rotRef.current.rotation.y += dt * 0.55;
    }
  });

  if (toolKind === 'outside_micrometer_001') {
    return (
      <group ref={rotRef} rotation={[0.2, -0.35, 0]} scale={[1.25, 1.25, 1.25]}>
        {/* Forged C-Frame */}
        <mesh rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[28, 4.2, 16, 36, Math.PI]} />
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
        </mesh>
        {/* Anvil & Spindle */}
        <mesh position={[-28, 8, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[3.2, 3.2, 12, 24]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.14} />
        </mesh>
        <mesh position={[12, 8, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[3.2, 3.2, 38, 24]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.14} />
        </mesh>
        {/* Graduated Sleeve & Knurled Thimble */}
        <mesh position={[38, 8, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[6.2, 6.2, 24, 32]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[56, 8, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[7.4, 7.4, 22, 32]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.35} />
        </mesh>
        {/* 25 mm Setting Master Rod */}
        <mesh position={[-8, 8, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[3.0, 3.0, 25, 24]} />
          <meshStandardMaterial color="#0284c7" metalness={0.88} roughness={0.18} />
        </mesh>
      </group>
    );
  }

  if (toolKind === 'roughness_profilometer') {
    return (
      <group ref={rotRef} rotation={[0.25, -0.45, 0]} scale={[1.15, 1.15, 1.15]}>
        {/* Bearing Specimen on Granite Block */}
        <mesh position={[0, -24, 0]}>
          <boxGeometry args={[110, 12, 76]} />
          <meshStandardMaterial color="#1e293b" metalness={0.25} roughness={0.55} />
        </mesh>
        <group position={[0, 6, 0]}>
          <primitive object={bearingScene} />
        </group>
        {/* Traverse Drive Unit + Stylus Skid Arm */}
        <mesh position={[44, 28, 0]}>
          <boxGeometry args={[32, 18, 22]} />
          <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[12, 22, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[2.2, 1.6, 36, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
        </mesh>
        <mesh position={[-6, 16, 0]}>
          <coneGeometry args={[1.4, 8, 12]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.7} />
        </mesh>
      </group>
    );
  }

  // Default: Mechanical Dial Indicator + 3-Jaw Precision Rotary Chuck + 6206 Bearing
  return (
    <group position={[-10, -8, 0]} rotation={[0.26, -0.45, 0]} scale={[0.66, 0.66, 0.66]}>
      <group ref={rotRef}>
        <group position={[0, -24, 0]} rotation={[0, 0, Math.PI / 2]}>
          <primitive object={chuckScene} />
        </group>
        <group position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <primitive object={bearingScene} />
        </group>
      </group>
      {/* Magnetic Stand + Dial Indicator Head */}
      <mesh position={[56, -16, 0]}>
        <boxGeometry args={[24, 30, 24]} />
        <meshStandardMaterial color="#b91c1c" metalness={0.65} roughness={0.32} />
      </mesh>
      <mesh position={[56, 26, 0]}>
        <cylinderGeometry args={[3.2, 3.2, 68, 20]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh position={[34, 48, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[2.4, 2.4, 48, 20]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
      </mesh>
      {/* Dial Bezel */}
      <mesh position={[12, 48, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[14, 14, 7, 36]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.4} roughness={0.22} />
      </mesh>
      <mesh position={[12, 31, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 22, 14]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.15} />
      </mesh>
    </group>
  );
}

/* ============================================================================
 * STEP 4: Full Industrial OpenCASCADE Bearing Fault Simulation Test Rig
 * ==========================================================================*/
function BearingFaultTestRig3D({
  testRigRpm,
  faultKind,
  sensorMount = 'pedestal_top',
  bncConnected = true,
  isExploded,
  isSpinning,
}: {
  testRigRpm: number;
  faultKind: Task2FaultKind;
  sensorMount?: SensorMountLocation;
  bncConnected?: boolean;
  isExploded: boolean;
  isSpinning: boolean;
}) {
  const bedGltf = useGLTF(RIG_PATHS.bed);
  const motorGltf = useGLTF(RIG_PATHS.motor);
  const pedGltf = useGLTF(RIG_PATHS.pedestal);
  const daqGltf = useGLTF(RIG_PATHS.daq);
  const bearingGltf = useGLTF(RIG_PATHS.bearing);

  const bedScene = useMemo(() => bedGltf.scene.clone(true), [bedGltf.scene]);
  const motorScene = useMemo(() => motorGltf.scene.clone(true), [motorGltf.scene]);
  const pedScene = useMemo(() => {
    const c = pedGltf.scene.clone(true);
    // Hide baked static sensor so we can animate our movable interactive IEPE sensor
    c.traverse((o) => {
      if (o.name === 'iepe_sensor') o.visible = false;
    });
    return c;
  }, [pedGltf.scene]);
  const daqScene = useMemo(() => daqGltf.scene.clone(true), [daqGltf.scene]);
  const bearingScene = useMemo(() => bearingGltf.scene.clone(true), [bearingGltf.scene]);

  const shaftRef = useRef<THREE.Group>(null);
  const sensorGroupRef = useRef<THREE.Group>(null);
  const pulseBeaconRef = useRef<THREE.Mesh>(null);
  const [impactActive, setImpactActive] = useState(false);
  const impactTimer = useRef(0);

  const explodeY = isExploded ? 26 : 0;

  const sensorTarget = useMemo<{ pos: [number, number, number]; rotX: number }>(() => {
    if (sensorMount === 'pedestal_top') {
      return { pos: [2, 65 + explodeY, 0], rotX: 0 };
    }
    if (sensorMount === 'pedestal_side') {
      return { pos: [2, 18 + explodeY, 50], rotX: Math.PI / 2 };
    }
    if (sensorMount === 'bed_remote') {
      return { pos: [-116, -9, 52], rotX: 0 };
    }
    return { pos: [-44, -9, 58], rotX: 0 };
  }, [sensorMount, explodeY]);

  // Dynamic coaxial BNC cable path from active sensor location to DAQ CH1 jack
  const bncCablePts = useMemo<[number, number, number][]>(() => {
    const [sx, sy, sz] = sensorTarget.pos;
    const tipY = sensorTarget.rotX === 0 ? sy + 11 : sy;
    const tipZ = sensorTarget.rotX === 0 ? sz : sz + 11;
    return [
      [sx, tipY, tipZ],
      [(sx + 82) * 0.35, Math.max(tipY + 12, 36), Math.max(tipZ + 10, 26)],
      [(sx + 82) * 0.72, 22, 30],
      [82, 4, 24],
    ];
  }, [sensorTarget]);

  useFrame((_, dt) => {
    if (sensorGroupRef.current) {
      const k = Math.min(1, dt * 7);
      sensorGroupRef.current.position.lerp(
        new THREE.Vector3(...sensorTarget.pos),
        k,
      );
      sensorGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        sensorGroupRef.current.rotation.x,
        sensorTarget.rotX,
        k,
      );
    }

    if (!isSpinning) return;
    // Scale angular velocity realistically from testRigRpm (300..2400)
    const omega = (testRigRpm / 60) * 0.45;
    if (shaftRef.current) {
      shaftRef.current.rotation.x += dt * omega;
    }
    const inner = bearingScene.getObjectByName('inner_ring');
    const rollers = bearingScene.getObjectByName('rolling_elements');
    const cage = bearingScene.getObjectByName('cage');
    if (inner) inner.rotation.z += dt * omega;
    if (rollers) rollers.rotation.z += dt * omega * 0.42;
    if (cage) cage.rotation.z += dt * omega * 0.42;

    // Trigger visual impact flash scaled by sensor mounting coupling strength
    const bpfoVisualHz = Math.max(1.2, Math.min(8.0, (testRigRpm / 900) * 3.5));
    impactTimer.current += dt * bpfoVisualHz;
    const coupling =
      !bncConnected || sensorMount === 'unmounted'
        ? 0
        : sensorMount === 'pedestal_top'
          ? 1.0
          : sensorMount === 'pedestal_side'
            ? 0.55
            : 0.15;
    const flash = coupling > 0 && Math.sin(impactTimer.current * Math.PI * 2) > 0.72;
    if (pulseBeaconRef.current) {
      const mat = pulseBeaconRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = flash ? 2.4 * coupling : 0.2;
      const sc = flash ? 1.0 + 0.45 * coupling : 1.0;
      pulseBeaconRef.current.scale.set(sc, sc, sc);
    }
    if (flash !== impactActive) setImpactActive(flash);
  });

  return (
    <group position={[-10, -14, 0]} rotation={[0.2, -0.34, 0]} scale={[0.47, 0.47, 0.47]}>
      {/* 1. T-Slot Cast-Iron Vibration Test Bed */}
      <group position={[0, -24, 0]}>
        <primitive object={bedScene} />
      </group>

      {/* 2. VFD 3-Phase Induction Motor + Flexible Jaw Coupling */}
      <group position={[-124, 18, 0]}>
        <primitive object={motorScene} />
      </group>

      {/* 3. Rotating Main Drive Shaft + Balancing Flywheel Disc */}
      <group ref={shaftRef} position={[0, 18, 0]}>
        <mesh position={[-10, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[14.8, 14.8, 146, 36]} />
          <meshStandardMaterial color="#dce3ec" metalness={0.94} roughness={0.14} />
        </mesh>
        <mesh position={[-42, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[38, 38, 11, 48]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.28} />
        </mesh>
      </group>

      {/* 4. Test Bearing (6206/6205) Coaxially Mounted at X = +2, Y = 18 */}
      <group position={[2, 18, 0]} rotation={[0, Math.PI / 2, 0]}>
        <primitive object={bearingScene} />
      </group>

      {/* 5. Split-Cap Test Bearing Pedestal */}
      <group position={[2, 18 + explodeY, 0]}>
        <primitive object={pedScene} />
      </group>

      {/* 5b. Movable Interactive IEPE Piezoelectric Accelerometer Sensor */}
      <group ref={sensorGroupRef} position={sensorTarget.pos}>
        <mesh>
          <cylinderGeometry args={[5.5, 5.5, 13, 6]} />
          <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[0, 8.5, 0]}>
          <cylinderGeometry args={[2.8, 2.8, 5, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
        </mesh>
        <mesh ref={pulseBeaconRef} position={[0, 13, 0]}>
          <sphereGeometry args={[3.8, 16, 16]} />
          <meshStandardMaterial
            color={!bncConnected || sensorMount === 'unmounted' ? '#64748b' : faultKind === 'pitting' ? '#ef4444' : '#f59e0b'}
            emissive={!bncConnected || sensorMount === 'unmounted' ? '#334155' : '#ef4444'}
            emissiveIntensity={0.35}
          />
        </mesh>
      </group>

      {/* 6. Industrial BNC DAQ + VFD Speed Controller Cabinet */}
      <group position={[96, -2, 6]}>
        <primitive object={daqScene} />
      </group>

      {/* 7. Dynamic Coaxial BNC Sensor Cable (visible only when plugged in!) */}
      {bncConnected && sensorMount !== 'unmounted' && (
        <Line points={bncCablePts} color="#0f172a" lineWidth={3.0} />
      )}

      {/* 8. Translucent Acrylic Safety Guard Frame */}
      <group position={[-44, 24 + explodeY * 1.4, 0]}>
        <mesh>
          <boxGeometry args={[218, 86, 118]} />
          <meshStandardMaterial
            color="#e2e8f0"
            transparent
            opacity={0.12}
            roughness={0.1}
            depthWrite={false}
          />
        </mesh>
        {/* Top Safety Amber Trim Frame */}
        <mesh position={[0, 43, 59]}>
          <boxGeometry args={[218, 2.6, 2.6]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0, 43, -59]}>
          <boxGeometry args={[218, 2.6, 2.6]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

function getTask2Hud(
  stepIndex: number,
  faultKind: Task2FaultKind,
  metricKind: string,
  toolKind: string,
  testRigRpm: number,
): { sourceTag: string; badges: { label: string; tone: 'default' | 'accent' | 'danger' | 'success' }[] } {
  if (stepIndex === 0) {
    const label =
      faultKind === 'pitting'
        ? '外圈滚道疲劳点蚀剥落坑 (Spalling · 红色脉冲区)'
        : faultKind === 'wear'
          ? '内孔周向微动氧化磨损带 (Fe2O3 褐红磨痕)'
          : '三爪过紧/偏斜三棱圆变形 (120° 周期力矢量)';
    return {
      sourceTag: 'OpenCASCADE 8.0 B-rep CAD · 返修 6205/6206 轴承失效形貌勘验',
      badges: [
        { label, tone: 'danger' },
        { label: 'ISO 15243 滚动轴承失效分类标准', tone: 'default' },
      ],
    };
  }
  if (stepIndex === 1) {
    const map: Record<string, string> = {
      dimension: '靶向目标：两点直径偏差 Δdmp (内孔 Ø30 / 外径 Ø62)',
      roundness: '靶向目标：360° 极坐标圆度 RONt 与径向跳动 TIR',
      roughness: '靶向目标：滚道表面粗糙度 Ra / Rz 触针扫描线',
      morphology: '靶向目标：局部剥落坑跨距与深度极值 (Laser Profile)',
    };
    return {
      sourceTag: 'OpenCASCADE 8.0 B-rep CAD · 计量指标三维靶向定位',
      badges: [
        { label: map[metricKind] ?? map.roundness, tone: 'accent' },
        { label: 'GB/T 307.3 / GB/T 10610 / GB/T 24632', tone: 'default' },
      ],
    };
  }
  if (stepIndex === 2) {
    const map: Record<string, { label: string; tone: 'success' | 'danger' | 'accent' }> = {
      dial_indicator_001: { label: '机械式百分表 (0.01 mm) + 三爪精密回转分度台', tone: 'success' },
      outside_micrometer_001: { label: '外径千分尺 (0.01 mm, MPE ±4 μm) + 25 mm 校对量杆', tone: 'success' },
      roughness_profilometer: { label: '金刚石触针式表面粗糙度轮廓仪 (分辨力 0.01 μm)', tone: 'accent' },
      vernier_caliper_002: { label: '0.02 mm 游标卡尺 (MPE ±20 μm · 超出 IT6 预警)', tone: 'danger' },
    };
    const info = map[toolKind] ?? map.dial_indicator_001;
    return {
      sourceTag: 'OpenCASCADE 8.0 + 开源三爪夹盘 CAD · 精密量具选型台',
      badges: [info, { label: 'GB/T 3177 测量不确定度校核', tone: 'default' }],
    };
  }
  return {
    sourceTag: 'OpenCASCADE 8.0 B-rep CAD · 航空轴承故障模拟试验台实时运转',
    badges: [
      { label: `变频电机 → 联轴器 → 飞轮 → 试验轴承座 + IEPE 传感器 → BNC 数采`, tone: 'default' },
      { label: `当前转速 ${testRigRpm} rpm · 滚珠过损伤点触发红色冲击脉冲`, tone: 'danger' },
    ],
  };
}

export function DiagnosisStageCanvas({
  stepIndex,
  faultKind,
  metricKind,
  toolKind,
  testRigRpm,
  sensorMount = 'pedestal_top',
  bncConnected = true,
  defectPinResult = null,
  onDefectPinClick,
  isExploded,
  isSpinning,
  showLabels,
}: DiagnosisStageCanvasProps) {
  const cameraPos: [number, number, number] =
    stepIndex === 4 ? [0, 48, 178] : stepIndex === 2 ? [0, 32, 146] : [0, 26, 152];

  const { sourceTag, badges } = useMemo(
    () => getTask2Hud(stepIndex, faultKind, metricKind, toolKind, testRigRpm),
    [stepIndex, faultKind, metricKind, toolKind, testRigRpm],
  );

  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, localClippingEnabled: true }}
        camera={{ position: cameraPos, fov: 38, near: 0.5, far: 1500 }}
        className="h-full w-full"
      >
        <color attach="background" args={['#eef3f8']} />
        <ambientLight intensity={0.62} />
        <directionalLight position={[90, 120, 110]} intensity={1.7} castShadow />
        <directionalLight position={[-90, 60, -80]} intensity={0.78} color="#dbeafe" />

        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.2} position={[0, 12, 6]} scale={[24, 14, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={1.5} position={[-14, 5, 4]} rotation={[0, Math.PI / 2, 0]} scale={[18, 10, 1]} color="#dbeafe" />
          <Lightformer form="rect" intensity={1.3} position={[14, 4, -4]} rotation={[0, -Math.PI / 2, 0]} scale={[18, 10, 1]} color="#fef3c7" />
        </Environment>

        <Suspense fallback={null}>
          {stepIndex === 0 && (
            <FaultAnatomy3D
              faultKind={faultKind}
              isExploded={isExploded}
              isSpinning={isSpinning}
              defectPinResult={defectPinResult}
              onDefectPinClick={onDefectPinClick}
            />
          )}
          {stepIndex === 1 && (
            <MetrologyTarget3D metricKind={metricKind} isExploded={isExploded} isSpinning={isSpinning} />
          )}
          {stepIndex === 2 && (
            <MetrologyToolShowcase3D toolKind={toolKind} isSpinning={isSpinning} />
          )}
          {stepIndex === 4 && (
            <BearingFaultTestRig3D
              testRigRpm={testRigRpm}
              faultKind={faultKind}
              sensorMount={sensorMount}
              bncConnected={bncConnected}
              isExploded={isExploded}
              isSpinning={isSpinning}
            />
          )}
        </Suspense>

        <ContactShadows position={[0, -48, 0]} opacity={0.28} scale={260} blur={2.4} far={110} />
        <OrbitControls makeDefault enableDamping dampingFactor={0.07} minDistance={45} maxDistance={340} />
      </Canvas>

      {showLabels && (
        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {badges.map((b) => {
              const cls =
                b.tone === 'danger'
                  ? 'border-rose-300 bg-rose-950/88 text-rose-50'
                  : b.tone === 'success'
                    ? 'border-emerald-300 bg-emerald-950/88 text-emerald-50'
                    : b.tone === 'accent'
                      ? 'border-sky-300 bg-sky-950/88 text-sky-50'
                      : 'border-slate-300/90 bg-white/92 text-slate-800';
              return (
                <span key={b.label} className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold shadow-sm backdrop-blur-sm ${cls}`}>
                  {b.label}
                </span>
              );
            })}
          </div>
          <div className="inline-flex w-fit items-center gap-1.5 rounded bg-slate-900/75 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
            {sourceTag}
          </div>
        </div>
      )}
    </div>
  );
}
