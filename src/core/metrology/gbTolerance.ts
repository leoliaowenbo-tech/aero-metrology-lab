/**
 * GB/T 1800.1-2009 / ISO 286-2 Tolerance & Fit Engine + GB/T 307.1 / ISO 492
 * Rolling Bearing Bore Tolerances.
 *
 * Pure TypeScript, zero DOM/Three.js dependencies.
 */

import { umToMm } from './units';

/** Standard tolerance nominal diameter boundaries (mm): (0,3], (3,6], ..., (400,500]. */
const IT_DIM_SEGMENTS = [0, 3, 6, 10, 18, 30, 50, 80, 120, 180, 250, 315, 400, 500] as const;

/** Standard IT5..IT11 values in micrometres (μm) per GB/T 1800.1-2009. */
const IT_TABLE_UM: Record<number, readonly number[]> = {
  5: [4, 5, 6, 8, 9, 11, 13, 15, 18, 20, 23, 25, 27],
  6: [6, 8, 9, 11, 13, 16, 19, 22, 25, 29, 32, 36, 40],
  7: [10, 12, 15, 18, 21, 25, 30, 35, 40, 46, 52, 57, 63],
  8: [14, 18, 22, 27, 33, 39, 46, 54, 63, 72, 81, 89, 97],
  9: [25, 30, 36, 43, 52, 62, 74, 87, 100, 115, 130, 140, 155],
  10: [40, 48, 58, 70, 84, 100, 120, 140, 160, 185, 210, 230, 250],
  11: [60, 75, 90, 110, 130, 160, 190, 220, 250, 290, 320, 360, 400],
};

/** Fundamental deviation nominal diameter segments (mm, 25 bands up to 500 mm). */
const DEV_DIM_SEGMENTS = [
  0, 3, 6, 10, 14, 18, 24, 30, 40, 50, 65, 80, 100, 120, 140, 160, 180, 200,
  225, 250, 280, 315, 355, 400, 450, 500,
] as const;

/**
 * Shaft fundamental deviations (μm):
 * - a..h: upper deviation `es`
 * - j..s: lower deviation `ei` (note `k` uses +val for IT4..IT7, 0 for IT>=8)
 */
const SHAFT_FUNDAMENTAL_DEV_UM: Record<string, readonly number[]> = {
  a: [-270, -270, -280, -290, -290, -300, -300, -310, -320, -340, -360, -380, -410, -460, -520, -580, -660, -740, -820, -920, -1050, -1200, -1350, -1500, -1650],
  b: [-140, -140, -150, -150, -150, -160, -160, -170, -180, -190, -200, -220, -240, -260, -280, -310, -340, -380, -420, -480, -540, -600, -680, -760, -840],
  c: [-60, -70, -80, -95, -95, -110, -110, -120, -130, -140, -150, -170, -180, -200, -210, -230, -240, -260, -280, -300, -330, -360, -400, -440, -480],
  d: [-20, -30, -40, -50, -50, -65, -65, -80, -80, -100, -100, -120, -120, -145, -145, -145, -170, -170, -170, -190, -190, -210, -210, -230, -230],
  e: [-14, -20, -25, -32, -32, -40, -40, -50, -50, -60, -60, -72, -72, -85, -85, -85, -100, -100, -100, -110, -110, -125, -125, -135, -135],
  f: [-6, -10, -13, -16, -16, -20, -20, -25, -25, -30, -30, -36, -36, -43, -43, -43, -50, -50, -50, -56, -56, -62, -62, -68, -68],
  g: [-2, -4, -5, -6, -6, -7, -7, -9, -9, -10, -10, -12, -12, -14, -14, -14, -15, -15, -15, -17, -17, -18, -18, -20, -20],
  h: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  j: [-2, -2, -2, -3, -3, -4, -4, -5, -5, -7, -7, -9, -9, -11, -11, -11, -13, -13, -13, -16, -16, -18, -18, -20, -20],
  k: [0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 5, 5],
  m: [2, 4, 6, 7, 7, 8, 8, 9, 9, 11, 11, 13, 13, 15, 15, 15, 17, 17, 17, 20, 20, 21, 21, 23, 23],
  n: [4, 8, 10, 12, 12, 15, 15, 17, 17, 20, 20, 23, 23, 27, 27, 27, 31, 31, 31, 34, 34, 37, 37, 40, 40],
  p: [6, 12, 15, 18, 18, 22, 22, 26, 26, 32, 32, 37, 37, 43, 43, 43, 50, 50, 50, 56, 56, 62, 62, 68, 68],
  r: [10, 15, 19, 23, 23, 28, 28, 34, 34, 41, 43, 51, 54, 63, 65, 68, 77, 80, 84, 94, 98, 108, 114, 126, 132],
  s: [14, 19, 23, 28, 28, 35, 35, 43, 43, 53, 59, 71, 79, 92, 100, 108, 122, 130, 140, 158, 170, 190, 208, 232, 252],
};

