'use client';

/**
 * Phase B: Task 1 (6-Step Aerospace Bearing & Interchangeability Design) Dedicated 3D Scenes.
 *
 * Every single step (0..5) renders its own academically accurate, interactive 3D engineering scene:
 * - Step 0 (`EngineSpindle3D`): 4 cutaway engine rotor topologies (Turbofan / Turbojet / Turboshaft / Piston)
 * - Step 1 (`BearingAnatomy3D`): 3 rolling bearing anatomies (Deep Groove / Angular Contact α=25° / Tapered Roller) + Exploded + Cutaway
 * - Step 2 (`FitAssembly3D`): Shaft-Bearing inner ring press-fit, interference pressure, and loose-fit creep slippage
 * - Step 3 (`KeySpline3D`): Parallel Flat Key (GB/T 1096) vs 12-Tooth Involute Spline (GB/T 3478) torque transmission
 * - Step 4 (`GearMesh3D`): Meshing Spur Gear (β=0°) vs Helical Gear (β=18°) pair with axial thrust vector Fa
 * - Step 5 (`FinalSpindleAssembly3D`): Complete parametric 3D assembly combining the student's exact 5 choices
 */

import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Stage1DesignEvaluation } from '@/core/metrology';

export interface DesignStageCanvasProps {
  readonly stepIndex: number;
  readonly evaluation: Stage1DesignEvaluation;
  readonly isExploded: boolean;
  readonly isCutaway: boolean;
  readonly isSpinning: boolean;
  readonly showLabels: boolean;
}

function CalloutTag({
  position,
  text,
  tone = 'default',
}: {
  position: [number, number, number];
  text: string;
  tone?: 'default' | 'accent' | 'danger' | 'success';
}) {
  const cls =
    tone === 'danger'
      ? 'border-rose-400 bg-rose-950/90 text-rose-100'
      : tone === 'success'
        ? 'border-emerald-400 bg-emerald-950/90 text-emerald-100'
        : tone === 'accent'
          ? 'border-sky-400 bg-sky-950/90 text-sky-100'
          : 'border-slate-300 bg-white/95 text-slate-900';

  return (
    <Html position={position} center distanceFactor={190} zIndexRange={[10, 0]}>
      <div
        className={`pointer-events-none whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold shadow-sm ${cls}`}
      >
        {text}
      </div>
    </Html>
  );
}

function ForceArrow3D({
  origin,
  dir,
  length = 28,
  color = '#dc2626',
  label,
}: {
  origin: [number, number, number];
  dir: [number, number, number];
  length?: number;
  color?: string;
  label?: string;
}) {
  const norm = useMemo(() => new THREE.Vector3(...dir).normalize(), [dir]);
  const end = useMemo(
    () =>
      [
        origin[0] + norm.x * length,
        origin[1] + norm.y * length,
        origin[2] + norm.z * length,
      ] as [number, number, number],
    [origin, norm, length],
  );
  const quat = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), norm);
    return q;
  }, [norm]);

  return (
    <group>
      <Line points={[origin, end]} color={color} lineWidth={2.6} />
      <mesh position={end} quaternion={quat}>
        <coneGeometry args={[2.8, 7.5, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
      </mesh>
      {label && (
        <CalloutTag
          position={[end[0] + norm.x * 6, end[1] + norm.y * 6, end[2] + norm.z * 6]}
          text={label}
          tone={color === '#dc2626' ? 'danger' : 'accent'}
        />
      )}
    </group>
  );
}

/** Generate extruded gear or spline geometry cleanly. */
function buildToothedWheelGeometry(
  numTeeth: number,
  pitchRadius: number,
  toothHeight: number,
  boreRadius: number,
  thickness: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const rRoot = pitchRadius - toothHeight * 0.55;
  const rTip = pitchRadius + toothHeight * 0.45;
  const step = (Math.PI * 2) / numTeeth;

  for (let i = 0; i < numTeeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.52;
    const a4 = a0 + step * 0.66;
    const pts: [number, number][] = [
      [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
      [Math.cos(a1) * rRoot, Math.sin(a1) * rRoot],
      [Math.cos(a2) * rTip, Math.sin(a2) * rTip],
      [Math.cos(a3) * rTip, Math.sin(a3) * rTip],
      [Math.cos(a4) * rRoot, Math.sin(a4) * rRoot],
    ];
    if (i === 0) shape.moveTo(pts[0][0], pts[0][1]);
    else shape.lineTo(pts[0][0], pts[0][1]);
    for (let j = 1; j < pts.length; j++) {
      shape.lineTo(pts[j][0], pts[j][1]);
    }
  }
  shape.closePath();

  if (boreRadius > 0.5) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.4,
    bevelSize: 0.35,
    bevelSegments: 2,
  });
  geom.translate(0, 0, -thickness / 2);
  return geom;
}

/* ============================================================================
 * STEP 0: 4 Aerospace Engine Rotor Topologies
 * ==========================================================================*/
