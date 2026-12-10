/**
 * GB/T 1957-2006 Smooth Limit Gauges (Taylor's Principle) &
 * GB/T 1031 / GB/T 10610 Stylus Surface Roughness Profilometry Kernel.
 *
 * Pure TypeScript mathematical engine (zero React / Three.js dependencies).
 */

import type { ToleranceBandResult } from './gbTolerance';
import { umToMm } from './units';
import {
  evaluateDefectDepthMm,
  sampleCylindricalSurface,
  sampleTwoPointDiameterMm,
  type CylindricalFeatureSpec,
} from './workpieceProfile';

export interface SmoothLimitGaugeSpec {
  readonly gaugeType: 'plug' | 'snap';
  readonly nominalMm: number;
  readonly symbol: string;
  /** Go (T) working nominal dimension in mm (shifted inward from MMS by Z). */
  readonly goNominalMm: number;
  /** Go (T) wear limit dimension in mm (at MMS boundary). */
  readonly goWearLimitMm: number;
  /** No-Go (Z) working nominal dimension in mm (at LMS boundary). */
  readonly noGoNominalMm: number;
  /** Gauge manufacturing tolerance T1 in μm. */
  readonly gaugeToleranceT1Um: number;
  /** Center shift Z from Maximum Material Limit in μm. */
  readonly shiftZUm: number;
}

/**
 * Design working Go (T) and No-Go (Z) limit gauge dimensions per GB/T 1957-2006 Table 2.
 */
export function designSmoothLimitGauge(
  band: ToleranceBandResult,
): SmoothLimitGaugeSpec {
  // GB/T 1957-2006 Table 2 Z & T1 (μm) for nominal <= 50 mm / > 50..120 mm
  const isLarge = band.nominalMm > 50;
  let shiftZUm = 3;
  let gaugeToleranceT1Um = 3;
  if (band.grade <= 6) {
    shiftZUm = isLarge ? 2.5 : 2.0;
    gaugeToleranceT1Um = isLarge ? 2.5 : 2.0;
  } else if (band.grade === 7) {
    shiftZUm = isLarge ? 4.0 : 3.0;
    gaugeToleranceT1Um = isLarge ? 4.0 : 3.0;
  } else if (band.grade === 8) {
    shiftZUm = isLarge ? 5.0 : 4.0;
    gaugeToleranceT1Um = isLarge ? 5.0 : 4.0;
  } else {
    shiftZUm = isLarge ? 7.0 : 5.0;
    gaugeToleranceT1Um = isLarge ? 8.0 : 6.0;
  }

  if (band.kind === 'hole') {
    // Plug gauge for internal bore:
    // Maximum Material Limit (MML) = Hole minMm (EI); Go (T) = minMm + Z
    // Least Material Limit (LML) = Hole maxMm (ES); No-Go (Z) = maxMm
    return {
      gaugeType: 'plug',
      nominalMm: band.nominalMm,
      symbol: band.symbol,
      goNominalMm: Number((band.minMm + umToMm(shiftZUm)).toFixed(4)),
      goWearLimitMm: band.minMm,
      noGoNominalMm: Number(band.maxMm.toFixed(4)),
      gaugeToleranceT1Um,
      shiftZUm,
    };
  }

  // Snap gauge for external shaft:
  // MML = Shaft maxMm (es); Go (T) = maxMm - Z
  // LML = Shaft minMm (ei); No-Go (Z) = minMm
  return {
    gaugeType: 'snap',
    nominalMm: band.nominalMm,
    symbol: band.symbol,
    goNominalMm: Number((band.maxMm - umToMm(shiftZUm)).toFixed(4)),
    goWearLimitMm: band.maxMm,
    noGoNominalMm: Number(band.minMm.toFixed(4)),
    gaugeToleranceT1Um,
    shiftZUm,
  };
}

export type GaugeForceMode = 'gentle' | 'forced';

