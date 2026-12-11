'use client';

/**
 * CAD-Grade Task 1 (6-Step Aerospace Bearing & Interchangeability Design) 3D Scenes.
 *
 * Uses authentic industrial CAD B-rep meshes (.glb, 1 unit = 1 mm):
 * - Step 0: SolidWorks 40-part Jet Engine Assembly (paulson326/3D-Model-view-Jet_Engine_Assembly_Model,
 *           536k tris) & OpenCASCADE 8.0 5-Cylinder Radial Piston Engine
 * - Step 1: OpenCASCADE 8.0 B-rep ISO Bearings (6206 / 7206AC α=25° / 30206 Tapered Roller)
 * - Step 2: OpenCASCADE 8.0 B-rep Ø30 Stepped Shaft + KM6 4-Slot Locknut + MB6 Lockwasher + Bearing
 * - Step 3: OpenCASCADE 8.0 B-rep GB/T 1096 Form-A Key Connection vs GB/T 3478 16-Tooth Involute Spline
 * - Step 4: OpenCASCADE 8.0 B-rep ISO 53 Involute Spur & Helical (β=15°) Meshing Gear Pairs
 * - Step 5: Complete Coaxial Integrated Spindle-Bearing-Locknut-Gear-Housing CAD Assembly
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from '@react-three/drei';
import * as THREE from 'three';
import { CalloutSprite3D } from './CalloutSprite3D';
import type { Stage1DesignEvaluation } from '@/core/metrology';

export interface DesignStageCanvasProps {
  readonly stepIndex: number;
  readonly evaluation: Stage1DesignEvaluation;
  readonly isExploded: boolean;
  readonly isCutaway: boolean;
  readonly isSpinning: boolean;
  readonly showLabels: boolean;
}

const GLB_PATHS = {
  jetEngine: '/models/parts/github_jet_engine_assembly.glb',
  radialPiston: '/models/parts/occt_radial_piston_engine.glb',
  bearing6206: '/models/parts/occt_bearing_6206.glb',
  bearing7006c: '/models/parts/occt_bearing_7006c.glb',
  bearing30206: '/models/parts/occt_bearing_30206.glb',
  steppedShaftKm6: '/models/parts/occt_stepped_shaft_km6.glb',
  keyConn: '/models/parts/occt_key_connection.glb',
  splineConn: '/models/parts/occt_spline_connection.glb',
  spurPinion: '/models/parts/occt_spur_gear_pinion.glb?v=2',
  spurWheel: '/models/parts/occt_spur_gear_wheel.glb?v=2',
  helicalPinion: '/models/parts/occt_helical_gear_pinion.glb?v=2',
  helicalWheel: '/models/parts/occt_helical_gear_wheel.glb?v=2',
} as const;

function bearingGlbPath(kind: Stage1DesignEvaluation['selection']['bearingKind']): string {
  if (kind === 'deep_groove') return GLB_PATHS.bearing6206;
  if (kind === 'tapered_roller') return GLB_PATHS.bearing30206;
  return GLB_PATHS.bearing7006c;
}

/* ============================================================================
 * STEP 0: SolidWorks 40-Part Jet Engine Assembly & OCCT Radial Piston Engine
 * ==========================================================================*/
const ROTOR_NODE_PATTERN = /nose_cone|primary_turbine$|air_turbine_|petrol_turbine_|central_mounting_shaft|rear_mounting_shaft|end_cone/i;
const CASING_OUTER_PATTERN = /outer_body|inner_body|front_rim/i;
const CASING_MID_PATTERN = /_case$|_bracket$/i;
const BEARING_NODE_PATTERN = /bearing_one/i;
const HOT_TURBINE_PATTERN = /petrol_turbine|exhaust_case|rear_case/i;
const PIPE_PATTERN = /petrol_pipe/i;

