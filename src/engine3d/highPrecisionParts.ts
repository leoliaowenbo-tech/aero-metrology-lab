/**
 * High-Precision Parametric Mechanical CAD Geometry Builders (Three.js).
 *
 * Pure geometry constructors (zero React dependencies) producing realistic,
 * machined aerospace-grade meshes:
 * - Continuous-twist true involute spur & helical gears (no stepped slices!)
 * - True circular-arc groove raceway bearing rings with chamfers
 * - Cambered aerodynamic fan/compressor/turbine airfoil blades
 * - GB/T 1096 Form-A round-ended (stadium) parallel keys
 * - GB/T 3478 30° pressure-angle involute external spline shafts & internal hubs
 * - Aerodynamic turbofan/turbojet nacelle & core-cowl LatheGeometry profiles
 */

import * as THREE from 'three';

/**
 * Build a true involute gear geometry (spur if helixAngleRad === 0, or smooth
 * continuous-twist helical gear by subdividing along Z and rotating each Z vertex).
 */
export function buildInvoluteGearGeometry(params: {
  readonly numTeeth: number;
  readonly pitchRadius: number;
  readonly faceWidth: number;
  readonly boreRadius: number;
  readonly helixAngleRad?: number;
  readonly pressureAngleDeg?: number;
  readonly lightenHoles?: number;
}): THREE.BufferGeometry {
  const {
    numTeeth,
    pitchRadius,
    faceWidth,
    boreRadius,
    helixAngleRad = 0,
    pressureAngleDeg = 20,
    lightenHoles = 0,
  } = params;

  const moduleVal = (2 * pitchRadius) / numTeeth;
  const addendum = moduleVal * 0.95;
  const dedendum = moduleVal * 1.18;
  const rOuter = pitchRadius + addendum;
  const rRoot = Math.max(boreRadius + 3, pitchRadius - dedendum);
  const alpha = (pressureAngleDeg * Math.PI) / 180;
  const rBase = pitchRadius * Math.cos(alpha);

  const pitchStep = (Math.PI * 2) / numTeeth;
  const halfToothPitchAng = pitchStep * 0.25;
  // Involute function inv(alpha) = tan(alpha) - alpha
  const invAlpha = Math.tan(alpha) - alpha;
  const halfBaseToothAng = halfToothPitchAng + invAlpha;

  const shape = new THREE.Shape();
  const flankSteps = 4;

  for (let i = 0; i < numTeeth; i++) {
    const centerAng = i * pitchStep;
    const pts: [number, number][] = [];

    // Left root fillet
    const leftRootAng = centerAng - halfBaseToothAng - 0.03;
    pts.push([Math.cos(leftRootAng) * rRoot, Math.sin(leftRootAng) * rRoot]);

    // Rising involute flank (from max(rBase, rRoot) to rOuter)
    const rStart = Math.max(rBase, rRoot);
    for (let s = 0; s <= flankSteps; s++) {
      const r = rStart + ((rOuter - rStart) * s) / flankSteps;
      const phi = Math.acos(Math.min(1, rBase / r));
      const invPhi = Math.tan(phi) - phi;
      const ang = centerAng - (halfBaseToothAng - invPhi);
      pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
    }

    // Falling involute flank (from rOuter back down to rStart)
    for (let s = flankSteps; s >= 0; s--) {
      const r = rStart + ((rOuter - rStart) * s) / flankSteps;
      const phi = Math.acos(Math.min(1, rBase / r));
      const invPhi = Math.tan(phi) - phi;
      const ang = centerAng + (halfBaseToothAng - invPhi);
      pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
    }

    // Right root fillet
    const rightRootAng = centerAng + halfBaseToothAng + 0.03;
    pts.push([Math.cos(rightRootAng) * rRoot, Math.sin(rightRootAng) * rRoot]);

    if (i === 0) shape.moveTo(pts[0][0], pts[0][1]);
    else shape.lineTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) {
      shape.lineTo(pts[k][0], pts[k][1]);
    }
  }
  shape.closePath();

  // Central bore hole
  if (boreRadius > 0.5) {
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
    shape.holes.push(bore);
  }

  // Optional web lightening holes (realistic aerospace gear web)
  if (lightenHoles > 0 && rRoot - boreRadius > 10) {
    const holeRingR = boreRadius + (rRoot - boreRadius) * 0.52;
    const holeR = Math.min((rRoot - boreRadius) * 0.24, (holeRingR * Math.PI) / (lightenHoles * 1.9));
    if (holeR > 2.2) {
      for (let h = 0; h < lightenHoles; h++) {
        const ha = (h / lightenHoles) * Math.PI * 2;
        const hole = new THREE.Path();
        hole.absarc(
          Math.cos(ha) * holeRingR,
          Math.sin(ha) * holeRingR,
          holeR,
          0,
          Math.PI * 2,
          true,
        );
        shape.holes.push(hole);
      }
    }
  }

  const stepsZ = Math.abs(helixAngleRad) > 0.001 ? 14 : 1;
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: faceWidth,
    steps: stepsZ,
    bevelEnabled: true,
    bevelThickness: 0.45,
    bevelSize: 0.35,
    bevelSegments: 2,
  });
  geom.translate(0, 0, -faceWidth / 2);

  // Apply continuous smooth helical twist along Z (zero stair-stepping!)
  if (Math.abs(helixAngleRad) > 0.001) {
    const pos = geom.attributes.position;
    const twistPerUnitZ = Math.tan(helixAngleRad) / pitchRadius;
    for (let idx = 0; idx < pos.count; idx++) {
      const x = pos.getX(idx);
      const y = pos.getY(idx);
      const z = pos.getZ(idx);
      const theta = z * twistPerUnitZ;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      pos.setXY(idx, x * c - y * s, x * s + y * c);
    }
    pos.needsUpdate = true;
    geom.computeVertexNormals();
  }

  return geom;
}

