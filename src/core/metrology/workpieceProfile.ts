/**
 * Parametric defect-injected workpiece geometry & metrology surface sampler.
 *
 * Single Source of Truth (SSOT) shared between:
 * 1) 3D mesh vertex generation / visual exaggeration heatmaps
 * 2) Real-time probe, caliper jaw, micrometer anvil, and dial-indicator sampling
 *
 * All dimensions are in millimetres (mm).
 */

import { clamp, umToMm } from './units';

export type DefectKind = 'wear_band' | 'spall_pit' | 'machining_scratch';

export interface SurfaceDefectPatch {
  readonly id: string;
  readonly labelZh: string;
  readonly kind: DefectKind;
  /** Center angle around circumference [0, 2*PI). */
  readonly centerAngleRad: number;
  /** Angular half-width (rad). */
  readonly angularHalfWidthRad: number;
  /** Normalized axial center in [0, 1]. */
  readonly centerAxialFrac: number;
  /** Normalized axial half-width in [0, 1]. */
  readonly axialHalfWidthFrac: number;
  /** Material removal depth in mm (positive = removed material). */
  readonly depthMm: number;
}

export interface CylindricalFeatureSpec {
  readonly id: string;
  readonly nameZh: string;
  readonly surfaceType: 'external' | 'internal';
  /** Nominal diameter in mm (e.g. 50.000). */
  readonly nominalDiameterMm: number;
  /** Mean actual manufactured diameter deviation from nominal in mm (e.g. +0.014 or -0.006). */
  readonly meanDiameterDeviationMm: number;
  /** Axial length of the cylindrical feature in mm. */
  readonly lengthMm: number;
  /** Diameter taper from axialFrac=0 to axialFrac=1 in mm. */
  readonly taperMm: number;
  /** Center eccentricity relative to datum spindle axis in mm (shows up in TIR / runout). */
  readonly eccentricityMm: number;
  readonly eccentricityPhaseRad: number;
  /** 2-lobe ovality radial amplitude in mm (shows up in 2-point diameter & roundness). */
  readonly ovalityAmplitudeMm: number;
  readonly ovalityPhaseRad: number;
  /** 3-lobe (Reuleaux triangle) harmonic radial amplitude in mm (invisible to 2-point diam, caught by V-block / roundness). */
  readonly trilobeAmplitudeMm: number;
  readonly trilobePhaseRad: number;
  /** Arithmetic mean surface roughness Ra in μm. */
  readonly roughnessRaUm: number;
  /** Localized wear / fatigue spalling defects. */
  readonly defects: readonly SurfaceDefectPatch[];
  /** Optional GB/T tolerance symbol for evaluation (e.g. "k6", "H7"). */
  readonly toleranceSymbol?: string;
}

