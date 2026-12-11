'use client';

/**
 * Stage 1 Interactive 3D Direct-Manipulation Hands-On Assembly & 12,000 rpm Test Bench.
 *
 * Every unmounted part (Torque Key, Driven Gear, Main Bearing, MB6 Washer, KM6 Locknut)
 * is grabbed and dragged directly in 3D with the mouse:
 * - Follows a HIDDEN 2-stage physical motion path (staging -> front coaxial entry [0,0,+68] ->
 *   dead-ahead coaxial +Z to -Z insertion) with magnetic auto-snap.
 * - Never teleports or clips through the shaft side; enforces single-end stepped-shaft order
 *   and SKF induction-heating shrink-fit physics during the drag itself.
 */

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from '@react-three/drei';
import * as THREE from 'three';
import {
  ASSEMBLY_PART_PATHS,
  checkBearingMountAttempt,
  checkSequentialMountOrder,
  evaluateHiddenAssemblyPath,
  projectPointOntoHiddenPath,
  type AssemblyPartId,
  type AssemblyWorkbenchState,
  type Stage1DesignEvaluation,
  type TestBenchRunResult,
} from '@/core/metrology';

export interface InteractiveAssemblyCanvasProps {
  readonly evaluation: Stage1DesignEvaluation;
  readonly assemblyState: AssemblyWorkbenchState;
  readonly isRunningTest: boolean;
  readonly testRunResult: TestBenchRunResult | null;
  readonly onPartMounted: (partId: AssemblyPartId, messageZh: string, tone: 'pass' | 'warn') => void;
  readonly onPartBlocked: (partId: AssemblyPartId, reasonZh: string) => void;
}

const PATHS = {
  shaftKm6: '/models/parts/occt_stepped_shaft_km6.glb',
  bearing6206: '/models/parts/occt_bearing_6206.glb',
  bearing7006c: '/models/parts/occt_bearing_7006c.glb',
  bearing30206: '/models/parts/occt_bearing_30206.glb',
  helicalWheel: '/models/parts/occt_helical_gear_wheel.glb?v=2',
  spurWheel: '/models/parts/occt_spur_gear_wheel.glb?v=2',
} as const;

function resolveBearingPath(kind: Stage1DesignEvaluation['selection']['bearingKind']): string {
  if (kind === 'deep_groove') return PATHS.bearing6206;
  if (kind === 'tapered_roller') return PATHS.bearing30206;
  return PATHS.bearing7006c;
}

function isPartInstalled(partId: AssemblyPartId, s: AssemblyWorkbenchState): boolean {
  if (partId === 'torqueKey') return s.torqueKeyInstalled;
  if (partId === 'gear') return s.gearInstalled;
  if (partId === 'bearing') return s.bearingInstalled;
  if (partId === 'mb6') return s.mb6Installed;
  return s.km6Installed;
}