/**
 * Build a GB/T 1096 Form-A round-ended (stadium) parallel flat key geometry.
 */
export function buildFormAFlatKeyGeometry(
  widthB: number,
  heightH: number,
  lengthL: number,
): THREE.ExtrudeGeometry {
  const halfB = widthB / 2;
  const straightHalf = Math.max(1, lengthL / 2 - halfB);
  const shape = new THREE.Shape();
  shape.absarc(0, straightHalf, halfB, 0, Math.PI, false);
  shape.absarc(0, -straightHalf, halfB, Math.PI, Math.PI * 2, false);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: heightH,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.3,
    bevelSegments: 2,
  });
  // Rotate so length is along Z, width along X, height along Y
  geom.rotateX(Math.PI / 2);
  geom.translate(0, heightH / 2, 0);
  return geom;
}

/**
 * Build a cambered aerospace fan/compressor/turbine airfoil blade geometry
 * with twist along its span (Y axis).
 */
export function buildAirfoilBladeGeometry(params: {
  readonly span: number;
  readonly rootChord: number;
  readonly tipChord: number;
  readonly thicknessRatio?: number;
  readonly twistRad?: number;
  readonly camber?: number;
}): THREE.BufferGeometry {
  const {
    span,
    rootChord,
    tipChord,
    thicknessRatio = 0.14,
    twistRad = 0.42,
    camber = 0.08,
  } = params;

  const shape = new THREE.Shape();
  const n = 10;
  // Upper surface (leading edge to trailing edge)
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = (t - 0.5) * rootChord;
    const thick =
      thicknessRatio *
      rootChord *
      Math.sin(Math.PI * Math.pow(t, 0.75)) *
      (1 - 0.25 * t);
    const yCamber = camber * rootChord * Math.sin(Math.PI * t);
    if (i === 0) shape.moveTo(x, yCamber + thick * 0.5);
    else shape.lineTo(x, yCamber + thick * 0.5);
  }
  // Lower surface (trailing edge back to leading edge)
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    const x = (t - 0.5) * rootChord;
    const thick =
      thicknessRatio *
      rootChord *
      Math.sin(Math.PI * Math.pow(t, 0.75)) *
      (1 - 0.25 * t);
    const yCamber = camber * rootChord * Math.sin(Math.PI * t);
    shape.lineTo(x, yCamber - thick * 0.5);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: span,
    steps: 10,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.15,
    bevelSegments: 1,
  });

  // Taper chord & twist aerodynamically along span (Z before rotate -> Y after rotate)
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const frac = Math.max(0, Math.min(1, z / span));
    const scaleChord = 1 + (tipChord / rootChord - 1) * frac;
    const ang = frac * twistRad;
    const sx = x * scaleChord;
    const sy = y * scaleChord;
    const rx = sx * Math.cos(ang) - sy * Math.sin(ang);
    const ry = sx * Math.sin(ang) + sy * Math.cos(ang);
    // Map span to +Y, chord to X/Z
    pos.setXYZ(i, rx, z, ry);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Build a true circular-arc groove bearing ring LatheGeometry with outer/inner corner chamfers.
 */