function SolidWorksJetEngine3D({
  isSpinning,
  isCutaway,
  isExploded,
}: {
  isSpinning: boolean;
  isCutaway: boolean;
  isExploded: boolean;
}) {
  const gltf = useGLTF(GLB_PATHS.jetEngine);
  const rootRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    // Compute bounding box to center cleanly
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.set(-center.x, -center.y, -center.z);
    return clone;
  }, [gltf.scene]);

  // Apply realistic aerospace metallurgy & cutaway transparency by CAD node name
  useEffect(() => {
    const casingMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      metalness: 0.78,
      roughness: 0.28,
      transparent: true,
      opacity: isCutaway ? 0.14 : 0.88,
      depthWrite: !isCutaway,
    });
    const innerCasingMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.82,
      roughness: 0.26,
      transparent: isCutaway,
      opacity: isCutaway ? 0.24 : 0.96,
      depthWrite: !isCutaway,
    });
    const titaniumRotorMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.92,
      roughness: 0.18,
    });
    const inconelHotMat = new THREE.MeshStandardMaterial({
      color: '#b45309',
      metalness: 0.84,
      roughness: 0.26,
    });
    const bearingHighlightMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      metalness: 0.88,
      roughness: 0.16,
      emissive: '#0ea5e9',
      emissiveIntensity: 0.45,
    });
    const pipeMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.9,
      roughness: 0.22,
    });

    clonedScene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const name = obj.name || obj.parent?.name || '';
      if (BEARING_NODE_PATTERN.test(name)) {
        obj.material = bearingHighlightMat;
      } else if (CASING_OUTER_PATTERN.test(name)) {
        obj.material = casingMat;
      } else if (CASING_MID_PATTERN.test(name)) {
        obj.material = innerCasingMat;
      } else if (PIPE_PATTERN.test(name)) {
        obj.material = pipeMat;
      } else if (HOT_TURBINE_PATTERN.test(name)) {
        obj.material = inconelHotMat;
      } else {
        obj.material = titaniumRotorMat;
      }
      obj.castShadow = true;
      obj.receiveShadow = true;
    });

    // Axial explode offset along engine X axis
    const topGroup = clonedScene.children[0];
    if (topGroup) {
      topGroup.children.forEach((child, idx) => {
        if (child.userData.baseX === undefined) {
          child.userData.baseX = child.position.x;
        }
        const offset = isExploded ? ((idx % 9) - 4) * 0.055 : 0;
        child.position.x = child.userData.baseX + offset;
      });
    }

    return () => {
      casingMat.dispose();
      innerCasingMat.dispose();
      titaniumRotorMat.dispose();
      inconelHotMat.dispose();
      bearingHighlightMat.dispose();
      pipeMat.dispose();
    };
  }, [clonedScene, isCutaway, isExploded]);

  useFrame((_, dt) => {
    if (!isSpinning) return;
    clonedScene.traverse((obj) => {
      if (ROTOR_NODE_PATTERN.test(obj.name)) {
        obj.rotation.x += dt * 2.2;
      }
    });
  });

  return (
    <group ref={rootRef} rotation={[0.14, -0.42, 0]}>
      <group scale={[96, 96, 96]}>
        <primitive object={clonedScene} />
      </group>
    </group>
  );
}

function RadialPistonEngine3D({
  isSpinning,
  isExploded,
}: {
  isSpinning: boolean;
  isExploded: boolean;
}) {
  const gltf = useGLTF(GLB_PATHS.radialPiston);
  const cloned = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  useEffect(() => {
    cloned.traverse((obj) => {
      if (obj.name === 'propeller') {
        obj.position.z = isExploded ? 24 : 0;
      }
      if (obj.name === 'crankcase') {
        obj.position.z = isExploded ? -14 : 0;
      }
    });
  }, [cloned, isExploded]);

  useFrame((_, dt) => {
    if (!isSpinning) return;
    const prop = cloned.getObjectByName('propeller');
    if (prop) prop.rotation.z += dt * 3.0;
  });

  return (
    <group rotation={[0.18, -0.55, 0]} scale={[0.76, 0.76, 0.76]}>
      <primitive object={cloned} />
    </group>
  );
}

