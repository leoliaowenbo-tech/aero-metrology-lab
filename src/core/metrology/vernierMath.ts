/**
 * Pure TypeScript metrology instrument physics & scale arithmetic.
 *
 * Clean MIT-compatible implementation combining:
 * - Integer-tick vernier coincidence math (eliminates floating-point alignment drift)
 * - Micrometer screw pitch & sleeve/thimble decomposition (0.5 mm pitch, 50 divisions)
 * - Dial indicator plunger deflection & bezel-zeroing kinematics (0.01 mm / div)
 * - Real-world systematic & operational error models:
 *   zero error, axial tilt cosine error, lateral chord error, Abbe offset error,
 *   and un-locked jaw drift.
 *
 * Zero DOM / Three.js dependencies so every formula is directly unit-testable.
 */

import { clamp, degToRad } from './units';

export type InstrumentKind =
  | 'vernier_caliper_002'
  | 'vernier_caliper_005'
  | 'outside_micrometer_001'
  | 'inside_micrometer_001'
  | 'dial_indicator_001'
  | 'bore_gauge_001'
  | 'limit_gauge'
  | 'roughness_profilometer';

export interface ScaleSpec {
  readonly id: InstrumentKind;
  readonly nameZh: string;
  /** Main scale division in mm (1.0 mm for caliper, 0.5 mm for micrometer, 1.0 mm/rev for dial). */
  readonly mainDivisionMm: number;
  /** Number of vernier / circular divisions resolving one main division. */
  readonly divisions: number;
  /** Least count = mainDivisionMm / divisions (mm). */
  readonly leastCountMm: number;
  /** Physical measuring range [minMm, maxMm]. */
  readonly rangeMm: readonly [number, number];
  /** Span in main divisions for vernier scales (n - 1 direct, 2n - 1 extended). */
  readonly vernierSpanDivisions?: number;
  /** Offset between scale beam and contact jaws (Abbe arm length in mm). */
  readonly abbeOffsetMm: number;
  /** Typical permissible instrument error (MPE) in mm. */
  readonly maxPermissibleErrorMm: number;
}

export const INSTRUMENT_SPECS: Record<InstrumentKind, ScaleSpec> = {
  vernier_caliper_002: {
    id: 'vernier_caliper_002',
    nameZh: '0.02mm 游标卡尺 (50分度)',
    mainDivisionMm: 1.0,
    divisions: 50,
    leastCountMm: 0.02,
    rangeMm: [0, 150],
    vernierSpanDivisions: 49,
    abbeOffsetMm: 32,
    maxPermissibleErrorMm: 0.02,
  },
  vernier_caliper_005: {
    id: 'vernier_caliper_005',
    nameZh: '0.05mm 游标卡尺 (20分度加长)',
    mainDivisionMm: 1.0,
    divisions: 20,
    leastCountMm: 0.05,
    rangeMm: [0, 150],
    vernierSpanDivisions: 39,
    abbeOffsetMm: 32,
    maxPermissibleErrorMm: 0.05,
  },
  outside_micrometer_001: {
    id: 'outside_micrometer_001',
    nameZh: '0.01mm 外径千分尺 (0~25mm / 25~50mm)',
    mainDivisionMm: 0.5,
    divisions: 50,
    leastCountMm: 0.01,
    rangeMm: [0, 50],
    abbeOffsetMm: 0,
    maxPermissibleErrorMm: 0.004,
  },
  inside_micrometer_001: {
    id: 'inside_micrometer_001',
    nameZh: '0.01mm 内径千分尺',
    mainDivisionMm: 0.5,
    divisions: 50,
    leastCountMm: 0.01,
    rangeMm: [25, 75],
    abbeOffsetMm: 0,
    maxPermissibleErrorMm: 0.005,
  },
  dial_indicator_001: {
    id: 'dial_indicator_001',
    nameZh: '0.01mm 百分表',
    mainDivisionMm: 1.0,
    divisions: 100,
    leastCountMm: 0.01,
    rangeMm: [0, 10],
    abbeOffsetMm: 0,
    maxPermissibleErrorMm: 0.01,
  },
  bore_gauge_001: {
    id: 'bore_gauge_001',
    nameZh: '0.01mm 内径百分表',
    mainDivisionMm: 1.0,
    divisions: 100,
    leastCountMm: 0.01,
    rangeMm: [18, 100],
    abbeOffsetMm: 0,
    maxPermissibleErrorMm: 0.008,
  },
  limit_gauge: {
    id: 'limit_gauge',
    nameZh: '光滑极限量规 (通止塞规/卡规 GB/T 1957)',
    mainDivisionMm: 1.0,
    divisions: 1000,
    leastCountMm: 0.001,
    rangeMm: [3, 120],
    abbeOffsetMm: 0,
    maxPermissibleErrorMm: 0.002,
  },
  roughness_profilometer: {
    id: 'roughness_profilometer',
    nameZh: '触针式表面粗糙度轮廓仪 (Ra/Rz)',
    mainDivisionMm: 1.0,
    divisions: 100,
    leastCountMm: 0.01,
    rangeMm: [0, 50],
    abbeOffsetMm: 0,
    maxPermissibleErrorMm: 0.005,
  },
};

