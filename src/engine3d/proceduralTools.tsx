'use client';

/**
 * Procedural High-Precision 3D Metrology Instruments.
 *
 * Driven strictly by `vernierMath.ts` kinematics so 3D moving jaws, rotating
 * thimbles, dial needles, and CanvasTexture graduations never diverge from the
 * mathematical reading. All dimensions are in millimetres (1 unit = 1 mm).
 */

import { useEffect, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  INSTRUMENT_SPECS,
  computeDialIndicatorKinematics,
  computeMicrometerKinematics,
} from '@/core/metrology';
import {
  METROLOGY_MATERIALS,
  createCaliperMainScaleTexture,
  createCaliperVernierScaleTexture,
  createDialFaceTexture,
  createMicrometerSleeveTexture,
  createMicrometerThimbleTexture,
} from './materials';

function usePointerDragHandlers(
  onDragDelta?: (dxPx: number, dyPx: number) => void,
  onDragStateChange?: (dragging: boolean) => void,
) {
  const prevPt = useRef<{ x: number; y: number } | null>(null);

  return useMemo(() => {
    if (!onDragDelta) return {};
    return {
      onPointerDown: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        (e.target as Element & { setPointerCapture?: (id: number) => void })?.setPointerCapture?.(
          e.pointerId,
        );
        prevPt.current = { x: e.clientX, y: e.clientY };
        onDragStateChange?.(true);
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => {
        if (!prevPt.current) return;
        e.stopPropagation();
        const dx = e.clientX - prevPt.current.x;
        const dy = e.clientY - prevPt.current.y;
        prevPt.current = { x: e.clientX, y: e.clientY };
        if (dx !== 0 || dy !== 0) {
          onDragDelta(dx, dy);
        }
      },
      onPointerUp: (e: ThreeEvent<PointerEvent>) => {
        if (!prevPt.current) return;
        e.stopPropagation();
        prevPt.current = null;
        onDragStateChange?.(false);
      },
      onPointerCancel: () => {
        prevPt.current = null;
        onDragStateChange?.(false);
      },
    };
  }, [onDragDelta, onDragStateChange]);
}

/**
 * Precision 90-degree V-Block fixture sitting flush on Y = 0.
 */
export function PrecisionVBlock3D({
  position = [0, 0, 0],
  width = 48,
  height = 36,
  length = 56,
}: {
  position?: [number, number, number];
  width?: number;
  height?: number;
  length?: number;
}) {
  const geom = useMemo(() => {
    const hw = width / 2;
    const grooveDepth = 14;
    const s = new THREE.Shape();
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.lineTo(hw, height);
    s.lineTo(grooveDepth, height);
    s.lineTo(0, height - grooveDepth);
    s.lineTo(-grooveDepth, height);
    s.lineTo(-hw, height);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: length,
      bevelEnabled: true,
      bevelThickness: 0.6,
      bevelSize: 0.6,
      bevelSegments: 2,
    });
    g.translate(0, 0, -length / 2);
    g.computeVertexNormals();
    return g;
  }, [width, height, length]);

  const steelMat = useMemo(() => METROLOGY_MATERIALS.anodizedSlate(), []);

  useEffect(() => {
    return () => {
      geom.dispose();
      steelMat.dispose();
    };
  }, [geom, steelMat]);

  return (
    <group position={position}>
      <mesh geometry={geom} material={steelMat} castShadow receiveShadow />
    </group>
  );
}

/**
 * Return the micrometer-local X coordinate halfway between the fixed anvil face
 * and advancing spindle tip, so a caller can dock the instrument centered on a shaft.
 */
export function getMicrometerClampCenterX(
  readingMm: number,
  rangeStartMm = 25,
): number {
  const frameHalfSpan = (rangeStartMm + 25) * 0.5;
  const travel = Math.max(0, Math.min(25, readingMm - rangeStartMm));
  const anvilFaceX = -frameHalfSpan;
  return anvilFaceX + (rangeStartMm + travel) * 0.5;
}

/**
 * Precision Outside Micrometer (25–50 mm / 0–25 mm) with rotating 50-division
 * thimble, knurled grip, ratchet stop, and engraved sleeve.
 */