function AssemblyBenchScene({
  evaluation,
  assemblyState,
  isRunningTest,
  testRunResult,
  onPartMounted,
  onPartBlocked,
  draggingPart,
  setDraggingPart,
  setHoveredPart,
}: InteractiveAssemblyCanvasProps & {
  draggingPart: AssemblyPartId | null;
  setDraggingPart: (p: AssemblyPartId | null) => void;
  setHoveredPart: (p: AssemblyPartId | null) => void;
}) {
  const { camera, gl } = useThree();
  const shaftGltf = useGLTF(PATHS.shaftKm6);
  const bearingGltf = useGLTF(resolveBearingPath(evaluation.selection.bearingKind));
  const gearGltf = useGLTF(
    evaluation.selection.gearKind === 'helical_gear' ? PATHS.helicalWheel : PATHS.spurWheel,
  );

  const { shaftOnly, mb6Only, km6Only } = useMemo(() => {
    const sClone = shaftGltf.scene.clone(true);
    const wClone = shaftGltf.scene.clone(true);
    const nClone = shaftGltf.scene.clone(true);
    sClone.traverse((o) => {
      if (o.name === 'mb6_washer' || o.name === 'km6_locknut') o.visible = false;
    });
    wClone.traverse((o) => {
      if (o.name === 'stepped_shaft' || o.name === 'km6_locknut') o.visible = false;
    });
    nClone.traverse((o) => {
      if (o.name === 'stepped_shaft' || o.name === 'mb6_washer') o.visible = false;
    });
    return { shaftOnly: sClone, mb6Only: wClone, km6Only: nClone };
  }, [shaftGltf.scene]);

  const bearingScene = useMemo(() => bearingGltf.scene.clone(true), [bearingGltf.scene]);
  const gearScene = useMemo(() => gearGltf.scene.clone(true), [gearGltf.scene]);

  const benchRef = useRef<THREE.Group>(null);
  const shaftSpinRef = useRef<THREE.Group>(null);
  const bearingGroupRef = useRef<THREE.Group>(null);
  const mb6GroupRef = useRef<THREE.Group>(null);
  const km6GroupRef = useRef<THREE.Group>(null);
  const keyGroupRef = useRef<THREE.Group>(null);
  const gearGroupRef = useRef<THREE.Group>(null);
  const faultGlowRef = useRef<THREE.Mesh>(null);
  const blockFlashRef = useRef<THREE.Mesh>(null);

  // Smooth per-part path progress t in [0, 1] along its hidden coaxial rail
  const partT = useRef<Record<AssemblyPartId, number>>({
    torqueKey: 0,
    gear: 0,
    bearing: 0,
    mb6: 0,
    km6: 0,
  });
  const dragTargetT = useRef<number>(0);
  const blockFlashTimer = useRef<number>(0);
  const lastBlockNotice = useRef<number>(0);

  // Validate whether partId is physically allowed to enter the shaft right now
  const validatePartMount = useCallback(
    (partId: AssemblyPartId): { allowed: boolean; reasonZh: string; tone: 'pass' | 'warn' } => {
      const orderRes = checkSequentialMountOrder(partId, assemblyState);
      if (!orderRes.allowed) {
        return { allowed: false, reasonZh: orderRes.reasonZh, tone: 'warn' };
      }
      if (partId === 'bearing') {
        const thermalRes = checkBearingMountAttempt(evaluation, assemblyState.bearingTempC);
        if (!thermalRes.allowed) {
          return { allowed: false, reasonZh: thermalRes.reasonZh, tone: 'warn' };
        }
        return {
          allowed: true,
          reasonZh: thermalRes.reasonZh,
          tone: assemblyState.bearingTempC > 120 ? 'warn' : 'pass',
        };
      }
      return { allowed: true, reasonZh: orderRes.reasonZh, tone: 'pass' };
    },
    [assemblyState, evaluation],
  );

  // Global pointermove / pointerup listeners while dragging a 3D part
  useEffect(() => {
    if (!draggingPart) return;
    const dom = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hitWorld = new THREE.Vector3();
    const dragPlane = new THREE.Plane();

    const computeProjectedT = (clientX: number, clientY: number): number => {
      if (!benchRef.current) return dragTargetT.current;
      const rect = dom.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      // Horizontal plane in bench local space passing through shaft centerline (y=0)
      benchRef.current.updateMatrixWorld();
      const originW = new THREE.Vector3(0, 0, 0).applyMatrix4(benchRef.current.matrixWorld);
      const upW = new THREE.Vector3(0, 1, 0)
        .applyMatrix4(benchRef.current.matrixWorld)
        .sub(originW)
        .normalize();
      dragPlane.setFromNormalAndCoplanarPoint(upW, originW);

      if (!raycaster.ray.intersectPlane(dragPlane, hitWorld)) {
        return dragTargetT.current;
      }
      const localPt = benchRef.current.worldToLocal(hitWorld.clone());
      return projectPointOntoHiddenPath(draggingPart, [localPt.x, localPt.y, localPt.z]);
    };

    const handleMove = (ev: PointerEvent) => {
      let nextT = computeProjectedT(ev.clientX, ev.clientY);

      // Physical hard-stop enforcement once part reaches shaft front entry (t > 0.56)
      if (nextT > 0.56) {
        const check = validatePartMount(draggingPart);
        if (!check.allowed) {
          nextT = 0.6;
          blockFlashTimer.current = 1.0;
          const now = performance.now();
          if (now - lastBlockNotice.current > 900) {
            lastBlockNotice.current = now;
            onPartBlocked(draggingPart, check.reasonZh);
          }
        } else if (nextT >= 0.78) {
          // Magnetic Auto-Snap! Lock into seated assembly along the hidden coaxial rail
          dragTargetT.current = 1.0;
          setDraggingPart(null);
          onPartMounted(draggingPart, check.reasonZh, check.tone);
          return;
        }
      }
      dragTargetT.current = nextT;
    };

    const handleUp = () => {
      const tNow = dragTargetT.current;
      if (tNow >= 0.52) {
        const check = validatePartMount(draggingPart);
        if (check.allowed) {
          dragTargetT.current = 1.0;
          setDraggingPart(null);
          onPartMounted(draggingPart, check.reasonZh, check.tone);
          return;
        }
        blockFlashTimer.current = 1.0;
        onPartBlocked(draggingPart, check.reasonZh);
      }
      setDraggingPart(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [draggingPart, camera, gl, validatePartMount, onPartMounted, onPartBlocked, setDraggingPart]);

  const startDrag = useCallback(
    (partId: AssemblyPartId) => (e: ThreeEvent<PointerEvent>) => {
      if (isRunningTest || isPartInstalled(partId, assemblyState)) return;
      e.stopPropagation();
      dragTargetT.current = Math.max(0.08, partT.current[partId]);
      setDraggingPart(partId);
    },
    [isRunningTest, assemblyState, setDraggingPart],
  );

  const hoverBind = useCallback(
    (partId: AssemblyPartId) => ({
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        if (isRunningTest || isPartInstalled(partId, assemblyState)) return;
        e.stopPropagation();
        setHoveredPart(partId);
      },
      onPointerOut: () => setHoveredPart(null),
    }),
    [isRunningTest, assemblyState, setHoveredPart],
  );

  const heatRatio = Math.max(0, Math.min(1, (assemblyState.bearingTempC - 20) / 100));

  useFrame((state, dt) => {
    const k = Math.min(1, dt * 8.0);
    const t = state.clock.elapsedTime;

    const partRefs: Record<AssemblyPartId, React.RefObject<THREE.Group | null>> = {
      torqueKey: keyGroupRef,
      gear: gearGroupRef,
      bearing: bearingGroupRef,
      mb6: mb6GroupRef,
      km6: km6GroupRef,
    };

    (['torqueKey', 'gear', 'bearing', 'mb6', 'km6'] as AssemblyPartId[]).forEach((id) => {
      const installed = isPartInstalled(id, assemblyState);
      const goalT = installed ? 1.0 : draggingPart === id ? dragTargetT.current : 0.0;
      partT.current[id] = THREE.MathUtils.lerp(partT.current[id], goalT, k);

      const grp = partRefs[id].current;
      if (!grp) return;

      const pose = evaluateHiddenAssemblyPath(id, partT.current[id]);
      let px = pose.pos[0];
      let py = pose.pos[1];
      let pz = pose.pos[2];

      // Add live 12,000 rpm test-bench fault motion when running
      if (id === 'bearing' && installed && isRunningTest && testRunResult) {
        if (testRunResult.faultCode === 'AXIAL_WALKOUT') {
          pz += 9 + Math.sin(t * 9) * 3.5;
        } else if (
          testRunResult.faultCode === 'THERMAL_SEIZURE' ||
          testRunResult.faultCode === 'EXCESSIVE_INTERFERENCE_LOCK' ||
          testRunResult.faultCode === 'BEARING_OVERHEAT_TEMPERED'
        ) {
          px += Math.sin(t * 48) * 1.3;
          py += Math.cos(t * 53) * 1.3;
        }
      }

      // KM6 axial advance as wrench torque tightens (0..35 N·m)
      if (id === 'km6' && installed) {
        pz += (1 - Math.min(1, assemblyState.km6TorqueNm / 35)) * 5.5;
      }

      grp.position.set(px, py, pz);
      grp.rotation.y = pose.rotY;

      if (id === 'km6') {
        const wrenchRot = installed ? (assemblyState.km6TorqueNm / 35) * Math.PI * 2.5 : 0;
        grp.rotation.z = pose.rotZ + wrenchRot;
      } else if (!isRunningTest || id !== 'gear') {
        grp.rotation.z = pose.rotZ;
      }
    });

    // Live 12,000 rpm spin physics
    if (isRunningTest && testRunResult) {
      const isSeized =
        testRunResult.faultCode === 'THERMAL_SEIZURE' ||
        testRunResult.faultCode === 'EXCESSIVE_INTERFERENCE_LOCK';
      const omega = isSeized ? 1.4 : 11.5;

      if (shaftSpinRef.current) shaftSpinRef.current.rotation.z += dt * omega;
      if (gearGroupRef.current && assemblyState.gearInstalled) {
        if (testRunResult.faultCode !== 'GEAR_SLIP_NO_TORQUE') {
          gearGroupRef.current.rotation.z += dt * omega;
        }
      }
      if (assemblyState.bearingInstalled) {
        const inner = bearingScene.getObjectByName('inner_ring');
        const rollers = bearingScene.getObjectByName('rolling_elements');
        const cage = bearingScene.getObjectByName('cage');
        const innerOmega = testRunResult.faultCode === 'INNER_RING_CREEP' ? omega * 0.45 : omega;
        if (inner) inner.rotation.z += dt * innerOmega;
        if (rollers) rollers.rotation.z += dt * innerOmega * 0.42;
        if (cage) cage.rotation.z += dt * innerOmega * 0.42;
      }
      if (faultGlowRef.current) {
        const mat = faultGlowRef.current.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.8 + 0.9 * Math.abs(Math.sin(t * 7.5));
      }
    }

    if (blockFlashRef.current) {
      if (blockFlashTimer.current > 0) {
        blockFlashTimer.current = Math.max(0, blockFlashTimer.current - dt * 1.8);
        blockFlashRef.current.visible = true;
        const mat = blockFlashRef.current.material as THREE.MeshStandardMaterial;
        mat.opacity = blockFlashTimer.current * 0.85;
      } else {
        blockFlashRef.current.visible = false;
      }
    }
  });

  const faultColor =
    !testRunResult || !isRunningTest
      ? null
      : testRunResult.passed
        ? '#10b981'
        : '#ef4444';

  return (
    <group ref={benchRef} position={[0, -6, 0]} rotation={[0.24, -0.34, 0]} scale={[0.78, 0.78, 0.78]}>
      {/* Workbench Steel Base Plate */}
      <mesh position={[0, -44, -6]} receiveShadow>
        <boxGeometry args={[250, 8, 134]} />
        <meshStandardMaterial color="#334155" metalness={0.68} roughness={0.42} />
      </mesh>

      {/* LEFT STATION: 3D Electromagnetic Induction Bearing Heater */}
      <group position={[-84, -30, 0]}>
        <mesh position={[0, -2, 0]} castShadow>
          <boxGeometry args={[46, 20, 48]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[0, 18, 0]}>
          <boxGeometry args={[12, 24, 12]} />
          <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.28} />
        </mesh>
        <mesh position={[0, 14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[13.5, 3.2, 16, 36]} />
          <meshStandardMaterial
            color="#d97706"
            metalness={0.82}
            roughness={0.24}
            emissive={assemblyState.bearingTempC > 120 ? '#ef4444' : '#f97316'}
            emissiveIntensity={heatRatio * 2.4}
          />
        </mesh>
        {heatRatio > 0.15 && (
          <mesh position={[0, 26, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[22, 1.0, 12, 48]} />
            <meshStandardMaterial
              color={assemblyState.bearingTempC > 120 ? '#f43f5e' : '#fb923c'}
              emissive={assemblyState.bearingTempC > 120 ? '#dc2626' : '#ea580c'}
              emissiveIntensity={heatRatio * 2.0}
              transparent
              opacity={0.75}
            />
          </mesh>
        )}
      </group>

      {/* CENTER STATION: Rear V-Block Cradle (Front +Z left completely open for front coaxial insertion!) */}
      <group position={[0, -28, -42]}>
        <mesh>
          <boxGeometry args={[38, 24, 14]} />
          <meshStandardMaterial color="#475569" metalness={0.74} roughness={0.36} />
        </mesh>
      </group>

      {/* Main Rotor Stepped Shaft (Center) */}
      <group ref={shaftSpinRef}>
        <primitive object={shaftOnly} />
      </group>

      {/* Draggable Bearing (starts on left induction heater) */}
      <group
        ref={bearingGroupRef}
        position={[-84, -2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        onPointerDown={startDrag('bearing')}
        {...hoverBind('bearing')}
      >
        <primitive object={bearingScene} />
      </group>

      {/* Draggable MB6 Lockwasher */}
      <group
        ref={mb6GroupRef}
        position={[78, -22, 16]}
        onPointerDown={startDrag('mb6')}
        {...hoverBind('mb6')}
      >
        <primitive object={mb6Only} />
      </group>

      {/* Draggable KM6 4-Slot Locknut */}
      <group
        ref={km6GroupRef}
        position={[78, -22, -14]}
        onPointerDown={startDrag('km6')}
        {...hoverBind('km6')}
      >
        <primitive object={km6Only} />
      </group>

      {/* Draggable Torque Key / Spline Engagement Bar */}
      <group
        ref={keyGroupRef}
        position={[76, -24, 34]}
        onPointerDown={startDrag('torqueKey')}
        {...hoverBind('torqueKey')}
      >
        <mesh>
          <boxGeometry args={[7.5, 5.2, 22]} />
          <meshStandardMaterial color="#eab308" metalness={0.86} roughness={0.22} />
        </mesh>
      </group>

      {/* Draggable Driven Gear (6-hole OpenCASCADE B-rep) */}
      <group
        ref={gearGroupRef}
        position={[82, 8, -10]}
        onPointerDown={startDrag('gear')}
        {...hoverBind('gear')}
      >
        <primitive object={gearScene} />
      </group>

      {/* Physical Interference / Order Hard-Stop Flash Ring at Shaft Nose */}
      <mesh ref={blockFlashRef} position={[0, 0, 24]} visible={false}>
        <torusGeometry args={[22, 1.8, 16, 48]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#dc2626"
          emissiveIntensity={1.8}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Live Test-Bench Thermal/Fault Ring at Bearing Seat */}
      {faultColor && assemblyState.bearingInstalled && (
        <mesh ref={faultGlowRef} position={[0, 0, 0]}>
          <torusGeometry args={[33.5, 1.4, 16, 48]} />
          <meshStandardMaterial color={faultColor} emissive={faultColor} emissiveIntensity={1.2} />
        </mesh>
      )}
    </group>
  );
}

export function InteractiveAssemblyCanvas(props: InteractiveAssemblyCanvasProps) {
  const { assemblyState, isRunningTest, testRunResult } = props;
  const [draggingPart, setDraggingPart] = useState<AssemblyPartId | null>(null);
  const [hoveredPart, setHoveredPart] = useState<AssemblyPartId | null>(null);

  const activeName = draggingPart
    ? ASSEMBLY_PART_PATHS[draggingPart].nameZh
    : hoveredPart
      ? ASSEMBLY_PART_PATHS[hoveredPart].nameZh
      : null;

  return (
    <div
      className="relative h-full w-full select-none"
      style={{ cursor: draggingPart ? 'grabbing' : hoveredPart ? 'grab' : 'default' }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true }}
        camera={{ position: [0, 56, 184], fov: 38, near: 0.5, far: 1500 }}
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
          <AssemblyBenchScene
            {...props}
            draggingPart={draggingPart}
            setDraggingPart={setDraggingPart}
            setHoveredPart={setHoveredPart}
          />
        </Suspense>

        <ContactShadows position={[0, -48, 0]} opacity={0.28} scale={280} blur={2.4} far={110} />
        <OrbitControls
          makeDefault
          enabled={draggingPart === null}
          enableDamping
          dampingFactor={0.07}
          minDistance={60}
          maxDistance={340}
        />
      </Canvas>

      {/* Top HUD Status Strip */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-md border border-slate-300 bg-white/92 px-2 py-0.5 text-[11px] font-semibold text-slate-800 shadow-xs">
            左：电磁感应加热器 ({assemblyState.bearingTempC} °C)
          </span>
          <span className="rounded-md border border-sky-300 bg-sky-950/88 px-2 py-0.5 text-[11px] font-semibold text-sky-50 shadow-xs">
            {draggingPart
              ? `正在拖拽「${activeName}」→ 推向主轴正前方自动吸附装入`
              : hoveredPart
                ? `按住左键拖拽「${activeName}」从正前方装配`
                : '直接用鼠标拖拽任意零件至主轴正前方自动吸附装入'}
          </span>
        </div>
        {isRunningTest && testRunResult && (
          <span
            className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-bold shadow-sm ${
              testRunResult.passed
                ? 'border-emerald-300 bg-emerald-950/90 text-emerald-100'
                : 'border-rose-300 bg-rose-950/90 text-rose-100'
            }`}
          >
            {testRunResult.targetRpm.toLocaleString()} rpm · {testRunResult.steadyTempC} °C · {testRunResult.vibrationMmS} mm/s
          </span>
        )}
      </div>
    </div>
  );
}