/** Positive mathematical modulo that handles negative ticks cleanly. */
export function positiveModulo(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

export interface VernierDecomposition {
  /** Quantized reading in integer ticks (least-count units). */
  readonly totalTicks: number;
  /** Reading in mm (before user mental zero correction). */
  readonly indicatedMm: number;
  /** Whole main-scale reading just to the left of vernier zero (mm). */
  readonly mainScaleMm: number;
  /** Whole main-scale division index (k). */
  readonly mainDivisionIndex: number;
  /** Coincident vernier / thimble division index [0, divisions). */
  readonly coincidentLine: number;
  /** Fractional contribution = coincidentLine * leastCountMm (mm). */
  readonly fractionalMm: number;
  /** Residual sub-tick remainder in [-0.5, 0.5) ticks. */
  readonly subTickRemainder: number;
}

/**
 * Decompose an indicated displacement (mm) into main-scale + coincident-tick
 * components using integer tick arithmetic so scale visuals and numerical
 * grading never diverge due to IEEE-754 rounding.
 */
export function decomposeScaleReading(
  indicatedMm: number,
  spec: ScaleSpec,
): VernierDecomposition {
  const exactTicks = indicatedMm / spec.leastCountMm;
  const totalTicks = Math.round(exactTicks);
  const subTickRemainder = exactTicks - totalTicks;

  const mainDivisionIndex = Math.floor(totalTicks / spec.divisions);
  const coincidentLine = positiveModulo(totalTicks, spec.divisions);
  const mainScaleMm = Number((mainDivisionIndex * spec.mainDivisionMm).toFixed(6));
  const fractionalMm = Number((coincidentLine * spec.leastCountMm).toFixed(6));
  const quantizedMm = Number((totalTicks * spec.leastCountMm).toFixed(6));

  return {
    totalTicks,
    indicatedMm: quantizedMm,
    mainScaleMm,
    mainDivisionIndex,
    coincidentLine,
    fractionalMm,
    subTickRemainder,
  };
}

export interface MicrometerKinematics {
  /** Continuous sleeve exposure in mm (relative to sleeve zero). */
  readonly travelMm: number;
  /** Whole half-millimetre marks exposed past the thimble edge. */
  readonly exposedHalfMmSteps: number;
  /** Whether the 0.5 mm half-step mark is visible past the integer mm mark. */
  readonly halfMmExposed: boolean;
  /** Thimble rotation angle in radians (1 full turn = 0.5 mm pitch). */
  readonly thimbleAngleRad: number;
  /** Scale decomposition in 0.01 mm ticks. */
  readonly decomposition: VernierDecomposition;
}

/**
 * Compute exact 3D sleeve exposure and thimble rotation angle for a micrometer
 * reading. Note: `indicatedMm` includes any uncalibrated zero error.
 */
export function computeMicrometerKinematics(
  indicatedMm: number,
  spec: ScaleSpec = INSTRUMENT_SPECS.outside_micrometer_001,
): MicrometerKinematics {
  const clampedMm = clamp(indicatedMm, spec.rangeMm[0] - 0.5, spec.rangeMm[1] + 0.5);
  const decomposition = decomposeScaleReading(clampedMm, spec);
  const relativeMm = clampedMm - spec.rangeMm[0];
  const exposedHalfMmSteps = Math.floor(
    (decomposition.totalTicks - Math.round(spec.rangeMm[0] / spec.leastCountMm)) /
      spec.divisions,
  );
  const halfMmExposed = positiveModulo(exposedHalfMmSteps, 2) === 1;
  // One full revolution (2*PI) advances the spindle by mainDivisionMm (0.5 mm).
  const thimbleAngleRad = (relativeMm / spec.mainDivisionMm) * Math.PI * 2;

  return {
    travelMm: relativeMm,
    exposedHalfMmSteps,
    halfMmExposed,
    thimbleAngleRad,
    decomposition,
  };
}

export interface DialIndicatorKinematics {
  /** Plunger inward displacement from free zero (mm). */
  readonly plungerStrokeMm: number;
  /** Large needle angle (rad, clockwise positive = 100 divisions / 1.0 mm). */
  readonly mainNeedleAngleRad: number;
  /** Small revolution counter needle angle (rad, 1 rev = 10 mm). */
  readonly revNeedleAngleRad: number;
  /** Scale reading adjusted by bezel rotation offset (mm). */
  readonly indicatedMm: number;
  readonly decomposition: VernierDecomposition;
}

/**
 * Compute 3D dial indicator needle rotations given plunger compression and
 * student-rotated bezel zero offset.
 */
export function computeDialIndicatorKinematics(
  plungerStrokeMm: number,
  bezelOffsetMm: number,
  spec: ScaleSpec = INSTRUMENT_SPECS.dial_indicator_001,
): DialIndicatorKinematics {
  const clampedStroke = clamp(plungerStrokeMm, spec.rangeMm[0], spec.rangeMm[1]);
  const indicatedMm = clampedStroke - bezelOffsetMm;
  const decomposition = decomposeScaleReading(indicatedMm, spec);

  const mainNeedleAngleRad =
    (indicatedMm / spec.mainDivisionMm) * Math.PI * 2;
  const revNeedleAngleRad = (clampedStroke / 10) * Math.PI * 2;

  return {
    plungerStrokeMm: clampedStroke,
    mainNeedleAngleRad,
    revNeedleAngleRad,
    indicatedMm,
    decomposition,
  };
}

export type MeasureOrientationMode = 'outside_diameter' | 'inside_bore' | 'length_step';

export interface MeasurementPhysicsInput {
  readonly spec: ScaleSpec;
  readonly mode: MeasureOrientationMode;
  /** True geometric dimension at the exact target section (mm). */
  readonly trueDimensionMm: number;
  /** Instrument uncalibrated zero error (mm). Positive means closed tool reads > 0. */
  readonly zeroErrorMm: number;
  /** Whether the student performed zero calibration (or mentally subtracts zeroError). */
  readonly isZeroCalibrated: boolean;
  /** Axial misalignment / tilt angle relative to true normal plane (degrees). */
  readonly axialTiltDeg: number;
  /** Radial lateral off-center offset when measuring a bore or cylinder (mm). */
  readonly lateralOffsetMm: number;
  /** Jaw wear / thumb-force Abbe tilt angle (degrees), relevant when abbeOffsetMm > 0. */
  readonly abbeTiltDeg: number;
  /** Whether caliper lock screw was tightened before pulling off the part (false adds slip). */
  readonly isLockedBeforeRead: boolean;
  /** Deterministic slip (mm) applied when unlocked caliper is removed to read. */
  readonly unlockedSlipMm?: number;
}

export interface MeasurementPhysicsOutput {
  /** True geometric dimension (mm). */
  readonly trueDimensionMm: number;
  /** Physical apparent span between jaws/anvils due to tilt & chord offset (mm). */
  readonly apparentGeometricSpanMm: number;
  /** Raw reading shown on the 3D instrument scale (mm). */
  readonly rawIndicatedMm: number;
  /** Quantized scale decomposition shown visually on the 3D ticks/needles. */
  readonly decomposition: VernierDecomposition;
  /** Breakdown of individual physical error terms in mm. */
  readonly errorBreakdownMm: {
    readonly cosineTiltErrorMm: number;
    readonly chordOffsetErrorMm: number;
    readonly abbeErrorMm: number;
    readonly zeroOffsetBiasMm: number;
    readonly unlockSlipErrorMm: number;
    readonly totalSystematicErrorMm: number;
  };
  /** Whether trueDimensionMm exceeds instrument capacity. */
  readonly outOfRange: boolean;
}

/**
 * Simulate real physical measurement reading from geometry + operational imperfections.
 *
 * Key metrology physics encoded here (《互换性与测量技术》):
 * 1. Axial tilt (θ) across parallel external jaws or internal bore points projects
 *    an oblique cross-section: apparent = D / cos(θ) >= D (hence axial search for MINIMUM).
 * 2. Lateral off-center displacement (e) inside a cylindrical bore measures a chord
 *    rather than a diameter: apparent = 2 * sqrt((D/2)^2 - e^2) <= D (hence radial search for MAXIMUM).
 * 3. Abbe offset error on non-Abbe instruments (vernier caliper): H * tan(α).
 * 4. Uncalibrated zero error shifts the raw scale reading by +zeroErrorMm.
 */
export function simulateMeasurementPhysics(
  input: MeasurementPhysicsInput,
): MeasurementPhysicsOutput {
  const {
    spec,
    mode,
    trueDimensionMm,
    zeroErrorMm,
    isZeroCalibrated,
    axialTiltDeg,
    lateralOffsetMm,
    abbeTiltDeg,
    isLockedBeforeRead,
    unlockedSlipMm = 0,
  } = input;

  const tiltRad = degToRad(clamp(Math.abs(axialTiltDeg), 0, 35));
  const abbeRad = degToRad(clamp(abbeTiltDeg, -5, 5));
  const radius = Math.max(0.01, trueDimensionMm * 0.5);

  // 1. Lateral chord effect (only applies to internal bore or two-point cylinder diameter).
  let chordAdjustedMm = trueDimensionMm;
  if (mode === 'inside_bore') {
    const safeOffset = clamp(Math.abs(lateralOffsetMm), 0, radius * 0.95);
    chordAdjustedMm = 2 * Math.sqrt(radius * radius - safeOffset * safeOffset);
  }
  const chordOffsetErrorMm = chordAdjustedMm - trueDimensionMm;

  // 2. Axial cosine tilt effect: oblique plane across cylinder or flat step.
  const cosTilt = Math.cos(tiltRad);
  const tiltedSpanMm = chordAdjustedMm / Math.max(0.5, cosTilt);
  const cosineTiltErrorMm = tiltedSpanMm - chordAdjustedMm;

  // 3. Abbe error (H * tan(alpha)) when abbeOffsetMm > 0.
  const abbeErrorMm = spec.abbeOffsetMm * Math.tan(abbeRad);

  // 4. Effective zero error if student did not calibrate zero.
  const zeroOffsetBiasMm = isZeroCalibrated ? 0 : zeroErrorMm;

  // 5. Unlock slip when removing caliper without tightening lock screw.
  const unlockSlipErrorMm = isLockedBeforeRead ? 0 : unlockedSlipMm;

  const apparentGeometricSpanMm = tiltedSpanMm + abbeErrorMm;
  const rawIndicatedMm =
    apparentGeometricSpanMm + zeroOffsetBiasMm + unlockSlipErrorMm;

  const outOfRange =
    trueDimensionMm < spec.rangeMm[0] || trueDimensionMm > spec.rangeMm[1];

  const decomposition = decomposeScaleReading(rawIndicatedMm, spec);
  const totalSystematicErrorMm =
    decomposition.indicatedMm - trueDimensionMm;

  return {
    trueDimensionMm,
    apparentGeometricSpanMm: Number(apparentGeometricSpanMm.toFixed(6)),
    rawIndicatedMm: Number(rawIndicatedMm.toFixed(6)),
    decomposition,
    errorBreakdownMm: {
      cosineTiltErrorMm: Number(cosineTiltErrorMm.toFixed(6)),
      chordOffsetErrorMm: Number(chordOffsetErrorMm.toFixed(6)),
      abbeErrorMm: Number(abbeErrorMm.toFixed(6)),
      zeroOffsetBiasMm: Number(zeroOffsetBiasMm.toFixed(6)),
      unlockSlipErrorMm: Number(unlockSlipErrorMm.toFixed(6)),
      totalSystematicErrorMm: Number(totalSystematicErrorMm.toFixed(6)),
    },
    outOfRange,
  };
}