export function PrecisionMicrometer3D({
  readingMm,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  rangeStartMm = 25,
  onThimbleDragDeltaMm,
  onDragStateChange,
}: {
  readingMm: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  rangeStartMm?: number;
  onThimbleDragDeltaMm?: (deltaMm: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const thimbleDrag = usePointerDragHandlers(
    onThimbleDragDeltaMm
      ? (dx, dy) => onThimbleDragDeltaMm(dx * 0.04 - dy * 0.012)
      : undefined,
    onDragStateChange,
  );
  const spec = useMemo(
    () => ({
      ...INSTRUMENT_SPECS.outside_micrometer_001,
      rangeMm: [rangeStartMm, rangeStartMm + 25] as const,
    }),
    [rangeStartMm],
  );

  const kinematics = useMemo(
    () => computeMicrometerKinematics(readingMm, spec),
    [readingMm, spec],
  );

  const frameHalfSpan = (rangeStartMm + 25) * 0.5;
  const innerR = frameHalfSpan + 2;
  const outerR = innerR + 10;

  // Parametric U/C-frame geometry scaled to rangeStartMm so physical gap = rangeStartMm + travel
  const frameGeom = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-outerR, 6);
    s.lineTo(-innerR, 6);
    s.lineTo(-innerR, -10);
    s.absarc(0, -10, innerR, Math.PI, 0, false);
    s.lineTo(innerR, 6);
    s.lineTo(outerR, 6);
    s.lineTo(outerR, -10);
    s.absarc(0, -10, outerR, 0, Math.PI, true);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 7,
      bevelEnabled: true,
      bevelThickness: 0.8,
      bevelSize: 0.8,
      bevelSegments: 2,
    });
    g.translate(0, 0, -3.5);
    g.computeVertexNormals();
    return g;
  }, [innerR, outerR]);

  const sleeveTex = useMemo(
    () => createMicrometerSleeveTexture(rangeStartMm, 25),
    [rangeStartMm],
  );
  const thimbleTex = useMemo(() => createMicrometerThimbleTexture(), []);

  const mats = useMemo(
    () => ({
      frame: METROLOGY_MATERIALS.enameledFrame(),
      steel: METROLOGY_MATERIALS.satinSteel(),
      chrome: METROLOGY_MATERIALS.liquidChrome(),
      carbide: METROLOGY_MATERIALS.carbideTip(),
      sleeve: new THREE.MeshStandardMaterial({
        map: sleeveTex,
        metalness: 0.35,
        roughness: 0.35,
      }),
      thimble: new THREE.MeshStandardMaterial({
        map: thimbleTex,
        metalness: 0.4,
        roughness: 0.3,
      }),
    }),
    [sleeveTex, thimbleTex],
  );

  useEffect(() => {
    return () => {
      frameGeom.dispose();
      sleeveTex.dispose();
      thimbleTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [frameGeom, sleeveTex, thimbleTex, mats]);

  // Exact jaw kinematics: gap between anvilFaceX and spindleTipX equals rangeStartMm + travel
  const travel = Math.max(0, Math.min(25, kinematics.travelMm));
  const anvilFaceX = -frameHalfSpan;
  const spindleTipX = anvilFaceX + rangeStartMm + travel;
  const spindleLength = 42;
  const spindleCenterX = spindleTipX + spindleLength / 2;
  const sleeveStartX = outerR;
  const thimbleEdgeX = sleeveStartX + 3 + travel;

  return (
    <group position={position} rotation={rotation}>
      {/* C-Frame */}
      <mesh geometry={frameGeom} material={mats.frame} castShadow receiveShadow />

      {/* Fixed Anvil protruding slightly inside left lug to anvilFaceX */}
      <mesh
        position={[anvilFaceX - 4, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.carbide}
        castShadow
      >
        <cylinderGeometry args={[3.2, 3.2, 8, 32]} />
      </mesh>

      {/* Advancing Spindle spanning continuously from spindleTipX into thimble */}
      <mesh
        position={[spindleCenterX, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.chrome}
        castShadow
      >
        <cylinderGeometry args={[3.15, 3.15, spindleLength, 32]} />
      </mesh>

      {/* Lock Nut Boss */}
      <mesh
        position={[outerR - 2, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.chrome}
        castShadow
      >
        <cylinderGeometry args={[6.2, 6.2, 5, 6]} />
      </mesh>

      {/* Fixed Graduated Sleeve (u = 0.5 rotated +Z frontward) */}
      <group position={[sleeveStartX + 16, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh rotation={[0, Math.PI, 0]} material={mats.sleeve} castShadow>
          <cylinderGeometry args={[5.5, 5.5, 32, 48, 1, false]} />
        </mesh>
      </group>

      {/* Rotating Thimble Assembly (supports direct 3D pointer drag!) */}
      <group
        position={[thimbleEdgeX + 14, 0, 0]}
        rotation={[-kinematics.thimbleAngleRad, 0, 0]}
        {...thimbleDrag}
      >
        {/* 45° Reading Bevel Collar: left lip sits at -14 relative to group (= thimbleEdgeX) */}
        <mesh
          position={[-10, 0, 0]}
          rotation={[0, 0, -Math.PI / 2]}
          material={mats.thimble}
          castShadow
        >
          <cylinderGeometry args={[5.7, 7.6, 8, 48]} />
        </mesh>
        {/* Main Thimble Barrel */}
        <mesh
          position={[3, 0, 0]}
          rotation={[0, 0, -Math.PI / 2]}
          material={mats.steel}
          castShadow
        >
          <cylinderGeometry args={[7.6, 7.6, 18, 48]} />
        </mesh>
        {/* 24 Knurling Ribs */}
        {Array.from({ length: 24 }).map((_, idx) => {
          const ang = (idx / 24) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[6, Math.cos(ang) * 7.7, Math.sin(ang) * 7.7]}
              rotation={[ang, 0, 0]}
              material={mats.chrome}
            >
              <boxGeometry args={[11, 0.55, 0.55]} />
            </mesh>
          );
        })}
        {/* Ratchet Stop Tail Knob */}
        <mesh
          position={[16, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={mats.chrome}
          castShadow
        >
          <cylinderGeometry args={[4.4, 4.4, 8, 32]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Precision 0.01 mm Dial Indicator mounted on an inspection column stand.
 * When `withStand` is true, the stand base sits flush at Y = 0 and the dial head
 * sits at `headHeightY` (default 118 mm). With `probeMode === 'vertical'`, the ruby
 * ball tip's bottom contact point sits at `headHeightY - 62.6 + plungerStrokeMm`.
 * With `probeMode === 'bore_lever'`, a 90-degree lever stylus extends -9.6 mm along -X
 * (tip outer surface at local X = -9.6) at height `headHeightY - 59.5` so the stand
 * stays cleanly outside the bore on the -X side while probing the inner bore wall.
 */
export function PrecisionDialIndicator3D({
  plungerStrokeMm,
  bezelOffsetMm = 0,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  withStand = true,
  headHeightY = 118,
  probeMode = 'vertical',
}: {
  plungerStrokeMm: number;
  bezelOffsetMm?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  withStand?: boolean;
  headHeightY?: number;
  probeMode?: 'vertical' | 'bore_lever';
}) {
  const kinematics = useMemo(
    () => computeDialIndicatorKinematics(plungerStrokeMm, bezelOffsetMm),
    [plungerStrokeMm, bezelOffsetMm],
  );

  const dialFaceTex = useMemo(() => createDialFaceTexture(), []);

  const mats = useMemo(
    () => ({
      standBase: METROLOGY_MATERIALS.enameledFrame(),
      chrome: METROLOGY_MATERIALS.liquidChrome(),
      slate: METROLOGY_MATERIALS.anodizedSlate(),
      steel: METROLOGY_MATERIALS.satinSteel(),
      face: new THREE.MeshStandardMaterial({
        map: dialFaceTex,
        metalness: 0.05,
        roughness: 0.55,
      }),
      mainNeedle: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }),
      subNeedle: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 }),
    }),
    [dialFaceTex],
  );

  useEffect(() => {
    return () => {
      dialFaceTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [dialFaceTex, mats]);

  // Bezel rotation aligns '0' tick with needle offset
  const bezelRotZ = (bezelOffsetMm / 1.0) * Math.PI * 2;
  const plungerLift = kinematics.plungerStrokeMm;
  const columnHeight = Math.max(100, headHeightY + 26);

  return (
    <group position={position} rotation={rotation}>
      {withStand && (
        <group position={[-48, 0, 0]}>
          {/* Magnetic / Heavy Stand Base sitting on Y = 0 */}
          <mesh position={[0, 11, 0]} material={mats.standBase} castShadow receiveShadow>
            <boxGeometry args={[32, 22, 28]} />
          </mesh>
          {/* Rotary Switch Knob on Base */}
          <mesh position={[0, 11, 15]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
            <cylinderGeometry args={[5, 5, 4, 24]} />
          </mesh>
          {/* Vertical Precision Column */}
          <mesh position={[0, 11 + columnHeight / 2, 0]} material={mats.chrome} castShadow>
            <cylinderGeometry args={[4, 4, columnHeight, 32]} />
          </mesh>
          {/* Cross Arm Clamp & Arm */}
          <mesh position={[0, headHeightY, 0]} material={mats.slate} castShadow>
            <boxGeometry args={[14, 14, 14]} />
          </mesh>
          <mesh position={[24, headHeightY, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome} castShadow>
            <cylinderGeometry args={[3.2, 3.2, 52, 24]} />
          </mesh>
        </group>
      )}

      {/* Dial Gauge Head centered at (0, headHeightY, 4) */}
      <group position={[0, headHeightY, 4]}>
        {/* Outer Metal Housing */}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.slate} castShadow>
          <cylinderGeometry args={[23, 23, 13, 48]} />
        </mesh>

        {/* Knurled Bezel Ring (Torus lies in X-Y plane by default, concentric around dial face) */}
        <mesh position={[0, 0, 6.2]} material={mats.chrome} castShadow>
          <torusGeometry args={[21.5, 1.8, 16, 48]} />
        </mesh>

        {/* Dial Face (rotates with bezel zeroing) */}
        <mesh position={[0, 0, 6.6]} rotation={[0, 0, -bezelRotZ]} material={mats.face}>
          <circleGeometry args={[21, 64]} />
        </mesh>

        {/* Main 0.01 mm Pointer (clockwise positive) */}
        <group position={[0, 0, 7.1]} rotation={[0, 0, -kinematics.mainNeedleAngleRad - bezelRotZ]}>
          <mesh position={[0, 7.5, 0]} material={mats.mainNeedle}>
            <boxGeometry args={[0.9, 17, 0.3]} />
          </mesh>
          <mesh material={mats.chrome}>
            <cylinderGeometry args={[2.0, 2.0, 0.8, 24]} />
          </mesh>
        </group>

        {/* Revolution Counter Sub-Needle */}
        <group position={[0, -2.9, 7.1]} rotation={[0, 0, -kinematics.revNeedleAngleRad]}>
          <mesh position={[0, 1.8, 0]} material={mats.subNeedle}>
            <boxGeometry args={[0.5, 4.2, 0.3]} />
          </mesh>
        </group>

        {/* Stem Sleeve */}
        <mesh position={[0, -29, 0]} material={mats.chrome} castShadow>
          <cylinderGeometry args={[3.8, 3.8, 16, 24]} />
        </mesh>

        {/* Moving Plunger & Stylus Tip */}
        {probeMode === 'vertical' ? (
          <group position={[0, -38 + plungerLift, 0]}>
            <mesh position={[0, -8, 0]} material={mats.steel} castShadow>
              <cylinderGeometry args={[1.8, 1.8, 28, 24]} />
            </mesh>
            <mesh position={[0, -22.5, 0]} material={mats.subNeedle}>
              <sphereGeometry args={[2.1, 24, 24]} />
            </mesh>
          </group>
        ) : (
          <group position={[0, -38, 0]}>
            <mesh position={[0, -8 + plungerLift * 0.4, 0]} material={mats.steel} castShadow>
              <cylinderGeometry args={[1.8, 1.8, 28, 24]} />
            </mesh>
            {/* Bell-crank horizontal finger probing radially (-X) into vertical bore wall */}
            <mesh position={[-3.8, -21.5, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome}>
              <cylinderGeometry args={[1.2, 1.2, 7.6, 20]} />
            </mesh>
            <mesh position={[-7.6 + plungerLift * 0.12, -21.5, 0]} material={mats.subNeedle}>
              <sphereGeometry args={[2.0, 24, 24]} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

function makeJawExtrusion(pts: ReadonlyArray<[number, number]>, depth = 3.2, zOffset = 0): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    s.lineTo(pts[i][0], pts[i][1]);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.2,
    bevelSegments: 1,
  });
  g.translate(0, 0, -depth / 2 + zOffset);
  g.computeVertexNormals();
  return g;
}

/**
 * Precision 4-way Vernier Caliper (0-150 mm, 0.02 mm or 0.05 mm resolution).
 * Coordinate frame: fixed external jaw measuring face & fixed internal nib outer
 * edge both lie strictly on X = 0; movable jaw faces lie strictly on X = openingMm.
 */
export function PrecisionVernierCaliper3D({
  openingMm,
  divisions = 50,
  isLocked = false,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onSliderDragDeltaMm,
  onDragStateChange,
}: {
  openingMm: number;
  divisions?: 50 | 20;
  isLocked?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  onSliderDragDeltaMm?: (deltaMm: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const opening = Math.max(0, Math.min(150, openingMm));
  const sliderDrag = usePointerDragHandlers(
    onSliderDragDeltaMm ? (dx) => onSliderDragDeltaMm(dx * 0.14) : undefined,
    onDragStateChange,
  );

  const geoms = useMemo(() => {
    const fixedExternal = makeJawExtrusion([
      [-12, 8],
      [-12, -14],
      [-6.5, -42],
      [0, -42],
      [0, 8],
    ]);
    const movableExternal = makeJawExtrusion([
      [0, 8],
      [0, -42],
      [6.5, -42],
      [12, -14],
      [12, 8],
    ]);
    // Stepped internal measuring nibs staggered slightly in Z so zero closing never fights
    const fixedInternal = makeJawExtrusion(
      [
        [0, 8],
        [0, 24],
        [2.6, 24],
        [6, 12],
        [6, 8],
      ],
      1.6,
      0.55,
    );
    const movableInternal = makeJawExtrusion(
      [
        [-6, 8],
        [-6, 12],
        [-2.6, 24],
        [0, 24],
        [0, 8],
      ],
      1.6,
      -0.55,
    );
    return { fixedExternal, movableExternal, fixedInternal, movableInternal };
  }, []);

  const mainTex = useMemo(() => createCaliperMainScaleTexture(195, 34, 150), []);
  const vernierTex = useMemo(
    () =>
      createCaliperVernierScaleTexture(
        divisions,
        divisions === 50 ? 49 : 19,
        divisions === 50 ? 54 : 24,
        2.5,
      ),
    [divisions],
  );

  const mats = useMemo(
    () => ({
      steel: METROLOGY_MATERIALS.satinSteel(),
      chrome: METROLOGY_MATERIALS.liquidChrome(),
      slate: METROLOGY_MATERIALS.anodizedSlate(),
      lockActive: new THREE.MeshStandardMaterial({
        color: isLocked ? 0x10b981 : 0x94a3b8,
        metalness: 0.65,
        roughness: 0.28,
      }),
      mainFace: new THREE.MeshStandardMaterial({
        map: mainTex,
        metalness: 0.35,
        roughness: 0.32,
      }),
      vernierFace: new THREE.MeshStandardMaterial({
        map: vernierTex,
        metalness: 0.25,
        roughness: 0.36,
      }),
    }),
    [mainTex, vernierTex, isLocked],
  );

  useEffect(() => {
    return () => {
      Object.values(geoms).forEach((g) => g.dispose());
      mainTex.dispose();
      vernierTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [geoms, mainTex, vernierTex, mats]);

  const vernierPlateW = divisions === 50 ? 54 : 24;
  // Vernier '0' mark sits at X = 22 mm in local carriage coords -> plate center = 19.5 + width/2
  const vernierCenterX = 19.5 + vernierPlateW / 2;

  return (
    <group position={position} rotation={rotation}>
      {/* Main Scale Beam: [-12, +183], 0 mm tick at X = +22 */}
      <mesh position={[85.5, 0, 0]} material={mats.steel} castShadow receiveShadow>
        <boxGeometry args={[195, 16, 3.4]} />
      </mesh>
      <mesh position={[85.5, 0, 1.74]} material={mats.mainFace}>
        <planeGeometry args={[195, 16]} />
      </mesh>

      {/* Fixed Jaws at X = 0 */}
      <mesh geometry={geoms.fixedExternal} material={mats.steel} castShadow receiveShadow />
      <mesh geometry={geoms.fixedInternal} material={mats.steel} castShadow />

      {/* Sliding Carriage & Depth Rod Assembly shifted by exact openingMm (3D draggable!) */}
      <group position={[opening, 0, 0]} {...sliderDrag}>
        <mesh geometry={geoms.movableExternal} material={mats.steel} castShadow receiveShadow />
        <mesh geometry={geoms.movableInternal} material={mats.steel} castShadow />

        {/* Upper Clamp Guide Sleeve */}
        <mesh position={[19.5 + vernierPlateW / 2, 9.6, 0]} material={mats.slate} castShadow>
          <boxGeometry args={[vernierPlateW + 6, 3.2, 5.2]} />
        </mesh>
        {/* Lower Carriage Frame & Thumb Roller Track */}
        <mesh position={[19.5 + vernierPlateW / 2, -9.8, 0]} material={mats.slate} castShadow>
          <boxGeometry args={[vernierPlateW + 6, 3.6, 5.2]} />
        </mesh>
        {/* Back Slider Plate */}
        <mesh position={[vernierCenterX, 0, -2.0]} material={mats.steel}>
          <boxGeometry args={[vernierPlateW + 4, 18, 1.0]} />
        </mesh>

        {/* Vernier Scale Plate: top edge at Y = -0.32 mm kisses Main Beam baseline */}
        <mesh position={[vernierCenterX, -4.32, 2.02]} material={mats.vernierFace}>
          <planeGeometry args={[vernierPlateW, 8.0]} />
        </mesh>

        {/* Thumb Friction Roller Wheel */}
        <mesh position={[18, -12.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome} castShadow>
          <cylinderGeometry args={[3.4, 3.4, 3.6, 24]} />
        </mesh>

        {/* Top Lock Screw (glows emerald when tightened before reading!) */}
        <mesh
          position={[vernierCenterX, isLocked ? 12.2 : 13.4, 0]}
          material={mats.lockActive}
          castShadow
        >
          <cylinderGeometry args={[2.3, 2.3, 3.4, 16]} />
        </mesh>
      </group>

      {/* Depth Rod emerging out the right tail [183 .. 183 + opening] */}
      <mesh position={[183 - 80 + opening, 0, -2.2]} material={mats.chrome}>
        <boxGeometry args={[160, 1.8, 1.2]} />
      </mesh>
    </group>
  );
}

/**
 * Standard 25.000 mm Micrometer Setting Rod with insulated grip sleeve.
 * Centered at local (0, 0, 0) spanning X in [-12.5, +12.5].
 */
export function SettingRod25mm3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const mats = useMemo(
    () => ({
      chrome: METROLOGY_MATERIALS.liquidChrome(),
      grip: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78, metalness: 0.08 }),
      ring: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.3 }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  return (
    <group position={position} rotation={rotation}>
      {/* Precision 25.000 mm Lapped Steel Gauge Rod */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={mats.chrome} castShadow>
        <cylinderGeometry args={[3.0, 3.0, 25.0, 32]} />
      </mesh>
      {/* Heat-Insulating Black Polymer Grip Sleeve */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={mats.grip} castShadow>
        <cylinderGeometry args={[4.4, 4.4, 13.0, 32]} />
      </mesh>
      {/* Blue Nominal 25.000 Identification Band */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={mats.ring}>
        <cylinderGeometry args={[4.5, 4.5, 2.2, 32]} />
      </mesh>
    </group>
  );
}

/**
 * Self-Centering Two-Point Dial Bore Gauge (`bore_gauge_001`, 18–100 mm).
 * Probe head sits at local Y = 0 spanning [-boreDiameterMm/2, +boreDiameterMm/2] along X,
 * stem rises +74 mm along +Y to the 0.01 mm 100-division dial head facing +Z.
 */
export function PrecisionBoreGauge3D({
  boreSpanMm,
  plungerStrokeMm,
  bezelOffsetMm = 2.0,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  boreSpanMm: number;
  plungerStrokeMm: number;
  bezelOffsetMm?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const kinematics = useMemo(
    () => computeDialIndicatorKinematics(plungerStrokeMm, bezelOffsetMm),
    [plungerStrokeMm, bezelOffsetMm],
  );
  const dialFaceTex = useMemo(() => createDialFaceTexture(), []);

  const mats = useMemo(
    () => ({
      chrome: METROLOGY_MATERIALS.liquidChrome(),
      slate: METROLOGY_MATERIALS.anodizedSlate(),
      steel: METROLOGY_MATERIALS.satinSteel(),
      grip: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.15 }),
      ruby: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25 }),
      needle: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }),
      face: new THREE.MeshStandardMaterial({ map: dialFaceTex, roughness: 0.55, metalness: 0.05 }),
    }),
    [dialFaceTex],
  );

  useEffect(() => {
    return () => {
      dialFaceTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [dialFaceTex, mats]);

  const halfSpan = Math.max(9, boreSpanMm * 0.5);
  const bezelRotZ = (bezelOffsetMm / 1.0) * Math.PI * 2;
  const dialY = 58;

  return (
    <group position={position} rotation={rotation}>
      {/* Bottom Measuring Bridge & Self-Centering Guide Shoes at Y = 0 */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={mats.steel} castShadow>
        <cylinderGeometry args={[2.8, 2.8, Math.max(12, halfSpan * 2 - 4), 24]} />
      </mesh>
      {/* Self-centering guide bridge wings */}
      <mesh position={[halfSpan - 5, 0, 0]} material={mats.slate}>
        <boxGeometry args={[4, 4.5, 16]} />
      </mesh>
      {/* Left Fixed Replaceable Anvil Tip & Right Moving Ruby Stylus */}
      <mesh position={[-halfSpan + 1.8, 0, 0]} material={mats.ruby}>
        <sphereGeometry args={[2.0, 20, 20]} />
      </mesh>
      <mesh position={[halfSpan - 1.8, 0, 0]} material={mats.ruby}>
        <sphereGeometry args={[2.0, 20, 20]} />
      </mesh>

      {/* Vertical Stem & Thermal Grip rising out of the bore */}
      <mesh position={[0, 22, 0]} material={mats.chrome} castShadow>
        <cylinderGeometry args={[3.2, 3.2, 44, 24]} />
      </mesh>
      <mesh position={[0, 31, 0]} material={mats.grip} castShadow>
        <cylinderGeometry args={[5.2, 5.2, 20, 24]} />
      </mesh>

      {/* Top 0.01 mm Dial Indicator Head at Y = 76 */}
      <group position={[0, dialY, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.slate} castShadow>
          <cylinderGeometry args={[22, 22, 12, 48]} />
        </mesh>
        <mesh position={[0, 0, 5.8]} material={mats.chrome}>
          <torusGeometry args={[20.8, 1.6, 16, 48]} />
        </mesh>
        <mesh position={[0, 0, 6.2]} rotation={[0, 0, -bezelRotZ]} material={mats.face}>
          <circleGeometry args={[20, 64]} />
        </mesh>
        <group
          position={[0, 0, 6.7]}
          rotation={[0, 0, -kinematics.mainNeedleAngleRad - bezelRotZ]}
        >
          <mesh position={[0, 7.2, 0]} material={mats.needle}>
            <boxGeometry args={[0.85, 16, 0.3]} />
          </mesh>
          <mesh material={mats.chrome}>
            <cylinderGeometry args={[1.9, 1.9, 0.7, 20]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * Tubular Two-Point Inside Micrometer (`inside_micrometer_001`, 25–75 mm, 0.01 mm).
 * Spans [-readingMm/2, +readingMm/2] horizontally along X inside an internal bore,
 * with a vertical removable knurled handle rising along +Y for deep-bore holding.
 */
export function PrecisionInsideMicrometer3D({
  readingMm,
  rangeStartMm = 25,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onThimbleDragDeltaMm,
  onDragStateChange,
}: {
  readingMm: number;
  rangeStartMm?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  onThimbleDragDeltaMm?: (deltaMm: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const spec = useMemo(
    () => ({
      ...INSTRUMENT_SPECS.inside_micrometer_001,
      rangeMm: [rangeStartMm, rangeStartMm + 25] as const,
    }),
    [rangeStartMm],
  );
  const kinematics = useMemo(
    () => computeMicrometerKinematics(readingMm, spec),
    [readingMm, spec],
  );
  const sleeveTex = useMemo(
    () => createMicrometerSleeveTexture(rangeStartMm, 25),
    [rangeStartMm],
  );
  const thimbleTex = useMemo(() => createMicrometerThimbleTexture(), []);

  const mats = useMemo(
    () => ({
      steel: METROLOGY_MATERIALS.satinSteel(),
      chrome: METROLOGY_MATERIALS.liquidChrome(),
      carbide: METROLOGY_MATERIALS.carbideTip(),
      slate: METROLOGY_MATERIALS.anodizedSlate(),
      sleeve: new THREE.MeshStandardMaterial({ map: sleeveTex, metalness: 0.35, roughness: 0.35 }),
      thimble: new THREE.MeshStandardMaterial({ map: thimbleTex, metalness: 0.4, roughness: 0.3 }),
    }),
    [sleeveTex, thimbleTex],
  );

  useEffect(() => {
    return () => {
      sleeveTex.dispose();
      thimbleTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [sleeveTex, thimbleTex, mats]);

  const thimbleDrag = usePointerDragHandlers(
    onThimbleDragDeltaMm
      ? (dx, dy) => onThimbleDragDeltaMm(dx * 0.04 - dy * 0.012)
      : undefined,
    onDragStateChange,
  );

  const span = Math.max(25, Math.min(75, readingMm));
  const halfSpan = span * 0.5;

  return (
    <group position={position} rotation={rotation}>
      {/* Left Fixed Extension Barrel & Spherical Carbide Contact */}
      <mesh position={[-halfSpan * 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
        <cylinderGeometry args={[3.4, 3.4, halfSpan - 2, 32]} />
      </mesh>
      <mesh position={[-halfSpan + 1.6, 0, 0]} material={mats.carbide}>
        <sphereGeometry args={[2.2, 24, 24]} />
      </mesh>

      {/* Center Graduated Sleeve */}
      <group position={[-2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh rotation={[0, Math.PI, 0]} material={mats.sleeve}>
          <cylinderGeometry args={[4.2, 4.2, 16, 40]} />
        </mesh>
      </group>

      {/* Rotating Thimble & Right Advancing Spindle */}
      <group
        position={[6, 0, 0]}
        rotation={[-kinematics.thimbleAngleRad, 0, 0]}
        {...thimbleDrag}
      >
        <mesh position={[-2, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={mats.thimble}>
          <cylinderGeometry args={[4.3, 5.4, 6, 40]} />
        </mesh>
        <mesh position={[4, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={mats.slate}>
          <cylinderGeometry args={[5.4, 5.4, 8, 40]} />
        </mesh>
      </group>
      <mesh position={[halfSpan * 0.5 + 4, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome}>
        <cylinderGeometry args={[2.8, 2.8, Math.max(4, halfSpan - 8), 28]} />
      </mesh>
      <mesh position={[halfSpan - 1.6, 0, 0]} material={mats.carbide}>
        <sphereGeometry args={[2.2, 24, 24]} />
      </mesh>

      {/* Vertical Holding Handle rising out of the bore */}
      <mesh position={[-4, 26, 0]} material={mats.slate} castShadow>
        <cylinderGeometry args={[2.4, 2.4, 48, 20]} />
      </mesh>
    </group>
  );
}

/**
 * GB/T 1957 Smooth Limit Gauge (`limit_gauge`):
 * - `plug`: Cylindrical Plug Gauge (emerald collar = Go T, crimson collar = No-Go Z) descending into vertical bore.
 * - `snap`: C-Frame Horseshoe Snap Gauge straddling external horizontal shaft.
 */
export function SmoothLimitGauge3D({
  gaugeType,
  nominalMm,
  activeEnd,
  insertionFrac01,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onDragInsertDelta,
  onDragStateChange,
}: {
  gaugeType: 'plug' | 'snap';
  nominalMm: number;
  activeEnd: 'go' | 'nogo';
  insertionFrac01: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  onDragInsertDelta?: (deltaFrac: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const drag = usePointerDragHandlers(
    onDragInsertDelta ? (_, dy) => onDragInsertDelta(dy * 0.008) : undefined,
    onDragStateChange,
  );

  const r = nominalMm * 0.5;
  const snapGeom = useMemo(() => {
    const outerR = r + 13;
    const innerR = r;
    const s = new THREE.Shape();
    s.moveTo(-outerR, -16);
    s.lineTo(-innerR, -16);
    s.lineTo(-innerR, 0);
    s.absarc(0, 0, innerR, Math.PI, 0, true);
    s.lineTo(innerR, -16);
    s.lineTo(outerR, -16);
    s.lineTo(outerR, 4);
    s.absarc(0, 4, outerR, 0, Math.PI, false);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 9,
      bevelEnabled: true,
      bevelThickness: 0.7,
      bevelSize: 0.7,
      bevelSegments: 2,
    });
    g.translate(0, 0, -4.5);
    g.computeVertexNormals();
    return g;
  }, [r]);

  const mats = useMemo(
    () => ({
      chrome: METROLOGY_MATERIALS.liquidChrome(),
      slate: METROLOGY_MATERIALS.anodizedSlate(),
      goBand: new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.3 }),
      noGoBand: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.3 }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      snapGeom.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [snapGeom, mats]);

  const isGo = activeEnd === 'go';

  if (gaugeType === 'plug') {
    // Plug cylinder length: Go (T) = 18 mm (checks full bore), No-Go (Z) = 9 mm (short check)
    const plugLen = isGo ? 18 : 9;
    // insertionFrac01 = 0 -> bottom hovers at bore rim Y = 0; 1 -> passes fully down -20 mm
    const dropY = -insertionFrac01 * 20;

    return (
      <group position={position} rotation={rotation} {...drag}>
        <group position={[0, dropY, 0]}>
          {/* Lapped Working Gauge Cylinder */}
          <mesh position={[0, plugLen / 2, 0]} material={mats.chrome} castShadow>
            <cylinderGeometry args={[r - 0.15, r - 0.15, plugLen, 48]} />
          </mesh>
          {/* Color-Coded Identification Collar (Green = Go T, Red = No-Go Z) */}
          <mesh position={[0, plugLen + 3, 0]} material={isGo ? mats.goBand : mats.noGoBand}>
            <cylinderGeometry args={[9, 9, 4, 32]} />
          </mesh>
          {/* Knurled Hexagonal Handle */}
          <mesh position={[0, plugLen + 26, 0]} material={mats.slate} castShadow>
            <cylinderGeometry args={[7.5, 7.5, 42, 6]} />
          </mesh>
          {/* Opposite Unused End on Top */}
          <mesh position={[0, plugLen + 50, 0]} material={isGo ? mats.noGoBand : mats.goBand}>
            <cylinderGeometry args={[8.5, 8.5, 3.5, 32]} />
          </mesh>
          <mesh position={[0, plugLen + 56, 0]} material={mats.chrome}>
            <cylinderGeometry args={[r * 0.72, r * 0.72, isGo ? 8 : 15, 36]} />
          </mesh>
        </group>
      </group>
    );
  }

  // Horseshoe Snap Gauge straddling shaft from above:
  // insertionFrac01 = 0 -> jaw mouth hovers above top crest (+r + 12); 1 -> drops past equator (0)
  const liftY = (1 - insertionFrac01) * (r + 14);
  return (
    <group position={position} rotation={rotation} {...drag}>
      <group position={[0, liftY, 0]}>
        <mesh geometry={snapGeom} material={mats.slate} castShadow receiveShadow />
        {/* Parallel Lapped Carbide Measuring Anvils */}
        <mesh position={[-r + 0.6, -8, 0]} material={mats.chrome}>
          <boxGeometry args={[1.4, 14, 9.6]} />
        </mesh>
        <mesh position={[r - 0.6, -8, 0]} material={mats.chrome}>
          <boxGeometry args={[1.4, 14, 9.6]} />
        </mesh>
        {/* Color-Coded T / Z Identification Badge on C-Frame Arch */}
        <mesh position={[0, r + 9, 4.8]} material={isGo ? mats.goBand : mats.noGoBand}>
          <boxGeometry args={[16, 5.5, 1.2]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Contact Stylus Surface Roughness Profilometer (`roughness_profilometer`).
 * Positions a motorized traverse unit beside the workpiece with a slender
 * pickup arm and 90-degree diamond cone stylus gliding along Z at `stylusContactPos`.
 */
export function RoughnessProfilometer3D({
  stylusContactPos,
  traverseOffsetZ = 0,
  isInternalBore = false,
}: {
  stylusContactPos: [number, number, number];
  traverseOffsetZ?: number;
  isInternalBore?: boolean;
}) {
  const mats = useMemo(
    () => ({
      body: METROLOGY_MATERIALS.enameledFrame(),
      slate: METROLOGY_MATERIALS.anodizedSlate(),
      chrome: METROLOGY_MATERIALS.liquidChrome(),
      diamond: new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.2, roughness: 0.1 }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  const [cx, cy, cz] = stylusContactPos;
  // Drive unit sits safely to the left (-X = -68) on a precision vertical column
  const unitX = -68;
  const armLen = Math.max(18, cx - (unitX + 16));

  return (
    <group>
      {/* Heavy Column Base on Granite Plate Y = 0 */}
      <mesh position={[unitX, 9, cz]} material={mats.slate} castShadow receiveShadow>
        <boxGeometry args={[30, 18, 34]} />
      </mesh>
      <mesh position={[unitX, Math.max(25, (cy + 14) / 2), cz]} material={mats.chrome} castShadow>
        <cylinderGeometry args={[4, 4, Math.max(32, cy + 14), 28]} />
      </mesh>

      {/* Motorized Linear Traverse Drive Unit */}
      <group position={[unitX + 4, cy + (isInternalBore ? 14 : 6), cz + traverseOffsetZ]}>
        <mesh material={mats.body} castShadow>
          <boxGeometry args={[28, 14, 20]} />
        </mesh>
        {/* Extending Horizontal Pickup Probe Arm */}
        <mesh
          position={[14 + armLen / 2, isInternalBore ? -10 : -3.5, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={mats.chrome}
          castShadow
        >
          <cylinderGeometry args={[1.6, 1.6, armLen, 20]} />
        </mesh>
        {isInternalBore && (
          <mesh position={[14, -5, 0]} material={mats.chrome}>
            <cylinderGeometry args={[1.8, 1.8, 11, 16]} />
          </mesh>
        )}
        {/* 90° Diamond Stylus Tip kissing surface */}
        <mesh
          position={[14 + armLen, isInternalBore ? -12.5 : -5.5, 0]}
          rotation={[Math.PI, 0, 0]}
          material={mats.diamond}
        >
          <coneGeometry args={[1.2, 3.2, 16]} />
        </mesh>
      </group>
    </group>
  );
}