function EngineSpindle3D({
  engineKind,
  isSpinning,
  isCutaway,
  showLabels,
}: {
  engineKind: Stage1DesignEvaluation['selection']['engineKind'];
  isSpinning: boolean;
  isCutaway: boolean;
  showLabels: boolean;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotorRef.current && isSpinning) {
      const speed =
        engineKind === 'turbojet'
          ? 2.8
          : engineKind === 'turbofan'
            ? 2.2
            : engineKind === 'turboshaft'
              ? 1.9
              : 1.2;
      rotorRef.current.rotation.x += dt * speed;
    }
  });

  const casingArc = isCutaway ? Math.PI * 1.25 : Math.PI * 2;

  if (engineKind === 'piston') {
    return (
      <group>
        {/* 4-Throw Aviation Piston Crankshaft */}
        <group ref={rotorRef}>
          {/* Main Journals along X */}
          {[-60, -20, 20, 60].map((x, idx) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[8, 8, 14, 32]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.18} />
              </mesh>
              {/* Main Bearing Highlight Ring */}
              {(idx === 1 || idx === 3) && (
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[10.5, 10.5, 10, 32, 1, true]} />
                  <meshStandardMaterial
                    color="#0284c7"
                    transparent
                    opacity={0.45}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              )}
            </group>
          ))}
          {/* 3 Crank Throws */}
          {[-40, 0, 40].map((x, i) => {
            const phase = i * ((Math.PI * 2) / 3);
            const cy = Math.cos(phase) * 18;
            const cz = Math.sin(phase) * 18;
            return (
              <group key={x}>
                <mesh position={[x - 10, cy * 0.5, cz * 0.5]} rotation={[phase, 0, 0]}>
                  <boxGeometry args={[4, 28, 12]} />
                  <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
                </mesh>
                <mesh position={[x + 10, cy * 0.5, cz * 0.5]} rotation={[phase, 0, 0]}>
                  <boxGeometry args={[4, 28, 12]} />
                  <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
                </mesh>
                <mesh position={[x, cy, cz]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[6.5, 6.5, 16, 24]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
                </mesh>
              </group>
            );
          })}
          {/* Propeller Flange */}
          <mesh position={[-74, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[20, 12, 8, 32]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>

        <ForceArrow3D
          origin={[20, 36, 0]}
          dir={[0, -1, 0]}
          length={23}
          color="#0284c7"
          label={showLabels ? '周期爆发径向力 Fr = 9.5 kN' : undefined}
        />
        {showLabels && (
          <>
            <CalloutTag position={[-74, 26, 0]} text="螺旋桨输出法兰 (2400-5500 rpm)" />
            <CalloutTag position={[-20, -22, 0]} text="曲轴主轴承支承轴颈" tone="accent" />
          </>
        )}
      </group>
    );
  }

  const isTurbofan = engineKind === 'turbofan';
  const isTurboshaft = engineKind === 'turboshaft';

  return (
    <group>
      {/* Cutaway Engine Nacelle / Core Casing */}
      <mesh
        position={[0, 0, 0]}
        rotation={[Math.PI * 0.75, 0, Math.PI / 2]}
      >
        <cylinderGeometry
          args={[
            isTurbofan ? 46 : 32,
            isTurbofan ? 34 : 28,
            165,
            40,
            1,
            true,
            0,
            casingArc,
          ]}
        />
        <meshStandardMaterial
          color="#334155"
          metalness={0.65}
          roughness={0.35}
          transparent
          opacity={0.32}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Combustor Glow Ring */}
      <mesh position={[18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[20, 4.5, 16, 36, casingArc]} />
        <meshStandardMaterial
          color="#f97316"
          emissive="#ea580c"
          emissiveIntensity={0.65}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* Rotating Main Spindle + Compressor & Turbine Stages */}
      <group ref={rotorRef}>
        {/* Main Coaxial Hollow Aerospace Shaft */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[7.5, 7.5, 185, 32]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.16} />
        </mesh>

        {/* Front Fan (Turbofan) or Intake Cone */}
        <mesh position={[-84, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[12, 22, 28]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.25} />
        </mesh>

        {isTurbofan && (
          <group position={[-68, 0, 0]}>
            {Array.from({ length: 16 }, (_, i) => {
              const ang = (i / 16) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[0, Math.cos(ang) * 24, Math.sin(ang) * 24]}
                  rotation={[ang + 0.35, 0.3, 0]}
                >
                  <boxGeometry args={[4.5, 30, 1.4]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
                </mesh>
              );
            })}
          </group>
        )}

        {/* Multi-stage Axial Compressor Discs */}
        {[-44, -30, -16, -3].map((x, stageIdx) => {
          const r = 24 - stageIdx * 2;
          return (
            <group key={x} position={[x, 0, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[r * 0.55, r * 0.55, 4, 24]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
              </mesh>
              {Array.from({ length: 14 }, (_, bi) => {
                const ang = (bi / 14) * Math.PI * 2;
                return (
                  <mesh
                    key={bi}
                    position={[0, Math.cos(ang) * r * 0.78, Math.sin(ang) * r * 0.78]}
                    rotation={[ang, 0.28, 0]}
                  >
                    <boxGeometry args={[3, r * 0.5, 1.1]} />
                    <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
                  </mesh>
                );
              })}
            </group>
          );
        })}

        {/* High-Pressure & Power Turbine Discs */}
        {[42, 58].map((x, ti) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[16 + ti * 2, 16 + ti * 2, 4.5, 24]} />
              <meshStandardMaterial color="#b45309" metalness={0.75} roughness={0.3} />
            </mesh>
            {Array.from({ length: 16 }, (_, bi) => {
              const ang = (bi / 16) * Math.PI * 2;
              const rr = 22 + ti * 2.5;
              return (
                <mesh
                  key={bi}
                  position={[0, Math.cos(ang) * rr, Math.sin(ang) * rr]}
                  rotation={[ang, -0.32, 0]}
                >
                  <boxGeometry args={[3.2, 11, 1.1]} />
                  <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.28} />
                </mesh>
              );
            })}
          </group>
        ))}

        {/* Turboshaft Reduction Output Gear Flange */}
        {isTurboshaft && (
          <mesh position={[86, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[22, 22, 8, 28]} />
            <meshStandardMaterial color="#0f766e" metalness={0.8} roughness={0.22} />
          </mesh>
        )}
      </group>

      {/* Highlighted Main Bearing Support Stations (#1 Front Thrust & #2 Rear Roller) */}
      {[-54, 30].map((bx, idx) => (
        <mesh key={bx} position={[bx, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[12.5, 2.6, 16, 32]} />
          <meshStandardMaterial
            color={idx === 0 ? '#0ea5e9' : '#10b981'}
            emissive={idx === 0 ? '#0284c7' : '#059669'}
            emissiveIntensity={0.55}
          />
        </mesh>
      ))}

      {/* Force Vectors */}
      <ForceArrow3D
        origin={[-54, 42, 0]}
        dir={[0, -1, 0]}
        length={24}
        color="#0284c7"
        label={
          showLabels
            ? `径向载荷 Fr = ${isTurboshaft ? '22.0' : isTurbofan ? '18.5' : '14.0'} kN`
            : undefined
        }
      />
      <ForceArrow3D
        origin={[-88, 16, 0]}
        dir={[1, 0, 0]}
        length={30}
        color="#dc2626"
        label={
          showLabels
            ? `气动轴向推力 Fa = ${isTurbofan ? '24.0' : isTurboshaft ? '15.0' : '19.5'} kN`
            : undefined
        }
      />

      {showLabels && (
        <>
          <CalloutTag
            position={[-54, -22, 0]}
            text="#1 主推力支承轴承位 (选型目标)"
            tone="accent"
          />
          <CalloutTag position={[18, 30, 0]} text="环形高温燃烧室" />
          <CalloutTag
            position={[56, -26, 0]}
            text={isTurboshaft ? '动力涡轮与减速输出端' : '高压涡轮转子支点'}
          />
        </>
      )}
    </group>
  );
}