/* ============================================================================
 * STEP 1: OpenCASCADE 8.0 B-rep ISO Rolling Bearings (6206 / 7206AC / 30206)
 * ==========================================================================*/
function OcctBearing3D({
  bearingKind,
  isExploded,
  isCutaway,
  isSpinning,
  rootRotation = [0.32, -0.52, 0],
  scale = 1.45,
}: {
  bearingKind: Stage1DesignEvaluation['selection']['bearingKind'];
  isExploded: boolean;
  isCutaway: boolean;
  isSpinning: boolean;
  rootRotation?: [number, number, number];
  scale?: number;
}) {
  const path = bearingGlbPath(bearingKind);
  const gltf = useGLTF(path);
  const cloned = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  const clipPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), []);

  useEffect(() => {
    const offsets: Record<string, number> = isExploded
      ? {
          outer_ring: 20,
          cage: 7,
          rolling_elements: -7,
          inner_ring: -20,
        }
      : {
          outer_ring: 0,
          cage: 0,
          rolling_elements: 0,
          inner_ring: 0,
        };

    cloned.traverse((obj) => {
      if (obj.name in offsets) {
        obj.position.z = offsets[obj.name];
      }
      if (obj instanceof THREE.Mesh) {
        const mat = (obj.material as THREE.MeshStandardMaterial).clone();
        const partName = obj.name || obj.parent?.name || '';
        const applyClip = isCutaway && (partName === 'outer_ring' || partName === 'cage');
        mat.clippingPlanes = applyClip ? [clipPlane] : [];
        mat.side = applyClip ? THREE.DoubleSide : THREE.FrontSide;
        mat.needsUpdate = true;
        obj.material = mat;
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }, [cloned, isExploded, isCutaway, clipPlane]);

  useFrame((_, dt) => {
    if (!isSpinning) return;
    const inner = cloned.getObjectByName('inner_ring');
    const rollers = cloned.getObjectByName('rolling_elements');
    const cage = cloned.getObjectByName('cage');
    if (inner) inner.rotation.z += dt * 1.4;
    if (rollers) rollers.rotation.z += dt * 0.6;
    if (cage) cage.rotation.z += dt * 0.6;
  });

  return (
    <group rotation={rootRotation} scale={[scale, scale, scale]}>
      <primitive object={cloned} />
    </group>
  );
}

/* ============================================================================
 * STEP 2: Coaxial OpenCASCADE Ø30 Stepped Shaft + KM6 Locknut + ISO Bearing
 * ==========================================================================*/
function OcctFitAssembly3D({
  evaluation,
  isExploded,
  isCutaway,
  isSpinning,
}: {
  evaluation: Stage1DesignEvaluation;
  isExploded: boolean;
  isCutaway: boolean;
  isSpinning: boolean;
}) {
  const shaftGltf = useGLTF(GLB_PATHS.steppedShaftKm6);
  const bearingGltf = useGLTF(bearingGlbPath(evaluation.selection.bearingKind));

  const shaftScene = useMemo(() => shaftGltf.scene.clone(true), [shaftGltf.scene]);
  const bearingScene = useMemo(() => bearingGltf.scene.clone(true), [bearingGltf.scene]);
  const shaftGroupRef = useRef<THREE.Group>(null);

  const clipPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), []);
  const fitSym = evaluation.selection.shaftToleranceSymbol;
  const isClearanceFit = fitSym.startsWith('g') || fitSym.startsWith('f') || fitSym.startsWith('h');
  const isInterferenceFit = fitSym.startsWith('k') || fitSym.startsWith('m') || fitSym.startsWith('n');

  useEffect(() => {
    const nutOffset = isExploded ? 26 : 0;
    const washerOffset = isExploded ? 15 : 0;
    const shaftOffset = isExploded ? -18 : 0;

    shaftScene.traverse((obj) => {
      if (obj.name === 'km6_locknut') obj.position.z = nutOffset;
      if (obj.name === 'mb6_washer') obj.position.z = washerOffset;
      if (obj.name === 'stepped_shaft') obj.position.z = shaftOffset;
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    bearingScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mat = (obj.material as THREE.MeshStandardMaterial).clone();
        const partName = obj.name || obj.parent?.name || '';
        const applyClip = isCutaway && (partName === 'outer_ring' || partName === 'cage');
        mat.clippingPlanes = applyClip ? [clipPlane] : [];
        mat.side = applyClip ? THREE.DoubleSide : THREE.FrontSide;
        obj.material = mat;
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }, [shaftScene, bearingScene, isExploded, isCutaway, clipPlane]);

  const fitRingColor = isInterferenceFit ? '#10b981' : isClearanceFit ? '#f43f5e' : '#f59e0b';

  useFrame((_, dt) => {
    if (!isSpinning) return;
    if (shaftGroupRef.current) shaftGroupRef.current.rotation.z += dt * 1.3;
    const inner = bearingScene.getObjectByName('inner_ring');
    const rollers = bearingScene.getObjectByName('rolling_elements');
    const cage = bearingScene.getObjectByName('cage');
    if (inner) inner.rotation.z += dt * (isClearanceFit ? 0.85 : 1.3);
    if (rollers) rollers.rotation.z += dt * 0.55;
    if (cage) cage.rotation.z += dt * 0.55;
  });

  return (
    <group rotation={[0.24, -0.68, 0]} scale={[1.28, 1.28, 1.28]}>
      <group ref={shaftGroupRef}>
        <primitive object={shaftScene} />
      </group>
      <primitive object={bearingScene} />
      {/* Tolerance-Zone Contact Indicator Ring at Z = +8.2 mm with Crisp 3D Label */}
      <mesh position={[0, 0, isExploded ? 4 : 8.2]}>
        <torusGeometry args={[15.05, 0.55, 16, 48]} />
        <meshStandardMaterial
          color={fitRingColor}
          emissive={fitRingColor}
          emissiveIntensity={0.75}
        />
      </mesh>
      <CalloutSprite3D
        anchor={[0, 15.1, isExploded ? 4 : 8.2]}
        labelPos={[18, 34, 14]}
        text={`轴颈-内圈配合面 Ø${evaluation.selection.nominalShaftMm} ${fitSym}`}
        tone={isInterferenceFit ? 'success' : isClearanceFit ? 'danger' : 'accent'}
        scale={0.85}
      />
    </group>
  );
}

/* ============================================================================
 * STEP 3: OpenCASCADE GB/T 1096 Parallel Key vs GB/T 3478 16T Involute Spline
 * ==========================================================================*/
function OcctKeySpline3D({
  keyKind,
  isExploded,
  isSpinning,
}: {
  keyKind: Stage1DesignEvaluation['selection']['keyKind'];
  isExploded: boolean;
  isSpinning: boolean;
}) {
  const gltf = useGLTF(keyKind === 'involute_spline' ? GLB_PATHS.splineConn : GLB_PATHS.keyConn);
  const cloned = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const groupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    cloned.traverse((obj) => {
      if (obj.name === 'hub' || obj.name === 'spline_hub') {
        obj.position.z = isExploded ? 34 : 0;
      }
      if (obj.name === 'parallel_key') {
        obj.position.y = isExploded ? 12 : 0;
      }
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }, [cloned, isExploded]);

  useFrame((_, dt) => {
    if (groupRef.current && isSpinning) {
      groupRef.current.rotation.z += dt * 1.1;
    }
  });

  return (
    <group rotation={[0.28, -0.65, 0]} scale={[1.18, 1.18, 1.18]}>
      <group ref={groupRef}>
        <primitive object={cloned} />
      </group>
    </group>
  );
}

/* ============================================================================
 * STEP 4: OpenCASCADE ISO 53 Involute Spur & Helical (β=15°) Meshing Gear Pair
 * ==========================================================================*/
function OcctGearMesh3D({
  gearKind,
  isExploded,
  isSpinning,
}: {
  gearKind: Stage1DesignEvaluation['selection']['gearKind'];
  isExploded: boolean;
  isSpinning: boolean;
}) {
  const isHelical = gearKind === 'helical_gear';
  const pinionGltf = useGLTF(isHelical ? GLB_PATHS.helicalPinion : GLB_PATHS.spurPinion);
  const wheelGltf = useGLTF(isHelical ? GLB_PATHS.helicalWheel : GLB_PATHS.spurWheel);

  const pinionScene = useMemo(() => pinionGltf.scene.clone(true), [pinionGltf.scene]);
  const wheelScene = useMemo(() => wheelGltf.scene.clone(true), [wheelGltf.scene]);

  const pinionRef = useRef<THREE.Group>(null);
  const wheelRef = useRef<THREE.Group>(null);

  // Exact pitch center distance: a = m * (z1 + z2) / 2
  const centerDist = isHelical ? 56.94 : 55.0;
  const sep = isExploded ? 16 : 0;

  useFrame((_, dt) => {
    if (!isSpinning) return;
    if (pinionRef.current && wheelRef.current) {
      pinionRef.current.rotation.z += dt * 1.4;
      wheelRef.current.rotation.z -= dt * 1.4 * (18 / 26);
    }
  });

  return (
    <group rotation={[0.28, -0.38, 0]} scale={[0.92, 0.92, 0.92]}>
      {/* Driving Pinion (z1 = 18) + Shaft */}
      <group position={[-centerDist / 2 - sep / 2, 0, 0]}>
        <group ref={pinionRef}>
          <primitive object={pinionScene} />
        </group>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[9.8, 9.8, 56, 32]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
        </mesh>
      </group>

      {/* Driven Wheel (z2 = 26) + Main Shaft */}
      <group position={[centerDist / 2 + sep / 2, 0, 0]}>
        <group ref={wheelRef}>
          <primitive object={wheelScene} />
        </group>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[14.8, 14.8, 56, 32]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
        </mesh>
      </group>
    </group>
  );
}

/* ============================================================================
 * STEP 5: Final Coaxial Integrated Spindle + Bearing + Locknut + Gear Assembly
 * ==========================================================================*/
function OcctFinalAssembly3D({
  evaluation,
  isExploded,
  isCutaway,
  isSpinning,
}: {
  evaluation: Stage1DesignEvaluation;
  isExploded: boolean;
  isCutaway: boolean;
  isSpinning: boolean;
}) {
  const shaftGltf = useGLTF(GLB_PATHS.steppedShaftKm6);
  const bearingGltf = useGLTF(bearingGlbPath(evaluation.selection.bearingKind));
  const gearGltf = useGLTF(
    evaluation.selection.gearKind === 'helical_gear' ? GLB_PATHS.helicalWheel : GLB_PATHS.spurWheel,
  );

  const shaftScene = useMemo(() => shaftGltf.scene.clone(true), [shaftGltf.scene]);
  const bearingScene = useMemo(() => bearingGltf.scene.clone(true), [bearingGltf.scene]);
  const shaftGroupRef = useRef<THREE.Group>(null);
  const gearScene = useMemo(() => gearGltf.scene.clone(true), [gearGltf.scene]);

  const rotorRef = useRef<THREE.Group>(null);
  const clipPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), []);

  useEffect(() => {
    shaftScene.traverse((obj) => {
      if (obj.name === 'km6_locknut') obj.position.z = isExploded ? 26 : 0;
      if (obj.name === 'mb6_washer') obj.position.z = isExploded ? 15 : 0;
    });
    bearingScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mat = (obj.material as THREE.MeshStandardMaterial).clone();
        const partName = obj.name || obj.parent?.name || '';
        const applyClip = isCutaway && (partName === 'outer_ring' || partName === 'cage');
        mat.clippingPlanes = applyClip ? [clipPlane] : [];
        mat.side = applyClip ? THREE.DoubleSide : THREE.FrontSide;
        obj.material = mat;
      }
    });
  }, [shaftScene, bearingScene, isExploded, isCutaway, clipPlane]);

  useFrame((_, dt) => {
    if (!isSpinning) return;
    if (rotorRef.current) rotorRef.current.rotation.z += dt * 1.15;
    const inner = bearingScene.getObjectByName('inner_ring');
    const rollers = bearingScene.getObjectByName('rolling_elements');
    const cage = bearingScene.getObjectByName('cage');
    if (inner) inner.rotation.z += dt * 1.15;
    if (rollers) rollers.rotation.z += dt * 0.48;
    if (cage) cage.rotation.z += dt * 0.48;
  });

  return (
    <group rotation={[0.24, -0.66, 0]} scale={[1.05, 1.05, 1.05]}>
      {/* Rotating Spindle + Selected Driven Gear */}
      <group ref={rotorRef}>
        <primitive object={shaftScene} />
        <group position={[0, 0, isExploded ? -44 : -26]}>
          <primitive object={gearScene} />
        </group>
      </group>

      {/* Main Support Bearing (Z = 0) */}
      <group position={[0, 0, isExploded ? 6 : 0]}>
        <primitive object={bearingScene} />
      </group>

      {/* Semi-Transparent Bearing Housing Block (Ø62 H7 Bore) */}
      <group position={[0, 0, isExploded ? 6 : 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[40, 40, 20, 48, 1, true]} />
          <meshStandardMaterial
            color="#475569"
            metalness={0.75}
            roughness={0.32}
            transparent
            opacity={isCutaway ? 0.2 : 0.45}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Base Mounting Flange */}
        <mesh position={[0, -39, 0]}>
          <boxGeometry args={[96, 10, 28]} />
          <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.38} />
        </mesh>
      </group>
    </group>
  );
}