export function buildBearingRingProfile(params: {
  readonly isOuter: boolean;
  readonly bearingKind: 'deep_groove' | 'angular_contact' | 'tapered_roller';
  readonly rInner: number;
  readonly rOuter: number;
  readonly width: number;
  readonly pitchRadius: number;
  readonly ballRadius: number;
}): THREE.Vector2[] {
  const { isOuter, bearingKind, rInner, rOuter, width, pitchRadius, ballRadius } = params;
  const hw = width / 2;
  const ch = 0.85; // corner chamfer
  const grooveR = ballRadius * 1.04;
  const pts: THREE.Vector2[] = [];

  if (bearingKind === 'tapered_roller') {
    if (isOuter) {
      // Tapered Cup (outer ring)
      pts.push(new THREE.Vector2(rInner + 2.4, -hw));
      pts.push(new THREE.Vector2(rOuter - ch, -hw));
      pts.push(new THREE.Vector2(rOuter, -hw + ch));
      pts.push(new THREE.Vector2(rOuter, hw - ch));
      pts.push(new THREE.Vector2(rOuter - ch, hw));
      pts.push(new THREE.Vector2(rInner - 1.2, hw));
      pts.push(new THREE.Vector2(rInner + 2.4, -hw));
    } else {
      // Tapered Cone with large guide rib at +hw and small retaining rib at -hw
      pts.push(new THREE.Vector2(rInner + ch, -hw));
      pts.push(new THREE.Vector2(rOuter + 1.2, -hw));
      pts.push(new THREE.Vector2(rOuter + 1.2, -hw + 2.2));
      pts.push(new THREE.Vector2(rOuter - 0.2, -hw + 2.2));
      pts.push(new THREE.Vector2(rOuter - 3.6, hw - 2.6));
      pts.push(new THREE.Vector2(rOuter - 0.8, hw - 2.6));
      pts.push(new THREE.Vector2(rOuter - 0.8, hw));
      pts.push(new THREE.Vector2(rInner + ch, hw));
      pts.push(new THREE.Vector2(rInner, hw - ch));
      pts.push(new THREE.Vector2(rInner, -hw + ch));
      pts.push(new THREE.Vector2(rInner + ch, -hw));
    }
    return pts;
  }

  // Deep-groove or Angular-contact circular arc raceway
  const arcSegments = 12;
  if (isOuter) {
    const startAng = bearingKind === 'angular_contact' ? -0.35 : -0.78;
    const endAng = bearingKind === 'angular_contact' ? 0.95 : 0.78;
    const zStart = Math.sin(startAng) * grooveR;
    const rStart = pitchRadius + Math.cos(startAng) * grooveR;
    const zEnd = Math.sin(endAng) * grooveR;
    const rEnd = pitchRadius + Math.cos(endAng) * grooveR;

    pts.push(new THREE.Vector2(rStart, -hw));
    pts.push(new THREE.Vector2(rOuter - ch, -hw));
    pts.push(new THREE.Vector2(rOuter, -hw + ch));
    pts.push(new THREE.Vector2(rOuter, hw - ch));
    pts.push(new THREE.Vector2(rOuter - ch, hw));
    pts.push(new THREE.Vector2(rEnd, hw));
    pts.push(new THREE.Vector2(rEnd, zEnd));

    for (let i = 1; i < arcSegments; i++) {
      const a = endAng - ((endAng - startAng) * i) / arcSegments;
      pts.push(
        new THREE.Vector2(
          pitchRadius + Math.cos(a) * grooveR,
          Math.sin(a) * grooveR,
        ),
      );
    }
    pts.push(new THREE.Vector2(rStart, zStart));
    pts.push(new THREE.Vector2(rStart, -hw));
  } else {
    const startAng = bearingKind === 'angular_contact' ? -0.95 : -0.78;
    const endAng = bearingKind === 'angular_contact' ? 0.35 : 0.78;
    const zStart = Math.sin(startAng) * grooveR;
    const rStart = pitchRadius - Math.cos(startAng) * grooveR;
    const zEnd = Math.sin(endAng) * grooveR;
    const rEnd = pitchRadius - Math.cos(endAng) * grooveR;

    pts.push(new THREE.Vector2(rInner + ch, -hw));
    pts.push(new THREE.Vector2(rStart, -hw));
    pts.push(new THREE.Vector2(rStart, zStart));

    for (let i = 1; i < arcSegments; i++) {
      const a = startAng + ((endAng - startAng) * i) / arcSegments;
      pts.push(
        new THREE.Vector2(
          pitchRadius - Math.cos(a) * grooveR,
          Math.sin(a) * grooveR,
        ),
      );
    }

    pts.push(new THREE.Vector2(rEnd, zEnd));
    pts.push(new THREE.Vector2(rEnd, hw));
    pts.push(new THREE.Vector2(rInner + ch, hw));
    pts.push(new THREE.Vector2(rInner, hw - ch));
    pts.push(new THREE.Vector2(rInner, -hw + ch));
    pts.push(new THREE.Vector2(rInner + ch, -hw));
  }

  return pts;
}