/* ============================================================================
 * STEP 1: 3 Rolling Bearing Anatomies + Exploded View + Contact Angle Cone
 * ==========================================================================*/
export function BearingAnatomy3D({
  bearingKind,
  isExploded,
  isCutaway,
  isSpinning,
  showLabels,
}: {
  bearingKind: Stage1DesignEvaluation['selection']['bearingKind'];
  isExploded: boolean;
  isCutaway: boolean;
  isSpinning: boolean;
  showLabels: boolean;
}) {
  const innerGroupRef = useRef<THREE.Group>(null);
  const rollingGroupRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!isSpinning) return;
    if (innerGroupRef.current) innerGroupRef.current.rotation.z += dt * 1.6;
    if (rollingGroupRef.current) rollingGroupRef.current.rotation.z += dt * 0.72;
  });

  const arc = isCutaway ? Math.PI * 1.55 : Math.PI * 2;
  const explodeZ = isExploded ? 34 : 0;

  const outerProfile = useMemo(() => {
    if (bearingKind === 'tapered_roller') {
      return [
        new THREE.Vector2(37, -10),
        new THREE.Vector2(43.2, -10),
        new THREE.Vector2(44, -9.2),
        new THREE.Vector2(44, 9.2),
        new THREE.Vector2(43.2, 10),
        new THREE.Vector2(33, 10),
        new THREE.Vector2(37, -10),
      ];
    }
    if (bearingKind === 'angular_contact') {
      return [
        new THREE.Vector2(36.5, -10),
        new THREE.Vector2(43.2, -10),
        new THREE.Vector2(44, -9.2),
        new THREE.Vector2(44, 9.2),
        new THREE.Vector2(43.2, 10),
        new THREE.Vector2(33.2, 10),
        new THREE.Vector2(33.2, 3),
        new THREE.Vector2(36.5, -4),
        new THREE.Vector2(36.5, -10),
      ];
    }
    return [
      new THREE.Vector2(34.5, -10),
      new THREE.Vector2(43.2, -10),
      new THREE.Vector2(44, -9.2),
      new THREE.Vector2(44, 9.2),
      new THREE.Vector2(43.2, 10),
      new THREE.Vector2(34.5, 10),
      new THREE.Vector2(34.5, 4),
      new THREE.Vector2(36.8, 0),
      new THREE.Vector2(34.5, -4),
      new THREE.Vector2(34.5, -10),
    ];
  }, [bearingKind]);

  const innerProfile = useMemo(() => {
    if (bearingKind === 'tapered_roller') {
      return [
        new THREE.Vector2(18, -11),
        new THREE.Vector2(28.5, -11),
        new THREE.Vector2(24.5, 9),
        new THREE.Vector2(27, 9),
        new THREE.Vector2(27, 11),
        new THREE.Vector2(18.8, 11),
        new THREE.Vector2(18, 10.2),
        new THREE.Vector2(18, -11),
      ];
    }
    if (bearingKind === 'angular_contact') {
      return [
        new THREE.Vector2(18, -10),
        new THREE.Vector2(27.5, -10),
        new THREE.Vector2(27.5, -3),
        new THREE.Vector2(24.2, 4),
        new THREE.Vector2(24.2, 10),
        new THREE.Vector2(18.8, 10),
        new THREE.Vector2(18, 9.2),
        new THREE.Vector2(18, -10),
      ];
    }
    return [
      new THREE.Vector2(18, -10),
      new THREE.Vector2(26.5, -10),
      new THREE.Vector2(26.5, -4),
      new THREE.Vector2(24.2, 0),
      new THREE.Vector2(26.5, 4),
      new THREE.Vector2(26.5, 10),
      new THREE.Vector2(18.8, 10),
      new THREE.Vector2(18, 9.2),
      new THREE.Vector2(18, -10),
    ];
  }, [bearingKind]);

  const numRollers = bearingKind === 'tapered_roller' ? 12 : bearingKind === 'angular_contact' ? 11 : 9;
  const pitchR = 30.5;

  return (
    <group rotation={[0.25, -0.45, 0]}>
      {/* 1. Outer Ring */}
      <group position={[0, 0, explodeZ]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <latheGeometry args={[outerProfile, 56, 0, arc]} />
          <meshStandardMaterial
            color="#cbd5e1"
            metalness={0.88}
            roughness={0.16}
            side={THREE.DoubleSide}
          />
        </mesh>
        {showLabels && (
          <CalloutTag
            position={[0, 48, 0]}
            text={
              bearingKind === 'angular_contact'
                ? '非对称锁口外圈 (7006AC)'
                : bearingKind === 'tapered_roller'
                  ? '可分离锥形外圈 (Cup)'
                  : '深沟球轴承外圈 (6206)'
            }
          />
        )}
      </group>

      {/* 2. Rolling Elements + Cage */}
      <group ref={rollingGroupRef}>
        {Array.from({ length: numRollers }, (_, i) => {
          const ang = (i / numRollers) * Math.PI * 2;
          if (isCutaway && ang > arc) return null;
          const x = Math.cos(ang) * pitchR;
          const y = Math.sin(ang) * pitchR;

          if (bearingKind === 'tapered_roller') {
            return (
              <group key={i} position={[x, y, 0]} rotation={[0, 0, ang - Math.PI / 2]}>
                <mesh rotation={[0.18, 0, 0]}>
                  <cylinderGeometry args={[3.9, 4.9, 14.5, 24]} />
                  <meshStandardMaterial color="#f8fafc" metalness={0.95} roughness={0.08} />
                </mesh>
              </group>
            );
          }

          return (
            <mesh key={i} position={[x, y, 0]}>
              <sphereGeometry args={[5.6, 28, 28]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.95} roughness={0.08} />
            </mesh>
          );
        })}

        {/* Cage */}
        <mesh position={[0, 0, isExploded ? 15 : 0]}>
          <torusGeometry args={[pitchR, 1.8, 12, 48, arc]} />
          <meshStandardMaterial
            color={bearingKind === 'angular_contact' ? '#d97706' : '#94a3b8'}
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* 3. Inner Ring */}
      <group ref={innerGroupRef} position={[0, 0, -explodeZ]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <latheGeometry args={[innerProfile, 56, 0, arc]} />
          <meshStandardMaterial
            color="#e2e8f0"
            metalness={0.88}
            roughness={0.18}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* 4. Contact-Angle Load Transmission Lines (α = 0° vs 25° vs Tapered) */}
      {!isExploded && (
        <group>
          {bearingKind === 'angular_contact' && (
            <>
              <Line
                points={[
                  [0, 19, -9],
                  [0, 42, 11],
                ]}
                color="#dc2626"
                lineWidth={3}
              />
              <Line
                points={[
                  [0, 18, 0],
                  [0, 44, 0],
                ]}
                color="#64748b"
                lineWidth={1.4}
                dashed
                dashSize={2}
                gapSize={1.5}
              />
              {showLabels && (
                <CalloutTag
                  position={[0, 38, 18]}
                  text="接触角 α = 25° (同时承受 Fr + Fa)"
                  tone="danger"
                />
              )}
            </>
          )}
          {bearingKind === 'deep_groove' && (
            <>
              <Line
                points={[
                  [0, 16, 0],
                  [0, 46, 0],
                ]}
                color="#0284c7"
                lineWidth={2.8}
              />
              {showLabels && (
                <CalloutTag
                  position={[0, 35, 16]}
                  text="接触角 α = 0° (纯径向传力线)"
                  tone="accent"
                />
              )}
            </>
          )}
          {bearingKind === 'tapered_roller' && (
            <>
              <Line
                points={[
                  [0, 20, -6],
                  [0, 43, 8],
                ]}
                color="#d97706"
                lineWidth={2.8}
              />
              {showLabels && (
                <CalloutTag
                  position={[0, 36, 18]}
                  text="圆锥线接触 (重载高刚度 · 高速生热大)"
                  tone="accent"
                />
              )}
            </>
          )}
        </group>
      )}

      {showLabels && (
        <>
          <CalloutTag
            position={[pitchR + 6, 0, 0]}
            text={
              bearingKind === 'tapered_roller'
                ? `圆锥滚子 ×${numRollers}`
                : `高精合金钢球 ×${numRollers}`
            }
          />
          <CalloutTag position={[0, -24, -explodeZ]} text="轴承内圈 (配合轴颈 Ø30)" tone="accent" />
          <CalloutTag
            position={[-pitchR - 8, -10, isExploded ? 15 : 0]}
            text={bearingKind === 'angular_contact' ? '黄铜实体保持架' : '冲压保持架'}
          />
        </>
      )}
    </group>
  );
}

