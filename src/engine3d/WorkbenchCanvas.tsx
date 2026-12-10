'use client';

/**
 * Interactive 3D Metrology Simulation Canvas (R3F + Drei + three-mesh-bvh).
 *
 * Bridges two tightly grounded operating modes:
 * 1) `cad_bvh`: Loads MIT/BSD/Apache open-source mechanical .glb parts,
 *    normalizes bottom datum flush onto Y = 0, indexes geometry with MeshBVH,
 *    and lets students probe surface points and measure 3D distances.
 * 2) `defect_instrument`: Real-time micron-defect cylinder/bearing generation
 *    coupled lock-step to PrecisionMicrometer3D / PrecisionDialIndicator3D
 *    kinematics and `simulateMeasurementPhysics`.
 */

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, Line, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { withBasePath } from '@/lib/assetPath';
import {
  CAD_PART_CATALOG,
  getCadPartById,
  type CadPartEntry,
} from '@/core/assets/partCatalog';
import {
  INSTRUMENT_SPECS,
  PRESET_WORKPIECES,
  calculateToleranceBand,
  getBearingBoreTolerance,
  sampleDialIndicatorReadingMm,
  sampleTwoPointDiameterMm,
  simulateLimitGaugeCheck,
  simulateMeasurementPhysics,
  useMetrologyStore,
  type CylindricalFeatureSpec,
  type MeasurementPhysicsOutput,
  type PolarSamplePoint,
} from '@/core/metrology';
import { buildBvhForHierarchy, ensureBvhPatched } from './bvhSetup';
import { LabEnvironment } from './LabEnvironment';
import {
  PrecisionBoreGauge3D,
  PrecisionDialIndicator3D,
  PrecisionInsideMicrometer3D,
  PrecisionMicrometer3D,
  PrecisionVBlock3D,
  PrecisionVernierCaliper3D,
  RoughnessProfilometer3D,
  SettingRod25mm3D,
  SmoothLimitGauge3D,
  getMicrometerClampCenterX,
} from './proceduralTools';
import { buildDefectWorkpieceGeometry } from './proceduralWorkpiece';

export interface ProbeMeasurementState {
  readonly hoverPointMm: readonly [number, number, number] | null;
  readonly hoverMeshName: string | null;
  readonly pointA: readonly [number, number, number] | null;
  readonly pointB: readonly [number, number, number] | null;
  readonly measuredSpanMm: number | null;
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function LoadingWireframePlaceholder() {
  return (
    <mesh position={[0, 15, 0]}>
      <boxGeometry args={[28, 28, 28]} />
      <meshStandardMaterial color="#38bdf8" wireframe />
    </mesh>
  );
}

/**
 * Loads an open-source CAD GLB part, grounds min.y = 0 flush onto the granite plate,
 * builds BVH acceleration trees, and emits exact surface probe hits.
 */
function CadPartBvhViewer({
  part,
  probeState,
  onProbeChange,
  onPickPoint,
}: {
  part: CadPartEntry;
  probeState: ProbeMeasurementState;
  onProbeChange: (next: ProbeMeasurementState) => void;
  onPickPoint: (pointMm: [number, number, number]) => void;
}) {
  const gltf = useGLTF(withBasePath(part.glbUrl));
  const rootRef = useRef<THREE.Group | null>(null);

  const normalizedScene = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    // Normalize bounding box onto granite surface plate (min.y === 0, X/Z centered)
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    if (!box.isEmpty()) {
      const center = box.getCenter(new THREE.Vector3());
      cloned.position.set(-center.x, -box.min.y, -center.z);
    }
    return cloned;
  }, [gltf.scene]);

  useEffect(() => {
    if (!rootRef.current) return;
    buildBvhForHierarchy(rootRef.current);
  }, [normalizedScene]);

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const pt: [number, number, number] = [
      Number(e.point.x.toFixed(3)),
      Number(e.point.y.toFixed(3)),
      Number(e.point.z.toFixed(3)),
    ];
    onProbeChange({
      ...probeState,
      hoverPointMm: pt,
      hoverMeshName: e.object.name || part.id,
    });
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const pt: [number, number, number] = [
      Number(e.point.x.toFixed(3)),
      Number(e.point.y.toFixed(3)),
      Number(e.point.z.toFixed(3)),
    ];
    onPickPoint(pt);
  };

  const handlePointerOut = () => {
    if (probeState.hoverPointMm !== null) {
      onProbeChange({
        ...probeState,
        hoverPointMm: null,
        hoverMeshName: null,
      });
    }
  };

  return (
    <group>
      <group
        ref={rootRef}
        onPointerMove={handlePointerMove}
        onClick={handleClick}
        onPointerOut={handlePointerOut}
      >
        <primitive object={normalizedScene} />
      </group>

      {/* Hover BVH Probe Marker */}
      {probeState.hoverPointMm && (
        <mesh position={probeState.hoverPointMm}>
          <sphereGeometry args={[0.9, 16, 16]} />
          <meshStandardMaterial color="#0284c7" emissive="#0369a1" emissiveIntensity={0.4} />
        </mesh>
      )}

      {/* Point A Pin */}
      {probeState.pointA && (
        <mesh position={probeState.pointA}>
          <sphereGeometry args={[1.3, 20, 20]} />
          <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.35} />
        </mesh>
      )}

      {/* Point B Pin */}
      {probeState.pointB && (
        <mesh position={probeState.pointB}>
          <sphereGeometry args={[1.3, 20, 20]} />
          <meshStandardMaterial color="#16a34a" emissive="#166534" emissiveIntensity={0.35} />
        </mesh>
      )}

      {/* 3D Dimension Callout Line between A and B */}
      {probeState.pointA && probeState.pointB && probeState.measuredSpanMm !== null && (
        <>
          <Line
            points={[probeState.pointA, probeState.pointB]}
            color="#dc2626"
            lineWidth={2.5}
          />
          <Html
            position={[
              (probeState.pointA[0] + probeState.pointB[0]) / 2,
              (probeState.pointA[1] + probeState.pointB[1]) / 2 + 6,
              (probeState.pointA[2] + probeState.pointB[2]) / 2,
            ]}
            center
          >
            <div className="pointer-events-none whitespace-nowrap rounded-md border border-rose-500/70 bg-slate-950/90 px-2 py-0.5 font-mono text-xs font-semibold text-rose-200 shadow-lg backdrop-blur">
              D = {probeState.measuredSpanMm.toFixed(3)} mm
            </div>
          </Html>
        </>
      )}
    </group>
  );
}