/**
 * Build a true hollow keyed hub geometry (outer cylinder with cylindrical bore + internal keyway slot).
 */
export function buildKeyedHubGeometry(params: {
  readonly boreRadius: number;
  readonly outerRadius: number;
  readonly keyWidth: number;
  readonly keySlotDepth: number;
  readonly length: number;
}): THREE.ExtrudeGeometry {
  const { boreRadius, outerRadius, keyWidth, keySlotDepth, length } = params;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);

  // Inner bore with top rectangular broached keyway notch
  const hw = keyWidth / 2;
  const startAng = Math.asin(Math.min(0.95, hw / boreRadius));
  const ySlotTop = boreRadius + keySlotDepth;

  const hole = new THREE.Path();
  // Start at right corner of keyway on the bore circle (angle = PI/2 - startAng)
  hole.moveTo(hw, Math.sqrt(boreRadius * boreRadius - hw * hw));
  hole.lineTo(hw, ySlotTop);
  hole.lineTo(-hw, ySlotTop);
  hole.lineTo(-hw, Math.sqrt(boreRadius * boreRadius - hw * hw));
  // Trace bore circle clockwise back to right corner
  hole.absarc(0, 0, boreRadius, Math.PI / 2 + startAng, Math.PI * 2.5 - startAng, false);
  hole.closePath();
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.4,
    bevelSize: 0.35,
    bevelSegments: 2,
  });
  geom.translate(0, 0, -length / 2);
  return geom;
}

/**
 * Build an internal splined hub geometry (outer cylinder with 16-tooth involute internal cutout).
 */
export function buildInternalSplineHubGeometry(params: {
  readonly numTeeth: number;
  readonly pitchRadius: number;
  readonly outerRadius: number;
  readonly length: number;
}): THREE.ExtrudeGeometry {
  const { numTeeth, pitchRadius, outerRadius, length } = params;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);

  const hole = new THREE.Path();
  const rMajor = pitchRadius + 2.45;
  const rMinor = pitchRadius - 1.3;
  const step = (Math.PI * 2) / numTeeth;
  for (let i = 0; i < numTeeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.28;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const pts: [number, number][] = [
      [Math.cos(a0) * rMinor, Math.sin(a0) * rMinor],
      [Math.cos(a1) * rMinor, Math.sin(a1) * rMinor],
      [Math.cos(a2) * rMajor, Math.sin(a2) * rMajor],
      [Math.cos(a3) * rMajor, Math.sin(a3) * rMajor],
      [Math.cos(a4) * rMinor, Math.sin(a4) * rMinor],
    ];
    if (i === 0) hole.moveTo(pts[0][0], pts[0][1]);
    else hole.lineTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) hole.lineTo(pts[k][0], pts[k][1]);
  }
  hole.closePath();
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.4,
    bevelSize: 0.35,
    bevelSegments: 2,
  });
  geom.translate(0, 0, -length / 2);
  return geom;
}