/* ============================================================================
 * STEP 2: Shaft-Bearing Fit Press-Assembly & Loose-Fit Creep Simulation
 * ==========================================================================*/
function FitAssembly3D({
  evaluation,
  isExploded,
  isCutaway,
  isSpinning,
  showLabels,
}: {
  evaluation: Stage1DesignEvaluation;
  isExploded: boolean;
  isCutaway: boolean;
  isSpinning: boolean;
  showLabels: boolean;
}) {
  const shaftRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Group>(null);

  const fitVerdict = evaluation.bearingFitSim.fitVerdict;
  const isLooseCreep = fitVerdict === 'too_loose_creep';
  const interfaceColor =
    fitVerdict === 'optimal'
      ? '#10b981'
      : fitVerdict === 'marginal'
        ? '#f59e0b'
        : '#ef4444';

  useFrame((state, dt) => {
    if (!isSpinning) return;
    if (shaftRef.current) {
      shaftRef.current.rotation.z += dt * 2.2;
    }
    if (ringRef.current) {
      // If loose fit (g6/h7), inner ring slips/lags behind shaft and wobbles eccentrically!
      ringRef.current.rotation.z += dt * (isLooseCreep ? 1.15 : 2.2);
      if (isLooseCreep && !isExploded) {
        const t = state.clock.elapsedTime * 9;
        ringRef.current.position.x = Math.cos(t) * 1.1;
        ringRef.current.position.y = Math.sin(t) * 1.1;
      } else {
        ringRef.current.position.x = 0;
        ringRef.current.position.y = 0;
      }
    }
  });

  const arc = isCutaway ? Math.PI * 1.45 : Math.PI * 2;
  const mountOffsetZ = isExploded ? 42 : 0;

  return (
    <group rotation={[0.3, -0.55, 0]}>
      {/* Ground Stepped Aerospace Journal Shaft */}
      <group ref={shaftRef}>
        {/* Rear Shoulder Ø38 */}
        <mesh position={[0, 0, -28]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[24, 24, 22, 48]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.24} />
        </mesh>
        {/* Precision Ground Bearing Seat Ø30 */}
        <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[18, 18, 36, 48]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.12} />
        </mesh>
        {/* Front Thread/Extension Ø26 */}
        <mesh position={[0, 0, 28]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[14.5, 14.5, 22, 40]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.26} />
        </mesh>
        {/* Keyway Reference Marker on Shaft so Relative Creep Slip is Visually Obvious! */}
        <mesh position={[0, 17.6, 6]}>
          <boxGeometry args={[3.2, 1.5, 28]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
      </group>

      {/* Contact Interface Stress / Fretting Glow Sleeve */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry
          args={[isLooseCreep ? 19.1 : 18.25, isLooseCreep ? 19.1 : 18.25, 22, 48, 1, true]}
        />
        <meshStandardMaterial
          color={interfaceColor}
          emissive={interfaceColor}
          emissiveIntensity={0.55}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Mating Cutaway Bearing Assembly */}
      <group ref={ringRef} position={[0, 0, mountOffsetZ]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry
            args={[
              25.5,
              25.5,
              20,
              48,
              1,
              false,
              0,
              arc,
            ]}
          />
          <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.2} />
        </mesh>
        {/* Reference Notch on Inner Ring */}
        <mesh position={[0, 25.6, 0]}>
          <boxGeometry args={[3.2, 2, 20.4]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>

        {/* Balls & Cutaway Outer Ring */}
        {Array.from({ length: 10 }, (_, i) => {
          const ang = (i / 10) * Math.PI * 2;
          if (isCutaway && ang > arc) return null;
          return (
            <mesh key={i} position={[Math.cos(ang) * 31, Math.sin(ang) * 31, 0]}>
              <sphereGeometry args={[5, 24, 24]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.95} roughness={0.08} />
            </mesh>
          );
        })}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[41, 41, 20, 48, 1, true, 0, arc]} />
          <meshStandardMaterial
            color="#94a3b8"
            metalness={0.85}
            roughness={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {isExploded && (
        <ForceArrow3D
          origin={[0, 0, 38]}
          dir={[0, 0, -1]}
          length={20}
          color="#0284c7"
          label={showLabels ? '热装 / 轴向压装方向' : undefined}
        />
      )}

      {showLabels && (
        <>
          <CalloutTag
            position={[0, 46, mountOffsetZ]}
            text={`轴颈 Ø30 ${evaluation.selection.shaftToleranceSymbol} 配 ${evaluation.selection.bearingClass} 级轴承`}
            tone="accent"
          />
          <CalloutTag
            position={[0, -32, 0]}
            text={
              isLooseCreep
                ? `⚠ 松动间隙：内圈滞后打滑蠕动 (${evaluation.bearingFitSim.minInterferenceUm}~${evaluation.bearingFitSim.maxInterferenceUm} μm)`
                : `有效过盈 [${evaluation.bearingFitSim.minInterferenceUm}, +${evaluation.bearingFitSim.maxInterferenceUm}] μm · ΔGr ≈ ${evaluation.bearingFitSim.estimatedClearanceLossUm} μm`
            }
            tone={isLooseCreep ? 'danger' : fitVerdict === 'optimal' ? 'success' : 'accent'}
          />
        </>
      )}
    </group>
  );
}

/* ============================================================================
 * STEP 3: Parallel Flat Key (GB/T 1096) vs Involute Spline (GB/T 3478)
 * ==========================================================================*/
function KeySpline3D({
  keyKind,
  isExploded,
  isCutaway,
  isSpinning,
  showLabels,
}: {
  keyKind: Stage1DesignEvaluation['selection']['keyKind'];
  isExploded: boolean;
  isCutaway: boolean;
  isSpinning: boolean;
  showLabels: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (groupRef.current && isSpinning) {
      groupRef.current.rotation.z += dt * 1.1;
    }
  });

  const splineShaftGeom = useMemo(
    () => buildToothedWheelGeometry(12, 18.5, 3.6, 7.5, 58),
    [],
  );
  const hubOffsetZ = isExploded ? 38 : 0;
  const keyLiftY = isExploded ? 14 : 0;
  const arc = isCutaway ? Math.PI * 1.4 : Math.PI * 2;

  return (
    <group rotation={[0.32, -0.58, 0]}>
      <group ref={groupRef}>
        {keyKind === 'involute_spline' ? (
          <>
            {/* 12-Tooth External Involute Spline Shaft */}
            <mesh geometry={splineShaftGeom}>
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.16} />
            </mesh>
            {/* 12 Uniform Emerald Tooth-Flank Load Highlights */}
            {Array.from({ length: 12 }, (_, i) => {
              const ang = (i / 12) * Math.PI * 2 + 0.13;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(ang) * 19.2, Math.sin(ang) * 19.2, 0]}
                  rotation={[0, 0, ang]}
                >
                  <boxGeometry args={[1.4, 0.9, 36]} />
                  <meshStandardMaterial
                    color="#10b981"
                    emissive="#059669"
                    emissiveIntensity={0.7}
                  />
                </mesh>
              );
            })}
          </>
        ) : (
          <>
            {/* Smooth Shaft + Milled Keyway Pocket */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[18, 18, 62, 48]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.2} />
            </mesh>
            {/* Dark Milled Keyway Slot */}
            <mesh position={[0, 16.5, 0]}>
              <boxGeometry args={[8.2, 4.2, 40]} />
              <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.6} />
            </mesh>
            {/* Round-Ended Parallel Flat Key (GB/T 1096) */}
            <group position={[0, 18.2 + keyLiftY, 0]}>
              <mesh>
                <boxGeometry args={[8, 7, 36]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.78} roughness={0.25} />
              </mesh>
              {/* Single-Side Crushing Stress Strip */}
              <mesh position={[4.2, 0, 0]}>
                <boxGeometry args={[0.8, 6.6, 35]} />
                <meshStandardMaterial
                  color="#ef4444"
                  emissive="#dc2626"
                  emissiveIntensity={0.85}
                />
              </mesh>
            </group>
          </>
        )}

        {/* Mating Gear Hub Sleeve (Cutaway) */}
        <group position={[0, 0, hubOffsetZ]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[32, 32, 34, 48, 1, false, 0, arc]} />
            <meshStandardMaterial
              color="#0f766e"
              metalness={0.7}
              roughness={0.3}
              transparent
              opacity={0.72}
            />
          </mesh>
        </group>
      </group>

      {showLabels &&
        (keyKind === 'involute_spline' ? (
          <>
            <CalloutTag
              position={[0, 38, hubOffsetZ]}
              text="渐开线花键连接 GB/T 3478 (12齿×30°压力角)"
              tone="success"
            />
            <CalloutTag
              position={[24, -18, 0]}
              text="360° 多齿均载传扭 + 齿侧自动定心"
              tone="accent"
            />
          </>
        ) : (
          <>
            <CalloutTag
              position={[0, 34 + keyLiftY, 0]}
              text="普通 A 型圆头平键 GB/T 1096"
              tone="accent"
            />
            <CalloutTag
              position={[22, 18, 0]}
              text="单侧面受挤压传扭 · 键槽根部存在应力集中"
              tone="danger"
            />
          </>
        ))}
    </group>
  );
}