function findSegmentIndex(nominalMm: number, segments: readonly number[]): number {
  if (!Number.isFinite(nominalMm) || nominalMm <= 0 || nominalMm > 500) {
    throw new RangeError(`Nominal size must be within (0, 500] mm, got ${nominalMm}`);
  }
  for (let i = 1; i < segments.length; i++) {
    if (nominalMm <= segments[i]) {
      return i - 1;
    }
  }
  return segments.length - 2;
}

/** Return standard tolerance IT in micrometres (μm) for IT5..IT11. */
export function getStandardToleranceUm(grade: number, nominalMm: number): number {
  const row = IT_TABLE_UM[grade];
  if (!row) {
    throw new RangeError(`Supported IT grades are 5..11, got IT${grade}`);
  }
  return row[findSegmentIndex(nominalMm, IT_DIM_SEGMENTS)];
}

export interface ToleranceBandResult {
  readonly nominalMm: number;
  readonly symbol: string;
  readonly kind: 'hole' | 'shaft';
  readonly grade: number;
  /** Upper deviation in μm (ES for hole, es for shaft). */
  readonly upperUm: number;
  /** Lower deviation in μm (EI for hole, ei for shaft). */
  readonly lowerUm: number;
  /** Tolerance bandwidth IT in μm. */
  readonly toleranceUm: number;
  /** Upper limit dimension in mm. */
  readonly maxMm: number;
  /** Lower limit dimension in mm. */
  readonly minMm: number;
}

/**
 * Compute upper/lower deviations and limit dimensions per GB/T 1800.1-2009.
 * Example symbols: "H7", "k6", "js6", "f7", "K7".
 */
export function calculateToleranceBand(
  symbol: string,
  nominalMm: number,
): ToleranceBandResult {
  const match = symbol.trim().match(/^([A-Za-z]+)(\d+)$/);
  if (!match) {
    throw new Error(`Invalid tolerance band symbol: "${symbol}"`);
  }
  const code = match[1];
  const grade = Number.parseInt(match[2], 10);
  const itUm = getStandardToleranceUm(grade, nominalMm);
  const isHole = code[0] >= 'A' && code[0] <= 'Z';
  const lowerCode = code.toLowerCase();
  const segIdx = findSegmentIndex(nominalMm, DEV_DIM_SEGMENTS);

  let upperUm: number;
  let lowerUm: number;

  if (lowerCode === 'js') {
    const half = Math.floor(itUm / 2);
    upperUm = half;
    lowerUm = -half;
  } else if (isHole) {
    const shaftDev = SHAFT_FUNDAMENTAL_DEV_UM[lowerCode];
    if (!shaftDev) {
      throw new Error(`Unsupported hole fundamental deviation code: "${code}"`);
    }
    const baseVal = shaftDev[segIdx];
    if (code >= 'A' && code <= 'H') {
      lowerUm = -baseVal;
      upperUm = lowerUm + itUm;
    } else {
      // GB/T 1800.1 rule for K/M/N (<=IT8) and P..ZC (<=IT7): ES = -ei + Delta
      let delta = 0;
      if ((code === 'K' || code === 'M' || code === 'N') && grade <= 8 && grade > 5) {
        delta = itUm - getStandardToleranceUm(grade - 1, nominalMm);
      } else if (code >= 'P' && code <= 'Z' && grade <= 7 && grade > 5) {
        delta = itUm - getStandardToleranceUm(grade - 1, nominalMm);
      }
      const effectiveShaftEi = lowerCode === 'k' && grade >= 8 ? 0 : baseVal;
      upperUm = -effectiveShaftEi + delta;
      lowerUm = upperUm - itUm;
    }
  } else {
    const shaftDev = SHAFT_FUNDAMENTAL_DEV_UM[lowerCode];
    if (!shaftDev) {
      throw new Error(`Unsupported shaft fundamental deviation code: "${code}"`);
    }
    const baseVal = shaftDev[segIdx];
    if (lowerCode >= 'a' && lowerCode <= 'h') {
      upperUm = baseVal;
      lowerUm = upperUm - itUm;
    } else {
      // Per GB/T 1800.1-2009: shaft k has ei=0 for IT>=8 (and IT<=3), +val for IT4..IT7.
      lowerUm = lowerCode === 'k' && grade >= 8 ? 0 : baseVal;
      upperUm = lowerUm + itUm;
    }
  }

  return {
    nominalMm,
    symbol: code + String(grade),
    kind: isHole ? 'hole' : 'shaft',
    grade,
    upperUm: upperUm || 0,
    lowerUm: lowerUm || 0,
    toleranceUm: upperUm - lowerUm,
    maxMm: Number((nominalMm + umToMm(upperUm)).toFixed(6)),
    minMm: Number((nominalMm + umToMm(lowerUm)).toFixed(6)),
  };
}

export type FitCategory = 'clearance' | 'transition' | 'interference';

export interface FitEvaluationResult {
  readonly nominalMm: number;
  readonly hole: ToleranceBandResult;
  readonly shaft: ToleranceBandResult;
  readonly fitCategory: FitCategory;
  readonly fitCategoryZh: string;
  /** Maximum clearance Xmax = ES - ei (μm); negative means minimum interference. */
  readonly xMaxUm: number;
  /** Minimum clearance Xmin = EI - es (μm); negative means maximum interference. */
  readonly xMinUm: number;
  /** Maximum interference Ymax = es - EI (μm). */
  readonly yMaxUm: number;
  /** Minimum interference Ymin = ei - ES (μm). */
  readonly yMinUm: number;
}