/** Shortest angular difference on circle in [-PI, PI]. */
export function shortestAngularDelta(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Evaluate localized material-removal depth (mm >= 0) at (theta, axialFrac).
 */
export function evaluateDefectDepthMm(
  defects: readonly SurfaceDefectPatch[],
  thetaRad: number,
  axialFrac01: number,
): number {
  let totalDepthMm = 0;
  const u = clamp(axialFrac01, 0, 1);

  for (const patch of defects) {
    const dTheta = Math.abs(shortestAngularDelta(thetaRad, patch.centerAngleRad));
    const dU = Math.abs(u - patch.centerAxialFrac);

    if (patch.kind === 'wear_band') {
      // Smooth flat-bottom wear sector with cosine edge roll-off
      const angNorm = dTheta / Math.max(1e-4, patch.angularHalfWidthRad);
      const axNorm = dU / Math.max(1e-4, patch.axialHalfWidthFrac);
      if (angNorm <= 1 && axNorm <= 1) {
        const angWeight = 0.5 * (1 + Math.cos(Math.PI * Math.pow(angNorm, 2)));
        const axWeight = 0.5 * (1 + Math.cos(Math.PI * Math.pow(axNorm, 2)));
        totalDepthMm += patch.depthMm * angWeight * axWeight;
      }
    } else if (patch.kind === 'spall_pit') {
      // Steep-walled fatigue spalling crater (Gaussian + lip)
      const nr = dTheta / Math.max(1e-4, patch.angularHalfWidthRad);
      const nu = dU / Math.max(1e-4, patch.axialHalfWidthFrac);
      const r2 = nr * nr + nu * nu;
      if (r2 <= 2.25) {
        totalDepthMm += patch.depthMm * Math.exp(-2.6 * r2);
      }
    } else {
      // Circumferential machining scratch
      const nu = dU / Math.max(1e-4, patch.axialHalfWidthFrac);
      if (nu <= 1 && dTheta <= patch.angularHalfWidthRad) {
        totalDepthMm += patch.depthMm * (1 - nu * nu);
      }
    }
  }

  return totalDepthMm;
}

/**
 * Deterministic surface micro-roughness height (mm) consistent with target Ra (μm).
 * For a multi-harmonic sine profile, Ra ≈ 0.65 * peakAmplitude.
 */
export function evaluateRoughnessHeightMm(
  raUm: number,
  thetaRad: number,
  axialMm: number,
): number {
  if (raUm <= 0) return 0;
  const ampMm = umToMm(raUm) / 0.65;
  // Tool feed marks along axial direction + minor circumferential chatter
  const axialWave =
    0.72 * Math.sin(axialMm * 18.5 + 0.4) +
    0.28 * Math.sin(axialMm * 47.0 + thetaRad * 3);
  return ampMm * axialWave;
}

export interface SurfacePointSample {
  /** Local radius from feature nominal center (mm), EXCLUDING eccentricity. */
  readonly formRadiusMm: number;
  /** Radial displacement relative to datum rotation axis (mm), INCLUDING eccentricity. */
  readonly datumRadiusMm: number;
  /** Deviation from ideal nominal radius (mm), positive = outward from part center. */
  readonly radialDeviationMm: number;
  /** Material removal defect depth at this point (mm >= 0). */
  readonly defectDepthMm: number;
}

/**
 * Sample true surface radius at circumference angle `thetaRad` and normalized
 * axial coordinate `axialFrac01` in [0, 1].
 */
export function sampleCylindricalSurface(
  spec: CylindricalFeatureSpec,
  thetaRad: number,
  axialFrac01: number,
  includeRoughness = true,
): SurfacePointSample {
  const u = clamp(axialFrac01, 0, 1);
  const baseRadius = (spec.nominalDiameterMm + spec.meanDiameterDeviationMm) * 0.5;
  const taperOffset = spec.taperMm * 0.5 * (u - 0.5);

  const ovality =
    spec.ovalityAmplitudeMm * Math.cos(2 * (thetaRad - spec.ovalityPhaseRad));
  const trilobe =
    spec.trilobeAmplitudeMm * Math.cos(3 * (thetaRad - spec.trilobePhaseRad));

  const defectDepthMm = evaluateDefectDepthMm(spec.defects, thetaRad, u);
  // Material removal shrinks an external shaft radius and enlarges an internal bore radius.
  const defectSign = spec.surfaceType === 'internal' ? 1 : -1;

  const roughnessMm = includeRoughness
    ? evaluateRoughnessHeightMm(spec.roughnessRaUm, thetaRad, u * spec.lengthMm)
    : 0;

  const formRadiusMm =
    baseRadius + taperOffset + ovality + trilobe + defectSign * defectDepthMm + roughnessMm;

  const eccentricityShift =
    spec.eccentricityMm * Math.cos(thetaRad - spec.eccentricityPhaseRad);

  const datumRadiusMm = formRadiusMm + eccentricityShift;
  const radialDeviationMm = datumRadiusMm - spec.nominalDiameterMm * 0.5;

  return {
    formRadiusMm,
    datumRadiusMm,
    radialDeviationMm,
    defectDepthMm,
  };
}

/**
 * Sample true 2-point diameter across angle `thetaRad` (e.g. micrometer or caliper).
 * Note: 2-point measurement naturally cancels pure odd harmonics & datum eccentricity,
 * while capturing mean size error, taper, 2-lobe ovality, and localized wear/spalling.
 */
export function sampleTwoPointDiameterMm(
  spec: CylindricalFeatureSpec,
  thetaRad: number,
  axialFrac01: number,
): number {
  const p1 = sampleCylindricalSurface(spec, thetaRad, axialFrac01, false);
  const p2 = sampleCylindricalSurface(spec, thetaRad + Math.PI, axialFrac01, false);
  return Number((p1.formRadiusMm + p2.formRadiusMm).toFixed(6));
}

/**
 * Sample dial indicator deflection (mm) when a workpiece rotates by `partRotationRad`
 * under a stationary radial stylus aligned at `probeWorldAngleRad` and `axialFrac01`.
 * Positive deflection = surface pushes plunger inward (or outward for internal bore).
 */
export function sampleDialIndicatorReadingMm(
  spec: CylindricalFeatureSpec,
  partRotationRad: number,
  probeWorldAngleRad: number,
  axialFrac01: number,
  referenceZeroDatumRadiusMm?: number,
): number {
  // As the part rotates by +partRotationRad, the material angle under a fixed probe
  // at probeWorldAngleRad is (probeWorldAngleRad - partRotationRad).
  const localTheta = probeWorldAngleRad - partRotationRad;
  const sample = sampleCylindricalSurface(spec, localTheta, axialFrac01, false);
  const refRadius = referenceZeroDatumRadiusMm ?? spec.nominalDiameterMm * 0.5;
  const delta = sample.datumRadiusMm - refRadius;
  // External outward bump pushes plunger inward (+); internal inward bump / deeper pit retracts (-).
  return Number((spec.surfaceType === 'external' ? delta : -delta).toFixed(6));
}

/**
 * Compute full 360° polar roundness trace & RONt (roundness error = max - min)
 * and TIR (total radial runout) for verification and polar chart overlays.
 */
export function computeRoundnessSummary(
  spec: CylindricalFeatureSpec,
  axialFrac01 = 0.5,
  samples = 360,
): {
  readonly rontMm: number;
  readonly tirMm: number;
  readonly minDiameterMm: number;
  readonly maxDiameterMm: number;
  readonly polarDeviationsMm: readonly number[];
} {
  let minForm = Infinity;
  let maxForm = -Infinity;
  let minDatum = Infinity;
  let maxDatum = -Infinity;
  let minDiam = Infinity;
  let maxDiam = -Infinity;
  const polarDeviationsMm: number[] = [];

  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2;
    const s = sampleCylindricalSurface(spec, theta, axialFrac01, false);
    minForm = Math.min(minForm, s.formRadiusMm);
    maxForm = Math.max(maxForm, s.formRadiusMm);
    minDatum = Math.min(minDatum, s.datumRadiusMm);
    maxDatum = Math.max(maxDatum, s.datumRadiusMm);
    polarDeviationsMm.push(s.radialDeviationMm);

    if (i < samples / 2) {
      const d = sampleTwoPointDiameterMm(spec, theta, axialFrac01);
      minDiam = Math.min(minDiam, d);
      maxDiam = Math.max(maxDiam, d);
    }
  }

  return {
    rontMm: Number((maxForm - minForm).toFixed(6)),
    tirMm: Number((maxDatum - minDatum).toFixed(6)),
    minDiameterMm: Number(minDiam.toFixed(6)),
    maxDiameterMm: Number(maxDiam.toFixed(6)),
    polarDeviationsMm,
  };
}