/* ============================================================================
 * 2D Engineering Callout Legend (Zero DOM Portal / Zero Overlap)
 * ==========================================================================*/
interface CalloutBadge {
  readonly label: string;
  readonly tone: 'default' | 'accent' | 'danger' | 'success';
}

function getStepCallouts(
  stepIndex: number,
  evaluation: Stage1DesignEvaluation,
): { sourceTag: string; badges: CalloutBadge[] } {
  const { selection, bearingFitSim } = evaluation;
  if (stepIndex === 0) {
    if (selection.engineKind === 'piston') {
      return {
        sourceTag: 'OpenCASCADE 8.0 B-rep CAD · 5缸星形活塞航空发动机',
        badges: [
          { label: '星形气冷缸体 ×5', tone: 'default' },
          { label: '周期爆发径向载荷 Fr = 9.5 kN', tone: 'accent' },
          { label: '曲轴主支承位 (中低速径向主载)', tone: 'success' },
        ],
      };
    }
    return {
      sourceTag: 'SolidWorks 40-Part CAD · GitHub 开源航发总成 (536k面)',
      badges: [
        { label: '#1 主推力轴承位 (蓝色高亮)', tone: 'accent' },
        { label: '气动轴向推力 Fa = 24.0 kN', tone: 'danger' },
        { label: '5级压气机 + 5级高温涡轮实装转子', tone: 'default' },
      ],
    };
  }
  if (stepIndex === 1) {
    const map: Record<Stage1DesignEvaluation['selection']['bearingKind'], { tag: string; badges: CalloutBadge[] }> = {
      deep_groove: {
        tag: 'OpenCASCADE 8.0 B-rep CAD · GB/T 276 6206 深沟球轴承 (101k面)',
        badges: [
          { label: 'Ø30 × Ø62 × 16 mm · 9钢球', tone: 'default' },
          { label: '真实圆弧滚道 + 冲压铆接保持架', tone: 'accent' },
          { label: '接触角 α = 0° (径向主载)', tone: 'success' },
        ],
      },
      angular_contact: {
        tag: 'OpenCASCADE 8.0 B-rep CAD · GB/T 292 7206AC 角接触球轴承 (121k面)',
        badges: [
          { label: '接触角 α = 25° (高速复合载荷)', tone: 'danger' },
          { label: '非对称高低推力挡边', tone: 'accent' },
          { label: '实体黄铜窗式保持架 CuZn39Pb3', tone: 'success' },
        ],
      },
      tapered_roller: {
        tag: 'OpenCASCADE 8.0 B-rep CAD · GB/T 297 30206 圆锥滚子轴承 (34k面)',
        badges: [
          { label: '17圆锥滚子线接触 · 重载低速', tone: 'accent' },
          { label: '内圈大/小挡边 + 可分离外圈', tone: 'default' },
          { label: '半锥角 α = 13.5° 锥形窗式保持架', tone: 'success' },
        ],
      },
    };
    const info = map[selection.bearingKind];
    return { sourceTag: info.tag, badges: info.badges };
  }
  if (stepIndex === 2) {
    const sym = selection.shaftToleranceSymbol;
    const isInterf = sym.startsWith('k') || sym.startsWith('m');
    const isClear = sym.startsWith('g') || sym.startsWith('f') || sym.startsWith('h');
    const fitLabel = isInterf
      ? `轴颈 Ø${selection.nominalShaftMm} ${sym} 过盈配合 (防蠕动推荐)`
      : isClear
        ? `轴颈 Ø${selection.nominalShaftMm} ${sym} 间隙配合 (旋转内圈易打滑)`
        : `轴颈 Ø${selection.nominalShaftMm} ${sym} 过渡配合`;
    return {
      sourceTag: 'OpenCASCADE 8.0 B-rep CAD · 1:1 mm 同轴装配 (零穿模)',
      badges: [
        {
          label: fitLabel,
          tone: isInterf ? 'success' : isClear ? 'danger' : 'accent',
        },
        { label: 'KM6 4槽锁紧圆螺母 + MB6 止动垫圈', tone: 'default' },
        {
          label: `有效过盈 [${bearingFitSim.minInterferenceUm.toFixed(1)}, ${bearingFitSim.maxInterferenceUm.toFixed(1)}] μm · ΔGr ≈ ${bearingFitSim.estimatedClearanceLossUm.toFixed(1)} μm`,
          tone: 'accent',
        },
      ],
    };
  }
  if (stepIndex === 3) {
    return {
      sourceTag:
        selection.keyKind === 'involute_spline'
          ? 'OpenCASCADE 8.0 B-rep CAD · GB/T 3478 16齿渐开线花键副'
          : 'OpenCASCADE 8.0 B-rep CAD · GB/T 1096 A型普通平键副 (8×7×45)',
      badges:
        selection.keyKind === 'involute_spline'
          ? [
              { label: '16齿渐开线外花键轴 Ø30', tone: 'accent' },
              { label: '配套拉削内花键轮毂 (多齿均载)', tone: 'success' },
              { label: '高定心精度 · 适配航空高速重载', tone: 'default' },
            ]
          : [
              { label: 'A型圆头普通平键 8×7×45 mm', tone: 'accent' },
              { label: '轴端立铣圆头键槽 t1 = 4.0 mm', tone: 'default' },
              { label: '轮毂拉削内键槽 t2 = 3.3 mm', tone: 'success' },
            ],
    };
  }
  if (stepIndex === 4) {
    return {
      sourceTag:
        selection.gearKind === 'helical_gear'
          ? 'OpenCASCADE 8.0 B-rep CAD · ISO 53 渐开线斜齿轮副 (β=15°)'
          : 'OpenCASCADE 8.0 B-rep CAD · ISO 53 渐开线直齿轮副 (β=0°)',
      badges: [
        { label: `小齿轮 z1=18 · 大齿轮 z2=26 · m=2.5`, tone: 'default' },
        {
          label:
            selection.gearKind === 'helical_gear'
              ? '螺旋角 β=15° · 啮合平稳 + 产生轴向派生力'
              : '直齿啮合 · 无轴向分力 · 高速噪声较大',
          tone: selection.gearKind === 'helical_gear' ? 'danger' : 'accent',
        },
        { label: '大齿轮轻量化减重腹板 + 6减重孔', tone: 'success' },
      ],
    };
  }
  return {
    sourceTag: 'OpenCASCADE 8.0 B-rep CAD · 航空主轴支承总成 1:1 联调',
    badges: [
      {
        label: `设计综合评分 ${evaluation.scoreOutOf100}/100`,
        tone: evaluation.scoreOutOf100 >= 85 ? 'success' : 'accent',
      },
      { label: '主轴 + 选定轴承 + KM6锁母 + 传动齿轮 + Ø62 H7机匣', tone: 'default' },
    ],
  };
}