export interface LimitGaugeSimulationResult {
  readonly gauge: SmoothLimitGaugeSpec;
  /** Virtual mating size per Taylor's Principle (full-length envelope, mm). */
  readonly matingVirtualSizeMm: number;
  /** Extreme local 2-point actual size governed by No-Go end (mm). */
  readonly extremeLocalSizeMm: number;
  readonly goPasses: boolean;
  readonly noGoPasses: boolean;
  /** Physical 3D travel depth fraction [0 = blocked at mouth, 1 = passes completely]. */
  readonly goInsertionFrac01: number;
  readonly noGoInsertionFrac01: number;
  /** Workpiece conformity per Taylor's Principle (Go passes AND No-Go stops). */
  readonly passesTaylorPrinciple: boolean;
  readonly summaryZh: string;
  readonly forceWarningZh: string | null;
}

/**
 * Simulate physical Go (T) and No-Go (Z) gauge engagement against a 3D CylindricalFeatureSpec.
 * Implements Taylor's Principle:
 * - Go (T) checks full-length virtual mating envelope (affected by form error, taper & eccentricity!).
 * - No-Go (Z) checks any local 2-point cross-section (passes if bore oversize or shaft undersize).
 */
export function simulateLimitGaugeCheck(
  workpiece: CylindricalFeatureSpec,
  band: ToleranceBandResult,
  forceMode: GaugeForceMode = 'gentle',
): LimitGaugeSimulationResult {
  const gauge = designSmoothLimitGauge(band);
  // Forced jamming elastically brinells / wedges by ~7 μm (free-trial mistake!)
  const forceAllowanceMm = forceMode === 'forced' ? 0.007 : 0;

  let minTwoPt = Infinity;
  let maxTwoPt = -Infinity;
  let minHoleEnvelopeRadius = Infinity;
  let maxShaftEnvelopeRadius = -Infinity;

  const axialSteps = 6;
  const angleSteps = 36;
  for (let a = 0; a <= axialSteps; a++) {
    const u = a / axialSteps;
    for (let k = 0; k < angleSteps; k++) {
      const theta = (k / angleSteps) * Math.PI * 2;
      const s = sampleCylindricalSurface(workpiece, theta, u, false);
      if (s.formRadiusMm < minHoleEnvelopeRadius) minHoleEnvelopeRadius = s.formRadiusMm;
      if (s.formRadiusMm > maxShaftEnvelopeRadius) maxShaftEnvelopeRadius = s.formRadiusMm;

      if (k < angleSteps / 2) {
        const d2 = sampleTwoPointDiameterMm(workpiece, theta, u);
        if (d2 < minTwoPt) minTwoPt = d2;
        if (d2 > maxTwoPt) maxTwoPt = d2;
      }
    }
  }

  let matingVirtualSizeMm: number;
  let extremeLocalSizeMm: number;
  let goPasses: boolean;
  let noGoPasses: boolean;
  let goInsertionFrac01: number;
  let noGoInsertionFrac01: number;

  if (gauge.gaugeType === 'plug') {
    // Hole virtual size D_fe = 2 * min inscribed datum radius (form/taper shrinks virtual clearance!)
    matingVirtualSizeMm = Number(Math.min(minTwoPt, 2 * minHoleEnvelopeRadius).toFixed(4));
    extremeLocalSizeMm = Number(maxTwoPt.toFixed(4));

    goPasses = matingVirtualSizeMm + forceAllowanceMm >= gauge.goNominalMm;
    noGoPasses = extremeLocalSizeMm + forceAllowanceMm > gauge.noGoNominalMm;

    goInsertionFrac01 = goPasses
      ? 1.0
      : Math.max(0.08, Math.min(0.45, 0.25 + (matingVirtualSizeMm - gauge.goNominalMm) * 10));
    noGoInsertionFrac01 = noGoPasses ? 0.85 : 0.08;
  } else {
    // Snap gauge (parallel flat anvils) spans max 2-point diameter across sections
    matingVirtualSizeMm = Number(maxTwoPt.toFixed(4));
    extremeLocalSizeMm = Number(minTwoPt.toFixed(4));

    goPasses = matingVirtualSizeMm - forceAllowanceMm <= gauge.goNominalMm;
    noGoPasses = extremeLocalSizeMm - forceAllowanceMm < gauge.noGoNominalMm;

    goInsertionFrac01 = goPasses
      ? 1.0
      : Math.max(0.08, Math.min(0.45, 0.25 + (gauge.goNominalMm - matingVirtualSizeMm) * 10));
    noGoInsertionFrac01 = noGoPasses ? 0.85 : 0.08;
  }

  // Under Taylor's Principle, a conforming part has Go PASS and No-Go STOP (not pass)!
  const passesTaylorPrinciple = goPasses && !noGoPasses;

  const forceWarningZh =
    forceMode === 'forced'
      ? '警告：采用了蛮力硬塞/硬卡操作！这会导致量规精密工作面加速磨损、产生挤压弹性假象并划伤航发零件表面。'
      : null;

  let summaryZh = '';
  if (passesTaylorPrinciple) {
    summaryZh = `通规 (T=${gauge.goNominalMm.toFixed(3)}) 全长顺利通过，止规 (Z=${gauge.noGoNominalMm.toFixed(3)}) 止住不进 → 满足泰勒原则，判定合格。`;
  } else if (!goPasses) {
    summaryZh = `通规 (T=${gauge.goNominalMm.toFixed(3)}) 卡阻无法全长通过（作用尺寸 ${matingVirtualSizeMm.toFixed(3)} mm 超最大实体边界）→ 判定不合格（需返修）。`;
  } else {
    summaryZh = `通规通过，但止规 (Z=${gauge.noGoNominalMm.toFixed(3)}) 亦能进入/滑过（局部实际尺寸 ${extremeLocalSizeMm.toFixed(3)} mm 超最小实体边界）→ 判定超差报废！`;
  }

  return {
    gauge,
    matingVirtualSizeMm,
    extremeLocalSizeMm,
    goPasses,
    noGoPasses,
    goInsertionFrac01,
    noGoInsertionFrac01,
    passesTaylorPrinciple,
    summaryZh,
    forceWarningZh,
  };
}