/**
 * Prebuilt aerospace & interchangeability workpiece profiles ready for Phase 0/1/2.
 */
export const PRESET_WORKPIECES: Record<string, CylindricalFeatureSpec> = {
  // Phase 1 preview specimen: Ø30 k6 shaft journal with subtle taper & ovality
  shaft_30_k6_journal: {
    id: 'shaft_30_k6_journal',
    nameZh: '航发辅轴 Ø30 k6 配合轴颈试件',
    surfaceType: 'external',
    nominalDiameterMm: 30,
    meanDiameterDeviationMm: 0.009, // 30.009 mm (within 30k6: +2..+15 μm)
    lengthMm: 45,
    taperMm: 0.004,
    eccentricityMm: 0.005,
    eccentricityPhaseRad: 0.6,
    ovalityAmplitudeMm: 0.0025,
    ovalityPhaseRad: 0.2,
    trilobeAmplitudeMm: 0.001,
    trilobePhaseRad: 1.1,
    roughnessRaUm: 0.63,
    defects: [],
    toleranceSymbol: 'k6',
  },
  // Phase 2 specimen: CFM56 bearing inner ring with wear sector + fatigue spalling pit
  bearing_50_faulty_inner: {
    id: 'bearing_50_faulty_inner',
    nameZh: 'CFM56 高压涡轮轴承内圈失效件 (Ø50mm)',
    surfaceType: 'internal',
    nominalDiameterMm: 50,
    meanDiameterDeviationMm: 0.008, // Worn bore ~50.008 mm (exceeds P0 0..-12 μm)
    lengthMm: 22,
    taperMm: 0.005,
    eccentricityMm: 0.008,
    eccentricityPhaseRad: 1.2,
    ovalityAmplitudeMm: 0.006,
    ovalityPhaseRad: 0.4,
    trilobeAmplitudeMm: 0.002,
    trilobePhaseRad: 2.1,
    roughnessRaUm: 1.4,
    defects: [
      {
        id: 'wear-sector-1',
        labelZh: '内圈滑动微动磨损区 (60° 扇区)',
        kind: 'wear_band',
        centerAngleRad: 0.85,
        angularHalfWidthRad: Math.PI / 6,
        centerAxialFrac: 0.5,
        axialHalfWidthFrac: 0.38,
        depthMm: 0.014,
      },
      {
        id: 'spall-pit-1',
        labelZh: '疲劳剥落坑 (深约 0.09 mm)',
        kind: 'spall_pit',
        centerAngleRad: 3.4,
        angularHalfWidthRad: 0.18,
        centerAxialFrac: 0.52,
        axialHalfWidthFrac: 0.16,
        depthMm: 0.09,
      },
    ],
    toleranceSymbol: 'Bearing-P0',
  },
  // Phase 1 coarse IT9 shaft: 0.02 mm vernier caliper is acceptable per GB/T 3177
  shaft_28_h9_rough: {
    id: 'shaft_28_h9_rough',
    nameZh: '航发辅轴粗加工段 (Ø28 h9 · 合格件)',
    surfaceType: 'external',
    nominalDiameterMm: 28,
    meanDiameterDeviationMm: -0.02, // 27.980 mm (within Ø28 h9: 0..-52 μm)
    lengthMm: 50,
    taperMm: 0.012, // Noticeable end-to-end taper for axial sweep discovery
    eccentricityMm: 0.006,
    eccentricityPhaseRad: 0.9,
    ovalityAmplitudeMm: 0.004,
    ovalityPhaseRad: 0.5,
    trilobeAmplitudeMm: 0.001,
    trilobePhaseRad: 1.4,
    roughnessRaUm: 3.2,
    defects: [],
    toleranceSymbol: 'h9',
  },
  // Phase 1 oversize scrap internal bore: fails Ø40 H7 (0..+25 μm) -> should be rejected
  flange_bore_40_H7_stepped: {
    id: 'flange_bore_40_H7_stepped',
    nameZh: '航发轴承座基准内孔 (Ø40 H7 · 超差报废试件)',
    surfaceType: 'internal',
    nominalDiameterMm: 40,
    meanDiameterDeviationMm: 0.036, // 40.036 mm (exceeds Ø40 H7 max 40.025 mm!)
    lengthMm: 24,
    taperMm: 0.008,
    eccentricityMm: 0.005,
    eccentricityPhaseRad: 0.7,
    ovalityAmplitudeMm: 0.003,
    ovalityPhaseRad: 1.1,
    trilobeAmplitudeMm: 0.001,
    trilobePhaseRad: 0.4,
    roughnessRaUm: 1.6,
    defects: [],
    toleranceSymbol: 'H7',
  },
  // Phase 2 healthy control specimen: CFM56 Ø50 P5 precision inner ring within tolerance
  bearing_50_healthy_inner: {
    id: 'bearing_50_healthy_inner',
    nameZh: 'CFM56 涡轮轴承内圈基准正常件 (Ø50 P5)',
    surfaceType: 'internal',
    nominalDiameterMm: 50,
    meanDiameterDeviationMm: -0.004, // 49.996 mm (within P5 0..-8 μm)
    lengthMm: 22,
    taperMm: 0.001,
    eccentricityMm: 0.0015,
    eccentricityPhaseRad: 0.3,
    ovalityAmplitudeMm: 0.0008,
    ovalityPhaseRad: 0.9,
    trilobeAmplitudeMm: 0.0005,
    trilobePhaseRad: 1.7,
    roughnessRaUm: 0.4,
    defects: [],
    toleranceSymbol: 'Bearing-P5',
  },
};