/* ============================================================================
 * STEP 4: Spur Gear (β=0°) vs Helical Gear (β=18°) Meshing Pair & Fa Vector
 * ==========================================================================*/
function GearMesh3D({
  gearKind,
  isSpinning,
  showLabels,
}: {
  gearKind: Stage1DesignEvaluation['selection']['gearKind'];
  isSpinning: boolean;
  showLabels: boolean;
}) {
  const pinionRef = useRef<THREE.Group>(null);
  const wheelRef = useRef<THREE.Group>(null);

  const z1 = 16;
  const z2 = 24;
  const r1 = 22;
  const r2 = 33;
  const slices = gearKind === 'helical_gear' ? 9 : 1;
  const faceWidth = 22;
  const sliceW = faceWidth / slices;

  const pinionSliceGeom = useMemo(
    () => buildToothedWheelGeometry(z1, r1, 4.4, 8, sliceW + 0.3),
    [sliceW],
  );
  const wheelSliceGeom = useMemo(
    () => buildToothedWheelGeometry(z2, r2, 4.4, 11, sliceW + 0.3),
    [sliceW],
  );

  useFrame((_, dt) => {
    if (!isSpinning) return;
    const w1 = dt * 1.4;
    if (pinionRef.current) pinionRef.current.rotation.z += w1;
    if (wheelRef.current) wheelRef.current.rotation.z -= w1 * (z1 / z2);
  });

  const isHelical = gearKind === 'helical_gear';

  return (
    <group rotation={[0.35, -0.45, 0]}>
      {/* Driving Pinion (Left: x = -r1) */}
      <group position={[-r1, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[7.8, 7.8, 56, 32]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
        </mesh>
        <group ref={pinionRef}>
          {Array.from({ length: slices }, (_, s) => {
            const zPos = -faceWidth / 2 + (s + 0.5) * sliceW;
            const twist = isHelical ? (zPos / faceWidth) * 0.32 : 0;
            return (
              <mesh
                key={s}
                geometry={pinionSliceGeom}
                position={[0, 0, zPos]}
                rotation={[0, 0, twist]}
              >
                <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* Driven Main Spindle Gear (Right: x = +r2) */}
      <group position={[r2, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[10.8, 10.8, 56, 32]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
        </mesh>
        <group ref={wheelRef} rotation={[0, 0, Math.PI / z2]}>
          {Array.from({ length: slices }, (_, s) => {
            const zPos = -faceWidth / 2 + (s + 0.5) * sliceW;
            const twist = isHelical ? -(zPos / faceWidth) * 0.32 * (z1 / z2) : 0;
            return (
              <mesh
                key={s}
                geometry={wheelSliceGeom}
                position={[0, 0, zPos]}
                rotation={[0, 0, twist]}
              >
                <meshStandardMaterial color="#0f766e" metalness={0.78} roughness={0.22} />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* Pitch Point Meshing Force Vectors (at x = 0, y = 0) */}
      <ForceArrow3D
        origin={[0, 0, 14]}
        dir={[0, 1, 0]}
        length={24}
        color="#0284c7"
        label={showLabels ? '圆周切向力 Ft' : undefined}
      />
      <ForceArrow3D
        origin={[0, 0, 14]}
        dir={[1, 0, 0]}
        length={18}
        color="#0ea5e9"
        label={showLabels ? '径向分离力 Fr' : undefined}
      />

      {isHelical ? (
        <ForceArrow3D
          origin={[0, 0, 12]}
          dir={[0, 0, 1]}
          length={32}
          color="#dc2626"
          label={showLabels ? '附加轴向推力 Fa = Ft·tan18° (传至主轴承!)' : undefined}
        />
      ) : (
        showLabels && (
          <CalloutTag
            position={[0, -32, 0]}
            text="直齿圆柱齿轮 β = 0° · 无附加轴向力 (Fa = 0)"
            tone="accent"
          />
        )
      )}
    </group>
  );
}

/* ============================================================================
 * STEP 5: Full Parametric 3D Spindle-Bearing-Key-Gear Final Assembly
 * ==========================================================================*/
function FinalSpindleAssembly3D({
  evaluation,
  isExploded,
  isCutaway,
  isSpinning,
  showLabels,
}: {
  evaluation: Stage1DesignEvaluation;
  isExploded: boolean;
  isCutaway: boolean;
  isSpinning: boolean;
  showLabels: boolean;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  const { selection, bearingFitSim } = evaluation;

  useFrame((_, dt) => {
    if (rotorRef.current && isSpinning) {
      rotorRef.current.rotation.z += dt * 1.4;
    }
  });

  const gearGeom = useMemo(
    () => buildToothedWheelGeometry(22, 34, 4.5, 16.5, 18),
    [],
  );
  const splineSectionGeom = useMemo(
    () => buildToothedWheelGeometry(12, 16.2, 2.6, 6, 26),
    [],
  );

  const exp = isExploded ? 1 : 0;
  const arc = isCutaway ? Math.PI * 1.35 : Math.PI * 2;
  const fitColor =
    bearingFitSim.fitVerdict === 'optimal'
      ? '#10b981'
      : bearingFitSim.fitVerdict === 'marginal'
        ? '#f59e0b'
        : '#ef4444';

  return (
    <group rotation={[0.28, -0.68, 0]}>
      {/* Stationary Cutaway Bearing Housing Casing (Ø62 H7) */}
      <group position={[0, 0, -18 - exp * 26]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[38, 38, 46, 48, 1, true, 0, arc]} />
          <meshStandardMaterial
            color="#475569"
            metalness={0.65}
            roughness={0.32}
            transparent
            opacity={0.48}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Rotating Stepped Main Spindle + Key/Spline + Gear */}
      <group ref={rotorRef}>
        {/* Main Stepped Spindle */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[15, 15, 128, 48]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
        </mesh>
        {/* Central Thrust Collar Shoulder */}
        <mesh position={[0, 0, 8]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[20, 20, 8, 48]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
        </mesh>

        {/* Fit Interface Ring */}
        <mesh position={[0, 0, -18]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[15.4, 15.4, 36, 40, 1, true]} />
          <meshStandardMaterial
            color={fitColor}
            emissive={fitColor}
            emissiveIntensity={0.5}
            transparent
            opacity={0.6}
          />
        </mesh>

        {/* Paired Support Bearings (-28 & -8 along Z) */}
        {[-28 - exp * 18, -8 - exp * 6].map((bz, idx) => (
          <group key={idx} position={[0, 0, bz]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[21, 21, 12, 40, 1, false, 0, arc]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} />
            </mesh>
            {Array.from({ length: 10 }, (_, bi) => {
              const ang = (bi / 10) * Math.PI * 2;
              if (isCutaway && ang > arc) return null;
              return (
                <mesh key={bi} position={[Math.cos(ang) * 25.5, Math.sin(ang) * 25.5, 0]}>
                  {selection.bearingKind === 'tapered_roller' ? (
                    <cylinderGeometry args={[2.8, 3.5, 9, 16]} />
                  ) : (
                    <sphereGeometry args={[3.8, 20, 20]} />
                  )}
                  <meshStandardMaterial color="#f8fafc" metalness={0.95} roughness={0.08} />
                </mesh>
              );
            })}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[31, 31, 12, 40, 1, true, 0, arc]} />
              <meshStandardMaterial
                color="#94a3b8"
                metalness={0.85}
                roughness={0.2}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ))}

        {/* Torque Connection Section (z = +32) */}
        {selection.keyKind === 'involute_spline' ? (
          <mesh position={[0, 0, 32]} geometry={splineSectionGeom}>
            <meshStandardMaterial color="#fcd34d" metalness={0.82} roughness={0.22} />
          </mesh>
        ) : (
          <mesh position={[0, 15.8 + exp * 10, 32]}>
            <boxGeometry args={[6, 5.5, 24]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.24} />
          </mesh>
        )}

        {/* Mounted Transmission Gear (z = +32 + explode) */}
        <group position={[0, 0, 32 + exp * 28]}>
          <mesh
            geometry={gearGeom}
            rotation={[0, 0, selection.gearKind === 'helical_gear' ? 0.16 : 0]}
          >
            <meshStandardMaterial color="#0f766e" metalness={0.78} roughness={0.22} />
          </mesh>
        </group>
      </group>

      {selection.gearKind === 'helical_gear' && (
        <ForceArrow3D
          origin={[0, 34, 42 + exp * 28]}
          dir={[0, 0, -1]}
          length={24}
          color="#dc2626"
          label={showLabels ? '斜齿轮轴向力 Fa → 轴承对平衡' : undefined}
        />
      )}

      {showLabels && (
        <>
          <CalloutTag
            position={[0, 44, -18]}
            text={`机匣座孔 Ø62 ${selection.housingToleranceSymbol} + ${selection.bearingClass} 级轴承对`}
            tone="accent"
          />
          <CalloutTag
            position={[0, -28, -18]}
            text={`轴颈 Ø30 ${selection.shaftToleranceSymbol} (过盈 ${bearingFitSim.minInterferenceUm}~+${bearingFitSim.maxInterferenceUm} μm)`}
            tone={bearingFitSim.fitVerdict === 'optimal' ? 'success' : 'danger'}
          />
          <CalloutTag
            position={[0, -42, 32 + exp * 28]}
            text={`${selection.keyKind === 'involute_spline' ? '渐开线花键' : '普通平键'} + ${selection.gearKind === 'helical_gear' ? '斜齿圆柱齿轮' : '直齿圆柱齿轮'}`}
          />
        </>
      )}
    </group>
  );
}

export function DesignStageCanvas({
  stepIndex,
  evaluation,
  isExploded,
  isCutaway,
  isSpinning,
  showLabels,
}: DesignStageCanvasProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 38, 138], fov: 38, near: 1, far: 1200 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#f1f5f9']} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[90, 130, 110]} intensity={1.35} castShadow />
      <directionalLight position={[-80, -40, -70]} intensity={0.45} />

      <Suspense fallback={null}>
        <Environment preset="city" />

        {stepIndex === 0 && (
          <EngineSpindle3D
            engineKind={evaluation.selection.engineKind}
            isSpinning={isSpinning}
            isCutaway={isCutaway}
            showLabels={showLabels}
          />
        )}
        {stepIndex === 1 && (
          <BearingAnatomy3D
            bearingKind={evaluation.selection.bearingKind}
            isExploded={isExploded}
            isCutaway={isCutaway}
            isSpinning={isSpinning}
            showLabels={showLabels}
          />
        )}
        {stepIndex === 2 && (
          <FitAssembly3D
            evaluation={evaluation}
            isExploded={isExploded}
            isCutaway={isCutaway}
            isSpinning={isSpinning}
            showLabels={showLabels}
          />
        )}
        {stepIndex === 3 && (
          <KeySpline3D
            keyKind={evaluation.selection.keyKind}
            isExploded={isExploded}
            isCutaway={isCutaway}
            isSpinning={isSpinning}
            showLabels={showLabels}
          />
        )}
        {stepIndex === 4 && (
          <GearMesh3D
            gearKind={evaluation.selection.gearKind}
            isSpinning={isSpinning}
            showLabels={showLabels}
          />
        )}
        {stepIndex === 5 && (
          <FinalSpindleAssembly3D
            evaluation={evaluation}
            isExploded={isExploded}
            isCutaway={isCutaway}
            isSpinning={isSpinning}
            showLabels={showLabels}
          />
        )}

        <ContactShadows
          position={[0, -54, 0]}
          opacity={0.32}
          scale={240}
          blur={2.4}
          far={90}
        />
      </Suspense>

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={55}
        maxDistance={320}
      />
    </Canvas>
  );
}