export function DesignStageCanvas({
  stepIndex,
  evaluation,
  isExploded,
  isCutaway,
  isSpinning,
  showLabels,
}: DesignStageCanvasProps) {
  const cameraPos: [number, number, number] =
    stepIndex === 0
      ? [0, 34, 152]
      : stepIndex === 4
        ? [0, 28, 138]
        : stepIndex === 5
          ? [0, 32, 136]
          : [0, 24, 118];

  const { sourceTag, badges } = useMemo(
    () => getStepCallouts(stepIndex, evaluation),
    [stepIndex, evaluation],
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
        <directionalLight position={[0, -70, 50]} intensity={0.45} color="#f8fafc" />

        {/* Local procedural studio softbox environment (zero external CDN dependency) */}
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.2}
            position={[0, 12, 6]}
            scale={[24, 14, 1]}
            color="#ffffff"
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            position={[-14, 5, 4]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[18, 10, 1]}
            color="#dbeafe"
          />
          <Lightformer
            form="rect"
            intensity={1.3}
            position={[14, 4, -4]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[18, 10, 1]}
            color="#fef3c7"
          />
          <Lightformer
            form="ring"
            intensity={1.1}
            position={[0, -10, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={22}
            color="#e2e8f0"
          />
        </Environment>

        <Suspense fallback={null}>
          {stepIndex === 0 &&
            (evaluation.selection.engineKind === 'piston' ? (
              <RadialPistonEngine3D isSpinning={isSpinning} isExploded={isExploded} />
            ) : (
              <SolidWorksJetEngine3D
                isSpinning={isSpinning}
                isCutaway={isCutaway}
                isExploded={isExploded}
              />
            ))}
          {stepIndex === 1 && (
            <OcctBearing3D
              bearingKind={evaluation.selection.bearingKind}
              isExploded={isExploded}
              isCutaway={isCutaway}
              isSpinning={isSpinning}
            />
          )}
          {stepIndex === 2 && (
            <OcctFitAssembly3D
              evaluation={evaluation}
              isExploded={isExploded}
              isCutaway={isCutaway}
              isSpinning={isSpinning}
            />
          )}
          {stepIndex === 3 && (
            <OcctKeySpline3D
              keyKind={evaluation.selection.keyKind}
              isExploded={isExploded}
              isSpinning={isSpinning}
            />
          )}
          {stepIndex === 4 && (
            <OcctGearMesh3D
              gearKind={evaluation.selection.gearKind}
              isExploded={isExploded}
              isSpinning={isSpinning}
            />
          )}
          {stepIndex === 5 && (
            <OcctFinalAssembly3D
              evaluation={evaluation}
              isExploded={isExploded}
              isCutaway={isCutaway}
              isSpinning={isSpinning}
            />
          )}
        </Suspense>

        <ContactShadows position={[0, -52, 0]} opacity={0.3} scale={220} blur={2.4} far={110} />
        <OrbitControls makeDefault enableDamping dampingFactor={0.07} minDistance={45} maxDistance={320} />
      </Canvas>

      {/* Non-overlapping CAD Provenance & Engineering Callout HUD */}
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
                <span
                  key={b.label}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold shadow-sm backdrop-blur-sm ${cls}`}
                >
                  {b.label}
                </span>
              );
            })}
          </div>
          <div className="inline-flex w-fit items-center gap-1.5 rounded bg-slate-900/75 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {sourceTag}
          </div>
        </div>
      )}
    </div>
  );
}