/**
 * Evaluate a hole/shaft fit (e.g. "H7", "k6" at 50 mm).
 */
export function evaluateFit(
  nominalMm: number,
  holeSymbol: string,
  shaftSymbol: string,
): FitEvaluationResult {
  const hole = calculateToleranceBand(holeSymbol, nominalMm);
  const shaft = calculateToleranceBand(shaftSymbol, nominalMm);
  if (hole.kind !== 'hole' || shaft.kind !== 'shaft') {
    throw new Error(`Expected hole/shaft symbols, got ${holeSymbol}/${shaftSymbol}`);
  }

  const xMaxUm = hole.upperUm - shaft.lowerUm;
  const xMinUm = hole.lowerUm - shaft.upperUm;
  const yMaxUm = shaft.upperUm - hole.lowerUm;
  const yMinUm = shaft.lowerUm - hole.upperUm;

  let fitCategory: FitCategory;
  let fitCategoryZh: string;
  if (xMinUm >= 0) {
    fitCategory = 'clearance';
    fitCategoryZh = '间隙配合';
  } else if (yMinUm >= 0) {
    fitCategory = 'interference';
    fitCategoryZh = '过盈配合';
  } else {
    fitCategory = 'transition';
    fitCategoryZh = '过渡配合';
  }

  return {
    nominalMm,
    hole,
    shaft,
    fitCategory,
    fitCategoryZh,
    xMaxUm,
    xMinUm,
    yMaxUm,
    yMinUm,
  };
}

export type BearingAccuracyClass = 'P0' | 'P6' | 'P5';

/**
 * Rolling bearing inner ring bore deviation Δdmp (μm) per GB/T 307.1 / ISO 492.
 * Upper deviation ES is always 0 μm (special inward hole-basis system).
 */
export function getBearingBoreTolerance(
  nominalMm: number,
  accuracyClass: BearingAccuracyClass = 'P0',
): ToleranceBandResult {
  const bands: readonly { maxMm: number; P0: number; P6: number; P5: number }[] = [
    { maxMm: 10, P0: -8, P6: -7, P5: -4 },
    { maxMm: 18, P0: -8, P6: -7, P5: -5 },
    { maxMm: 30, P0: -10, P6: -8, P5: -6 },
    { maxMm: 50, P0: -12, P6: -10, P5: -8 },
    { maxMm: 80, P0: -15, P6: -12, P5: -9 },
    { maxMm: 120, P0: -20, P6: -15, P5: -10 },
  ];
  const entry = bands.find((b) => nominalMm <= b.maxMm);
  if (!entry) {
    throw new RangeError(`Bearing bore size ${nominalMm} mm outside supported range (<= 120 mm)`);
  }
  const lowerUm = entry[accuracyClass];
  return {
    nominalMm,
    symbol: `Bearing-${accuracyClass}`,
    kind: 'hole',
    grade: accuracyClass === 'P5' ? 5 : 6,
    upperUm: 0,
    lowerUm,
    toleranceUm: -lowerUm,
    maxMm: nominalMm,
    minMm: Number((nominalMm + umToMm(lowerUm)).toFixed(6)),
  };
}

export interface GaugeCapabilityCheck {
  readonly compatible: boolean;
  readonly ratio: number;
  readonly recommendationZh: string;
}

/**
 * GB/T 3177-2009 / metrology rule of thumb: instrument least count / MPE should
 * ideally be 1/10 to 1/3 of the workpiece tolerance bandwidth T.
 * Using a 0.02 mm vernier caliper to inspect an IT5/IT6 bore (9~16 μm) makes
 * pass/fail inspection unreliable even if a reading looks "close".
 */
export function checkInstrumentCapability(
  instrumentLeastCountMm: number,
  toleranceUm: number,
): GaugeCapabilityCheck {
  const toleranceMm = umToMm(toleranceUm);
  const ratio = instrumentLeastCountMm / Math.max(0.001, toleranceMm);

  if (ratio > 0.5) {
    return {
      compatible: false,
      ratio: Number(ratio.toFixed(2)),
      recommendationZh: `量具分辨力不足：分度值 ${instrumentLeastCountMm} mm 已超过公差带 ${(toleranceUm)} μm 的 50%，违背 GB/T 3177 计量器具选用原则，无法准确判定合格性。`,
    };
  }
  if (ratio > 0.33) {
    return {
      compatible: true,
      ratio: Number(ratio.toFixed(2)),
      recommendationZh: `量具分辨力处于临界区（分度值占公差带 ${(ratio * 100).toFixed(0)}%），建议改用更高精度的千分尺或比较仪以降低误判率。`,
    };
  }
  return {
    compatible: true,
    ratio: Number(ratio.toFixed(2)),
    recommendationZh: `量具分辨力匹配良好（分度值占公差带 ${(ratio * 100).toFixed(0)}% ≤ 33%）。`,
  };
}