export type RoughnessCutoffMm = 0.25 | 0.8 | 2.5;

export interface RoughnessProfileSample {
  readonly xMm: number;
  /** Filtered roughness height z(x) in μm. */
  readonly zUm: number;
}

export interface RoughnessTraceResult {
  readonly cutoffMm: RoughnessCutoffMm;
  readonly evaluationLengthMm: number;
  readonly recommendedCutoffMm: RoughnessCutoffMm;
  readonly isCutoffCorrect: boolean;
  readonly raUm: number;
  readonly rzUm: number;
  readonly rmaxUm: number;
  readonly profile: readonly RoughnessProfileSample[];
  readonly summaryZh: string;
}

/**
 * Recommend standard sampling cutoff length lr (λc) per GB/T 10610-2009 / ISO 4288.
 */
export function getRecommendedRoughnessCutoff(nominalRaUm: number): RoughnessCutoffMm {
  if (nominalRaUm <= 0.1) return 0.25;
  if (nominalRaUm <= 2.0) return 0.8;
  return 2.5;
}

/**
 * Simulate a diamond-tip stylus traverse across 5 sampling lengths (ln = 5 * lr),
 * apply high-pass cutoff wavelength filtering λc, and compute Ra, Rz, and Rmax in μm.
 */
export function sampleRoughnessProfile(
  workpiece: CylindricalFeatureSpec,
  cutoffMm: RoughnessCutoffMm = 0.8,
  thetaRad = 0.85,
): RoughnessTraceResult {
  const recommendedCutoffMm = getRecommendedRoughnessCutoff(workpiece.roughnessRaUm);
  const isCutoffCorrect = cutoffMm === recommendedCutoffMm;
  const evaluationLengthMm = Number((5 * cutoffMm).toFixed(3));
  const numPoints = 200;

  // Base machining feed wavelength (~0.18 mm for fine grinding/turning, ~0.45 mm for rough turning)
  const feedPitchMm = workpiece.roughnessRaUm > 2.0 ? 0.42 : 0.14;
  // Peak amplitude calibrated so arithmetic mean |A*sin| = (2/pi)*A matches workpiece.roughnessRaUm
  const primaryAmpUm = (workpiece.roughnessRaUm * Math.PI) / 2;

  const rawZ = new Float64Array(numPoints);
  const xs = new Float64Array(numPoints);

  for (let i = 0; i < numPoints; i++) {
    const x = (i / (numPoints - 1)) * evaluationLengthMm;
    xs[i] = x;
    const uAxial = Math.min(0.95, Math.max(0.05, 0.35 + (x / Math.max(10, workpiece.lengthMm))));
    const defectMm = evaluateDefectDepthMm(workpiece.defects, thetaRad, uAxial);

    // Deterministic multi-harmonic turning/grinding micro-topography + waviness
    const primaryFeed =
      primaryAmpUm * 0.86 * Math.sin((2 * Math.PI * x) / feedPitchMm + thetaRad);
    const secondaryMicro =
      primaryAmpUm * 0.28 * Math.sin((2 * Math.PI * x) / (feedPitchMm * 0.31) + 1.7);
    const machineWaviness =
      primaryAmpUm * 0.45 * Math.sin((2 * Math.PI * x) / 1.8 + 0.4);
    // Localized wear roughness boost (not deep form pit which belongs to waviness/form)
    const wearMicroChatter =
      defectMm > 0.002
        ? Math.min(4.5, defectMm * 90) * Math.sin((2 * Math.PI * x) / 0.09)
        : 0;

    rawZ[i] = primaryFeed + secondaryMicro + machineWaviness + wearMicroChatter;
  }

  // Apply moving-average mean-line filter of window width = cutoffMm (high-pass roughness separation)
  const dx = evaluationLengthMm / (numPoints - 1);
  const halfWin = Math.max(2, Math.round((cutoffMm * 0.5) / dx));
  const filtered = new Float64Array(numPoints);
  let meanShift = 0;

  for (let i = 0; i < numPoints; i++) {
    const lo = Math.max(0, i - halfWin);
    const hi = Math.min(numPoints - 1, i + halfWin);
    let sum = 0;
    for (let j = lo; j <= hi; j++) sum += rawZ[j];
    const wavinessMean = sum / (hi - lo + 1);
    filtered[i] = rawZ[i] - wavinessMean;
    meanShift += filtered[i];
  }
  meanShift /= numPoints;

  const profile: RoughnessProfileSample[] = [];
  let sumAbs = 0;
  for (let i = 0; i < numPoints; i++) {
    const zCentered = filtered[i] - meanShift;
    sumAbs += Math.abs(zCentered);
    profile.push({
      xMm: Number(xs[i].toFixed(4)),
      zUm: Number(zCentered.toFixed(3)),
    });
  }

  const raUm = Number((sumAbs / numPoints).toFixed(2));

  // Compute Rz (average peak-to-valley across the 5 sampling lengths lr) and Rmax
  const ptsPerSegment = Math.floor(numPoints / 5);
  let sumRz = 0;
  let rmaxUm = 0;
  for (let seg = 0; seg < 5; seg++) {
    let segMin = Infinity;
    let segMax = -Infinity;
    const start = seg * ptsPerSegment;
    const end = seg === 4 ? numPoints : start + ptsPerSegment;
    for (let i = start; i < end; i++) {
      const z = profile[i].zUm;
      if (z < segMin) segMin = z;
      if (z > segMax) segMax = z;
    }
    const pv = segMax - segMin;
    sumRz += pv;
    if (pv > rmaxUm) rmaxUm = pv;
  }
  const rzUm = Number((sumRz / 5).toFixed(2));
  rmaxUm = Number(rmaxUm.toFixed(2));

  const summaryZh = isCutoffCorrect
    ? `取样长度 λc = ${cutoffMm} mm 符合 GB/T 10610 规范，实测 Ra = ${raUm.toFixed(2)} μm, Rz = ${rzUm.toFixed(2)} μm。`
    : `注意：被测表面标称 Ra ≈ ${workpiece.roughnessRaUm} μm，按 GB/T 10610 应选取样长度 λc = ${recommendedCutoffMm} mm（当前错选 ${cutoffMm} mm 导致滤波失真，实测值偏移为 Ra = ${raUm.toFixed(2)} μm）！`;

  return {
    cutoffMm,
    evaluationLengthMm,
    recommendedCutoffMm,
    isCutoffCorrect,
    raUm,
    rzUm,
    rmaxUm,
    profile,
    summaryZh,
  };
}