/**
 * 3-Jaw Rotary Indexing Chuck Base supporting internal bearing rings at Y = 8 mm.
 * Three low-profile jaws clamp onto the ring outer wall inside the 43 mm table rim
 * so they remain completely clear of the dial indicator stand.
 */
function RotaryIndexingBase3D({
  angleRad,
  outerRadiusMm,
  threeJawOverclampUm,
  onDragAngleDeg,
  onDragStateChange,
}: {
  angleRad: number;
  outerRadiusMm: number;
  threeJawOverclampUm: number;
  onDragAngleDeg?: (deltaDeg: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const dragStartX = useRef<number | null>(null);
  const clampIndentMm = Math.min(1.8, (threeJawOverclampUm / 18) * 1.4);
  return (
    <group
      position={[0, 0, 0]}
      onPointerDown={(e) => {
        if (!onDragAngleDeg) return;
        e.stopPropagation();
        (e.target as Element & { setPointerCapture?: (id: number) => void })?.setPointerCapture?.(
          e.pointerId,
        );
        dragStartX.current = e.clientX;
        onDragStateChange?.(true);
      }}
      onPointerMove={(e) => {
        if (dragStartX.current === null || !onDragAngleDeg) return;
        e.stopPropagation();
        const dx = e.clientX - dragStartX.current;
        dragStartX.current = e.clientX;
        if (dx !== 0) onDragAngleDeg(dx * 0.7);
      }}
      onPointerUp={(e) => {
        if (dragStartX.current === null) return;
        e.stopPropagation();
        dragStartX.current = null;
        onDragStateChange?.(false);
      }}
    >
      {/* Stationary outer base flange resting flush on Y = 0 */}
      <mesh position={[0, 3, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[43, 45, 6, 64]} />
        <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.38} />
      </mesh>

      {/* Rotating indexing platter (Y = 6..8 mm) */}
      <group rotation={[0, angleRad, 0]}>
        <mesh position={[0, 7, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[42, 42, 2, 64]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
        </mesh>
        <mesh position={[0, 8.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[26, 40, 64]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.28} side={THREE.DoubleSide} />
        </mesh>
        {/* 0° Phase Index Marker on Chuck Rim */}
        <mesh position={[40.2, 8.12, 0]}>
          <boxGeometry args={[2.4, 0.3, 1.4]} />
          <meshStandardMaterial color="#ef4444" />
        </mesh>
        {/* 3 Radial Chuck Jaws clamping at 0°, 120°, 240° */}
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, idx) => {
          const rJaw = Math.min(40.5, outerRadiusMm + 2.6 - clampIndentMm);
          return (
            <group key={idx} rotation={[0, ang, 0]}>
              <mesh position={[rJaw, 11.2, 0]} castShadow>
                <boxGeometry args={[5.2, 6.2, 7.2]} />
                <meshStandardMaterial
                  color={threeJawOverclampUm > 6 ? '#f59e0b' : '#475569'}
                  metalness={0.75}
                  roughness={0.32}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/**
 * Coupled 3D defect workpiece + measuring instrument physics scene.
 */
function DefectInstrumentScene({
  isSpinning,
  spinSpeedMultiplier,
  onPhysicsSample,
  onPolarSample,
  onDragStateChange,
}: {
  isSpinning: boolean;
  spinSpeedMultiplier: number;
  onPhysicsSample: (
    physics: MeasurementPhysicsOutput,
    plungerStrokeMm: number,
    displayedJawMm: number | null,
    angleRad: number,
  ) => void;
  onPolarSample?: (sample: PolarSamplePoint | PolarSamplePoint[]) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const activeTool = useMetrologyStore((s) => s.activeTool);
  const activeWorkpieceId = useMetrologyStore((s) => s.activeWorkpieceId);
  const zeroErrorMm = useMetrologyStore((s) => s.zeroErrorMm);
  const isZeroCalibrated = useMetrologyStore((s) => s.isZeroCalibrated);
  const isLockScrewTightened = useMetrologyStore((s) => s.isLockScrewTightened);
  const axialTiltDeg = useMetrologyStore((s) => s.axialTiltDeg);
  const lateralOffsetMm = useMetrologyStore((s) => s.lateralOffsetMm);
  const axialFrac01 = useMetrologyStore((s) => s.axialFrac01);
  const manualJawOpeningMm = useMetrologyStore((s) => s.manualJawOpeningMm);
  const chuckEccentricityUm = useMetrologyStore((s) => s.chuckEccentricityUm);
  const threeJawOverclampUm = useMetrologyStore((s) => s.threeJawOverclampUm);
  const manualAngleDeg = useMetrologyStore((s) => s.manualAngleDeg);
  const isSettingRodInserted = useMetrologyStore((s) => s.isSettingRodInserted);
  const activeGaugeEnd = useMetrologyStore((s) => s.activeGaugeEnd);
  const gaugeForceMode = useMetrologyStore((s) => s.gaugeForceMode);
  const defectVisualGain = useMetrologyStore((s) => s.defectVisualGain);
  const setManualJawOpening = useMetrologyStore((s) => s.setManualJawOpening);
  const setManualAngleDeg = useMetrologyStore((s) => s.setManualAngleDeg);

  const baseSpec: CylindricalFeatureSpec = useMemo(
    () =>
      PRESET_WORKPIECES[activeWorkpieceId] ??
      PRESET_WORKPIECES.shaft_30_k6_journal,
    [activeWorkpieceId],
  );

  // Merge chuck clamping eccentricity (1st harmonic) & 3-jaw overtightening distortion (3rd harmonic)
  const spec: CylindricalFeatureSpec = useMemo(
    () => ({
      ...baseSpec,
      eccentricityMm: baseSpec.eccentricityMm + chuckEccentricityUm * 0.001,
      trilobeAmplitudeMm: baseSpec.trilobeAmplitudeMm + threeJawOverclampUm * 0.001,
    }),
    [baseSpec, chuckEccentricityUm, threeJawOverclampUm],
  );

  const workpieceGeom = useMemo(
    () =>
      buildDefectWorkpieceGeometry(spec, {
        radialSegs: 128,
        axialSegs: 40,
        visualGain: defectVisualGain,
        colorHeatmap: true,
      }),
    [spec, defectVisualGain],
  );

  const workpieceMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.72,
        roughness: 0.28,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      workpieceGeom.dispose();
      workpieceMat.dispose();
    };
  }, [workpieceGeom, workpieceMat]);

  const [spinRad, setSpinRad] = useState(0.85);
  const spinAccumRef = useRef(0.85);
  const framePushTimerRef = useRef(0);

  const effectiveAngleRad =
    manualAngleDeg !== null ? (manualAngleDeg * Math.PI) / 180 : spinRad;

  const isExternalShaft = spec.surfaceType === 'external';
  const shaftCenterY = 22 + spec.nominalDiameterMm * 0.5 * Math.SQRT2;
  const isVernier =
    activeTool === 'vernier_caliper_002' || activeTool === 'vernier_caliper_005';
  const isPureDial = activeTool === 'dial_indicator_001';
  const [gaugeSlideBonus, setGaugeSlideBonus] = useState<number>(1.0);

  // Clamp axial measuring station within the open bay between twin end V-blocks
  const clampedAxialFrac = Math.max(0.24, Math.min(0.76, axialFrac01));

  // Limit gauge simulation when `limit_gauge` is active
  const limitGaugeState = useMemo(() => {
    if (activeTool !== 'limit_gauge') return null;
    try {
      const band =
        spec.id === 'bearing_50_faulty_inner'
          ? getBearingBoreTolerance(spec.nominalDiameterMm, 'P0')
          : spec.id === 'bearing_50_healthy_inner'
            ? getBearingBoreTolerance(spec.nominalDiameterMm, 'P5')
            : calculateToleranceBand(spec.toleranceSymbol ?? 'H7', spec.nominalDiameterMm);
      return simulateLimitGaugeCheck(spec, band, gaugeForceMode);
    } catch {
      return null;
    }
  }, [activeTool, spec, gaugeForceMode]);

  // Evaluate authentic physical instrument response at current angle & axial station
  const physicsState = useMemo(() => {
    const toolSpec = INSTRUMENT_SPECS[activeTool];
    const probeWorldAngle = isExternalShaft ? Math.PI / 2 : Math.PI;
    const radialDeflectionMm = sampleDialIndicatorReadingMm(
      spec,
      effectiveAngleRad,
      probeWorldAngle,
      clampedAxialFrac,
    );

    if (activeTool === 'outside_micrometer_001' && isSettingRodInserted) {
      const physics = simulateMeasurementPhysics({
        spec: toolSpec,
        mode: 'outside_diameter',
        trueDimensionMm: 25.0,
        zeroErrorMm,
        isZeroCalibrated,
        axialTiltDeg: 0,
        lateralOffsetMm: 0,
        abbeTiltDeg: 0,
        isLockedBeforeRead: true,
      });
      return {
        physics,
        plungerStrokeMm: 2.0,
        bezelOffsetMm: 2.0,
        displayedJawMm: Number(physics.rawIndicatedMm.toFixed(3)),
        radialDeflectionMm,
      };
    }

    if (isPureDial) {
      const preload = 2.0;
      const zeroBias = isZeroCalibrated ? 0 : zeroErrorMm;
      const physics = simulateMeasurementPhysics({
        spec: toolSpec,
        mode: 'length_step',
        trueDimensionMm: Number((preload + radialDeflectionMm).toFixed(4)),
        zeroErrorMm,
        isZeroCalibrated,
        axialTiltDeg,
        lateralOffsetMm,
        abbeTiltDeg: 0,
        isLockedBeforeRead: true,
      });
      return {
        physics,
        plungerStrokeMm: preload + radialDeflectionMm,
        bezelOffsetMm: preload + zeroBias,
        displayedJawMm: null as number | null,
        radialDeflectionMm,
      };
    }

    const trueDiam = sampleTwoPointDiameterMm(spec, -effectiveAngleRad, clampedAxialFrac);
    const mode = isExternalShaft ? 'outside_diameter' : 'inside_bore';
    const unlockedSlip =
      isVernier && !isLockScrewTightened ? 0.04 : 0;

    const physics = simulateMeasurementPhysics({
      spec: toolSpec,
      mode,
      trueDimensionMm: trueDiam,
      zeroErrorMm,
      isZeroCalibrated,
      axialTiltDeg,
      lateralOffsetMm,
      abbeTiltDeg: isVernier ? axialTiltDeg * 0.15 : 0,
      isLockedBeforeRead: isVernier ? isLockScrewTightened : true,
      unlockedSlipMm: unlockedSlip,
    });

    let displayedJawMm = physics.rawIndicatedMm;
    if (manualJawOpeningMm !== null) {
      displayedJawMm = isExternalShaft
        ? Math.max(physics.rawIndicatedMm, manualJawOpeningMm)
        : Math.min(physics.rawIndicatedMm, manualJawOpeningMm);
    }

    const borePreload = 2.0;
    const boreDeviation = trueDiam - spec.nominalDiameterMm;
    const boreZeroBias = isZeroCalibrated ? 0 : zeroErrorMm;

    return {
      physics,
      plungerStrokeMm: borePreload + boreDeviation,
      bezelOffsetMm: borePreload + boreZeroBias,
      displayedJawMm: Number(displayedJawMm.toFixed(3)),
      radialDeflectionMm,
    };
  }, [
    activeTool,
    isExternalShaft,
    isVernier,
    isPureDial,
    isSettingRodInserted,
    spec,
    effectiveAngleRad,
    clampedAxialFrac,
    isZeroCalibrated,
    zeroErrorMm,
    axialTiltDeg,
    lateralOffsetMm,
    isLockScrewTightened,
    manualJawOpeningMm,
  ]);

  const onSampleRef = useRef(onPhysicsSample);
  const onPolarRef = useRef(onPolarSample);
  const prevPolarAngleRef = useRef<number | null>(null);

  useEffect(() => {
    onSampleRef.current = onPhysicsSample;
    onPolarRef.current = onPolarSample;
  }, [onPhysicsSample, onPolarSample]);

  // Reset swept encoder baseline when workpiece / clamping / station changes
  useEffect(() => {
    prevPolarAngleRef.current = null;
  }, [spec, clampedAxialFrac]);

  useEffect(() => {
    onSampleRef.current(
      physicsState.physics,
      physicsState.plungerStrokeMm,
      physicsState.displayedJawMm,
      effectiveAngleRad,
    );

    const probeWorldAngle = isExternalShaft ? Math.PI / 2 : Math.PI;
    const prev = prevPolarAngleRef.current;
    prevPolarAngleRef.current = effectiveAngleRad;

    if (prev === null || manualAngleDeg !== null) {
      onPolarRef.current?.({
        angleRad: effectiveAngleRad,
        readingMm: physicsState.radialDeflectionMm,
      });
      return;
    }

    const twoPi = Math.PI * 2;
    const stepDelta = ((effectiveAngleRad - prev) % twoPi + twoPi) % twoPi;
    if (stepDelta > 1e-4 && stepDelta < Math.PI) {
      const binSize = twoPi / 72;
      const numSubSteps = Math.max(1, Math.ceil(stepDelta / (binSize * 0.8)));
      const batch: PolarSamplePoint[] = [];
      for (let s = 1; s <= numSubSteps; s++) {
        const ang = (prev + (stepDelta * s) / numSubSteps) % twoPi;
        batch.push({
          angleRad: ang,
          readingMm: sampleDialIndicatorReadingMm(
            spec,
            ang,
            probeWorldAngle,
            clampedAxialFrac,
          ),
        });
      }
      onPolarRef.current?.(batch);
    }
  }, [physicsState, effectiveAngleRad, isExternalShaft, spec, clampedAxialFrac, manualAngleDeg]);

  useFrame((_, delta) => {
    if (!isSpinning || manualAngleDeg !== null) return;
    const safeDelta = Math.min(delta, 0.25);
    spinAccumRef.current =
      (spinAccumRef.current + safeDelta * 0.65 * spinSpeedMultiplier) % (Math.PI * 2);
    framePushTimerRef.current += safeDelta;
    if (framePushTimerRef.current >= 0.06) {
      framePushTimerRef.current = 0;
      setSpinRad(spinAccumRef.current);
    }
  });

  const zStation = (clampedAxialFrac - 0.5) * spec.lengthMm;
  const jawMm = physicsState.displayedJawMm ?? physicsState.physics.rawIndicatedMm;

  const handleJawDragDelta = (deltaMm: number) => {
    const base = manualJawOpeningMm ?? jawMm;
    const next = Number(Math.max(10, Math.min(130, base + deltaMm)).toFixed(2));
    setManualJawOpening(next);
  };

  const handleChuckDragDeg = (deltaDeg: number) => {
    const cur = manualAngleDeg ?? Math.round((effectiveAngleRad * 180) / Math.PI);
    const next = (((cur + deltaDeg) % 360) + 360) % 360;
    setManualAngleDeg(Math.round(next));
  };

  const maxGaugeInsertion = limitGaugeState
    ? activeGaugeEnd === 'go'
      ? limitGaugeState.goInsertionFrac01
      : limitGaugeState.noGoInsertionFrac01
    : 0.5;
  const effectiveGaugeInsert = Math.min(maxGaugeInsertion, Math.max(0, gaugeSlideBonus));
  const stylusTraverseZ = Math.sin(effectiveAngleRad * 2) * 2.2;

  if (isExternalShaft) {
    const tiltRad = (axialTiltDeg * Math.PI) / 180;
    const clampCenterX = getMicrometerClampCenterX(jawMm, 25);
    const nominalTopY = shaftCenterY + spec.nominalDiameterMm * 0.5;
    const shaftDialHeadY = nominalTopY + 62.6 - 2.0;
    const endBlockZ = spec.lengthMm * 0.42;

    return (
      <group>
        {/* Twin End V-Block Supports leaving middle measuring bay completely clear */}
        <PrecisionVBlock3D position={[0, 0, -endBlockZ]} width={44} height={36} length={10} />
        <PrecisionVBlock3D position={[0, 0, endBlockZ]} width={44} height={36} length={10} />

        {/* Defect-Injected Shaft seated tangentially in V-Blocks */}
        <mesh
          position={[0, shaftCenterY, 0]}
          rotation={[0, 0, effectiveAngleRad]}
          geometry={workpieceGeom}
          material={workpieceMat}
          castShadow
          receiveShadow
        />

        {/* Coupled Measuring Instrument positioned at axial station `zStation` */}
        {isPureDial ? (
          <PrecisionDialIndicator3D
            position={[0, 0, zStation - 4]}
            headHeightY={shaftDialHeadY}
            plungerStrokeMm={physicsState.plungerStrokeMm}
            bezelOffsetMm={physicsState.bezelOffsetMm}
            probeMode="vertical"
          />
        ) : activeTool === 'limit_gauge' ? (
          <SmoothLimitGauge3D
            gaugeType="snap"
            nominalMm={spec.nominalDiameterMm}
            activeEnd={activeGaugeEnd}
            insertionFrac01={effectiveGaugeInsert}
            position={[0, shaftCenterY, zStation]}
            onDragInsertDelta={(d) =>
              setGaugeSlideBonus((prev) => Math.max(0, Math.min(1, prev + d)))
            }
            onDragStateChange={onDragStateChange}
          />
        ) : activeTool === 'roughness_profilometer' ? (
          <RoughnessProfilometer3D
            stylusContactPos={[0, nominalTopY, zStation]}
            traverseOffsetZ={stylusTraverseZ}
            isInternalBore={false}
          />
        ) : isVernier ? (
          <group position={[0, shaftCenterY + 26, zStation]} rotation={[0, tiltRad, 0]}>
            <PrecisionVernierCaliper3D
              position={[-jawMm / 2, 0, 0]}
              openingMm={jawMm}
              divisions={activeTool === 'vernier_caliper_005' ? 20 : 50}
              isLocked={isLockScrewTightened}
              onSliderDragDeltaMm={handleJawDragDelta}
              onDragStateChange={onDragStateChange}
            />
          </group>
        ) : activeTool === 'outside_micrometer_001' && isSettingRodInserted ? (
          /* Elevated Setting Rod Zeroing Station above the shaft */
          <group position={[0, shaftCenterY + 34, 0]}>
            <SettingRod25mm3D position={[0, 0, 0]} />
            <PrecisionMicrometer3D
              position={[-clampCenterX, 0, 0]}
              readingMm={jawMm}
              rangeStartMm={25}
              onThimbleDragDeltaMm={handleJawDragDelta}
              onDragStateChange={onDragStateChange}
            />
          </group>
        ) : (
          <group position={[0, shaftCenterY, zStation]} rotation={[0, tiltRad, 0]}>
            <PrecisionMicrometer3D
              position={[-clampCenterX, 0, 0]}
              readingMm={jawMm}
              rangeStartMm={25}
              onThimbleDragDeltaMm={handleJawDragDelta}
              onDragStateChange={onDragStateChange}
            />
          </group>
        )}
      </group>
    );
  }

  // Internal bore workpiece on 3-jaw rotary chuck
  const ringMidHeightY = 8 + spec.lengthMm * 0.5;
  const ringTopY = 8 + spec.lengthMm;
  const boreDialHeadY = ringMidHeightY + 59.5;
  const boreDialX = -(spec.nominalDiameterMm * 0.5 - 9.6);
  const ringOuterR = spec.nominalDiameterMm * 0.5 + 12;
  const tiltRad = (axialTiltDeg * Math.PI) / 180;
  const insideMicroRangeStart = spec.nominalDiameterMm >= 48 ? 35 : 25;

  return (
    <group>
      <RotaryIndexingBase3D
        angleRad={effectiveAngleRad}
        outerRadiusMm={ringOuterR}
        threeJawOverclampUm={threeJawOverclampUm}
        onDragAngleDeg={handleChuckDragDeg}
        onDragStateChange={onDragStateChange}
      />

      {/* Ring resting flat on 8 mm chuck (bore axis +Y upward) */}
      <group position={[0, ringMidHeightY, 0]} rotation={[0, effectiveAngleRad, 0]}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          geometry={workpieceGeom}
          material={workpieceMat}
          castShadow
          receiveShadow
        />
      </group>

      {isVernier ? (
        <group
          position={[0, ringTopY + 14, lateralOffsetMm]}
          rotation={[0, 0, Math.PI - tiltRad]}
        >
          <PrecisionVernierCaliper3D
            position={[-jawMm / 2, 0, 0]}
            openingMm={jawMm}
            divisions={activeTool === 'vernier_caliper_005' ? 20 : 50}
            isLocked={isLockScrewTightened}
            onSliderDragDeltaMm={(d) => handleJawDragDelta(-d)}
            onDragStateChange={onDragStateChange}
          />
        </group>
      ) : activeTool === 'bore_gauge_001' ? (
        <PrecisionBoreGauge3D
          position={[0, ringMidHeightY, lateralOffsetMm]}
          rotation={[0, 0, tiltRad]}
          boreSpanMm={jawMm}
          plungerStrokeMm={physicsState.plungerStrokeMm}
          bezelOffsetMm={physicsState.bezelOffsetMm}
        />
      ) : activeTool === 'inside_micrometer_001' ? (
        <PrecisionInsideMicrometer3D
          position={[0, ringMidHeightY + 3, lateralOffsetMm]}
          rotation={[0, 0, tiltRad]}
          readingMm={jawMm}
          rangeStartMm={insideMicroRangeStart}
          onThimbleDragDeltaMm={handleJawDragDelta}
          onDragStateChange={onDragStateChange}
        />
      ) : activeTool === 'limit_gauge' ? (
        <SmoothLimitGauge3D
          gaugeType="plug"
          nominalMm={spec.nominalDiameterMm}
          activeEnd={activeGaugeEnd}
          insertionFrac01={effectiveGaugeInsert}
          position={[0, ringTopY + 2, 0]}
          onDragInsertDelta={(d) =>
            setGaugeSlideBonus((prev) => Math.max(0, Math.min(1, prev + d)))
          }
          onDragStateChange={onDragStateChange}
        />
      ) : activeTool === 'roughness_profilometer' ? (
        <RoughnessProfilometer3D
          stylusContactPos={[-(spec.nominalDiameterMm * 0.5 - 1.5), ringMidHeightY, 0]}
          traverseOffsetZ={stylusTraverseZ}
          isInternalBore
        />
      ) : (
        <PrecisionDialIndicator3D
          position={[boreDialX, 0, -4]}
          headHeightY={boreDialHeadY}
          plungerStrokeMm={physicsState.plungerStrokeMm}
          bezelOffsetMm={physicsState.bezelOffsetMm}
          probeMode="bore_lever"
        />
      )}
    </group>
  );
}

export interface WorkbenchCanvasProps {
  readonly labMode: 'cad_bvh' | 'defect_instrument';
  readonly selectedPartId: string;
  readonly isSpinning: boolean;
  readonly spinSpeedMultiplier?: number;
  readonly probeState: ProbeMeasurementState;
  readonly onLivePhysicsChange: (
    physics: MeasurementPhysicsOutput | null,
    plungerStrokeMm: number | null,
    displayedJawMm: number | null,
    angleRad?: number | null,
  ) => void;
  readonly onPolarSample?: (sample: PolarSamplePoint | PolarSamplePoint[]) => void;
  readonly onProbeChange: (probe: ProbeMeasurementState) => void;
}

export function WorkbenchCanvas({
  labMode,
  selectedPartId,
  isSpinning,
  spinSpeedMultiplier = 1,
  probeState,
  onLivePhysicsChange,
  onPolarSample,
  onProbeChange,
}: WorkbenchCanvasProps) {
  ensureBvhPatched();

  const cameraPreset = useMetrologyStore((s) => s.cameraPreset);
  const activeTool = useMetrologyStore((s) => s.activeTool);
  const activeWorkpieceId = useMetrologyStore((s) => s.activeWorkpieceId);
  const isSettingRodInserted = useMetrologyStore((s) => s.isSettingRodInserted);
  const [isToolDragging, setIsToolDragging] = useState(false);

  const selectedPart = useMemo(
    () => getCadPartById(selectedPartId) ?? CAD_PART_CATALOG[0],
    [selectedPartId],
  );

  const closeupOverride = useMemo(() => {
    if (labMode === 'cad_bvh') {
      return { pos: [42, 42, 58] as [number, number, number], target: [0, 14, 0] as [number, number, number] };
    }
    const spec =
      PRESET_WORKPIECES[activeWorkpieceId] ??
      PRESET_WORKPIECES.shaft_30_k6_journal;
    const isInternal = spec.surfaceType === 'internal';
    const isVernierTool =
      activeTool === 'vernier_caliper_002' || activeTool === 'vernier_caliper_005';

    if (isVernierTool) {
      if (isInternal) {
        const beamY = 8 + spec.lengthMm + 14;
        return {
          pos: [-36, beamY + 4, 64] as [number, number, number],
          target: [-32, beamY + 2, 0] as [number, number, number],
        };
      }
      const beamY = 22 + spec.nominalDiameterMm * 0.5 * Math.SQRT2 + 26;
      return {
        pos: [38, beamY - 1, 58] as [number, number, number],
        target: [36, beamY - 2, 0] as [number, number, number],
      };
    }

    if (isInternal && activeTool === 'bore_gauge_001') {
      const dialY = 8 + spec.lengthMm * 0.5 + 58;
      return {
        pos: [0, dialY + 4, 66] as [number, number, number],
        target: [0, dialY, 0] as [number, number, number],
      };
    }

    if (isInternal && activeTool === 'inside_micrometer_001') {
      const midY = 8 + spec.lengthMm * 0.5 + 3;
      return {
        pos: [2, midY + 28, 36] as [number, number, number],
        target: [2, midY, 0] as [number, number, number],
      };
    }

    if (isInternal) {
      const dialX = -(spec.nominalDiameterMm * 0.5 - 9.6);
      const dialHeadY = 8 + spec.lengthMm * 0.5 + 59.5;
      return {
        pos: [dialX, dialHeadY + 4, 66] as [number, number, number],
        target: [dialX, dialHeadY, 0] as [number, number, number],
      };
    }
    if (activeTool === 'dial_indicator_001' || activeTool === 'bore_gauge_001') {
      const dialHeadY = 22 + spec.nominalDiameterMm * 0.5 * Math.SQRT2 + spec.nominalDiameterMm * 0.5 + 60.6;
      return {
        pos: [0, dialHeadY + 4, 68] as [number, number, number],
        target: [0, dialHeadY, 0] as [number, number, number],
      };
    }
    if (activeTool === 'outside_micrometer_001' && isSettingRodInserted) {
      const rodY = 22 + spec.nominalDiameterMm * 0.5 * Math.SQRT2 + 34;
      return {
        pos: [44, rodY + 3, 52] as [number, number, number],
        target: [40, rodY, 0] as [number, number, number],
      };
    }
    return { pos: [52, 46, 54] as [number, number, number], target: [47, 43, 0] as [number, number, number] };
  }, [labMode, activeTool, activeWorkpieceId, isSettingRodInserted]);

  const handleProbeUpdate = (next: ProbeMeasurementState) => {
    onProbeChange(next);
  };

  const handlePickPoint = (pt: [number, number, number]) => {
    if (!probeState.pointA || (probeState.pointA && probeState.pointB)) {
      onProbeChange({
        ...probeState,
        pointA: pt,
        pointB: null,
        measuredSpanMm: null,
      });
      return;
    }
    const dx = pt[0] - probeState.pointA[0];
    const dy = pt[1] - probeState.pointA[1];
    const dz = pt[2] - probeState.pointA[2];
    const dist = Math.hypot(dx, dy, dz);
    onProbeChange({
      ...probeState,
      pointB: pt,
      measuredSpanMm: Number(dist.toFixed(4)),
    });
  };

  return (
    <div className="relative h-full w-full select-none bg-slate-100">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [145, 115, 195], fov: 38, near: 0.5, far: 2500 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <LabEnvironment
          cameraPreset={cameraPreset}
          closeupOverride={closeupOverride}
          orbitEnabled={!isToolDragging}
        />

        {labMode === 'cad_bvh' ? (
          <CanvasErrorBoundary fallback={<LoadingWireframePlaceholder />}>
            <Suspense fallback={<LoadingWireframePlaceholder />}>
              <CadPartBvhViewer
                part={selectedPart}
                probeState={probeState}
                onProbeChange={handleProbeUpdate}
                onPickPoint={handlePickPoint}
              />
            </Suspense>
          </CanvasErrorBoundary>
        ) : (
          <DefectInstrumentScene
            isSpinning={isSpinning}
            spinSpeedMultiplier={spinSpeedMultiplier}
            onPhysicsSample={(phys, stroke, jawMm, angleRad) =>
              onLivePhysicsChange(phys, stroke, jawMm, angleRad)
            }
            onPolarSample={onPolarSample}
            onDragStateChange={setIsToolDragging}
          />
        )}
      </Canvas>
    </div>
  );
}
