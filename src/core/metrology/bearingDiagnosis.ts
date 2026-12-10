/**
 * Phase 2 Aerospace Bearing Fault Diagnosis, Polar Harmonic Separation & Fit Pairing Kernel.
 *
 * Pure TypeScript domain module (zero React/Three dependencies).
 * Implements:
 * 1) 72-bin Polar DFT harmonic separation (1st eccentricity, 2nd ovality, 3rd trilobe chuck distortion)
 *    plus localized spalling-pit impulse detection.
 * 2) Bearing-shaft fit interference & operating failure simulator (inner-ring creep/fretting vs
 *    excessive hoop preload/spalling per GB/T 307.1 / GB/T 275).
 * 3) Free-trial root-cause & corrective fit evaluator.
 */

import {
  calculateToleranceBand,
  getBearingBoreTolerance,
  type BearingAccuracyClass,
  type ToleranceBandResult,
} from './gbTolerance';
import { positiveModulo } from './vernierMath';

export interface PolarSamplePoint {
  readonly angleRad: number;
  readonly readingMm: number;
}

export type FaultSignatureKind =
  | 'spall_pit'
  | 'wear_or_ovality'
  | 'trilobe_chatter'
  | 'eccentricity_only'
  | 'healthy_nominal';

export interface PolarAnalysisResult {
  readonly sampleCount: number;
  readonly binCount: number;
  readonly coverageRatio: number;
  readonly tirMm: number;
  readonly estimatedFormRontMm: number;
  readonly harmonicsUm: {
    readonly c1EccentricityUm: number;
    readonly c2OvalityUm: number;
    readonly c3TrilobeUm: number;
  };
  readonly maxNegativeSpikeMm: number;
  readonly maxPositiveSpikeMm: number;
  readonly peakDefectAngleDeg: number | null;
  readonly suspectedSignature: FaultSignatureKind;
  readonly signatureSummaryZh: string;
}

const POLAR_BINS = 72; // 5-degree angular bins

/**
 * Analyze a stream of `(angleRad, readingMm)` dial samples into TIR, form RONt
 * (after subtracting 1st harmonic clamping eccentricity), harmonic magnitudes, and
 * sharp localized spall-pit impulses.
 */
export function analyzePolarWaveform(
  samples: readonly PolarSamplePoint[],
): PolarAnalysisResult {
  if (samples.length === 0) {
    return {
      sampleCount: 0,
      binCount: POLAR_BINS,
      coverageRatio: 0,
      tirMm: 0,
      estimatedFormRontMm: 0,
      harmonicsUm: { c1EccentricityUm: 0, c2OvalityUm: 0, c3TrilobeUm: 0 },
      maxNegativeSpikeMm: 0,
      maxPositiveSpikeMm: 0,
      peakDefectAngleDeg: null,
      suspectedSignature: 'healthy_nominal',
      signatureSummaryZh: '尚未采集旋转波形数据，请旋转试件进行 360° 周向扫查。',
    };
  }

  const binSum = new Float64Array(POLAR_BINS);
  const binCount = new Int32Array(POLAR_BINS);
  const twoPi = Math.PI * 2;

  for (const s of samples) {
    const normAng = positiveModulo(s.angleRad, twoPi);
    const bin = Math.round((normAng / twoPi) * POLAR_BINS) % POLAR_BINS;
    binSum[bin] += s.readingMm;
    binCount[bin] += 1;
  }

  let populatedBins = 0;
  let globalMean = 0;
  const binAvg = new Float64Array(POLAR_BINS);
  for (let i = 0; i < POLAR_BINS; i++) {
    if (binCount[i] > 0) {
      binAvg[i] = binSum[i] / binCount[i];
      globalMean += binAvg[i];
      populatedBins++;
    }
  }
  globalMean = populatedBins > 0 ? globalMean / populatedBins : 0;

  // Fill sparse bins linearly / with globalMean for smooth DFT when <100% scanned
  let minRaw = Infinity;
  let maxRaw = -Infinity;
  const centered = new Float64Array(POLAR_BINS);
  for (let i = 0; i < POLAR_BINS; i++) {
    const val = binCount[i] > 0 ? binAvg[i] : globalMean;
    if (binCount[i] > 0) {
      if (val < minRaw) minRaw = val;
      if (val > maxRaw) maxRaw = val;
    }
    centered[i] = val - globalMean;
  }
  const tirMm = Number((maxRaw - minRaw).toFixed(6));

  // DFT coefficients for harmonics k = 1, 2, 3
  const harmonicAmplitudes = [0, 0, 0, 0];
  const cos1 = new Float64Array(POLAR_BINS);
  const sin1 = new Float64Array(POLAR_BINS);

  let a1 = 0;
  let b1 = 0;
  for (let k = 1; k <= 3; k++) {
    let ak = 0;
    let bk = 0;
    for (let i = 0; i < POLAR_BINS; i++) {
      const phi = (k * i * twoPi) / POLAR_BINS;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      if (k === 1) {
        cos1[i] = c;
        sin1[i] = s;
      }
      ak += centered[i] * c;
      bk += centered[i] * s;
    }
    ak = (2 / POLAR_BINS) * ak;
    bk = (2 / POLAR_BINS) * bk;
    harmonicAmplitudes[k] = Math.hypot(ak, bk);
    if (k === 1) {
      a1 = ak;
      b1 = bk;
    }
  }

  // Subtract 1st harmonic eccentricity to isolate form error & localized pits
  let minForm = Infinity;
  let maxForm = -Infinity;
  let maxNegSpike = 0;
  let maxPosSpike = 0;
  let peakBin = -1;
  let peakAbsDelta = 0;

  for (let i = 0; i < POLAR_BINS; i++) {
    if (binCount[i] === 0) continue;
    const eccComponent = a1 * cos1[i] + b1 * sin1[i];
    const formVal = centered[i] - eccComponent;
    if (formVal < minForm) minForm = formVal;
    if (formVal > maxForm) maxForm = formVal;

    // Compare against 2-neighbor circular median/average to spot sharp pit spikes
    const prevIdx = (i - 2 + POLAR_BINS) % POLAR_BINS;
    const nextIdx = (i + 2) % POLAR_BINS;
    const neighborRef =
      binCount[prevIdx] > 0 && binCount[nextIdx] > 0
        ? 0.5 * ((binAvg[prevIdx] - globalMean) + (binAvg[nextIdx] - globalMean))
        : 0;
    const localDiff = centered[i] - neighborRef;
    if (localDiff < maxNegSpike) maxNegSpike = localDiff;
    if (localDiff > maxPosSpike) maxPosSpike = localDiff;
    if (Math.abs(formVal) > peakAbsDelta) {
      peakAbsDelta = Math.abs(formVal);
      peakBin = i;
    }
  }

  const estimatedFormRontMm =
    minForm < maxForm ? Number((maxForm - minForm).toFixed(6)) : 0;
  const c1Um = Number((harmonicAmplitudes[1] * 1000).toFixed(2));
  const c2Um = Number((harmonicAmplitudes[2] * 1000).toFixed(2));
  const c3Um = Number((harmonicAmplitudes[3] * 1000).toFixed(2));
  const coverageRatio = Number((populatedBins / POLAR_BINS).toFixed(3));
  const peakDefectAngleDeg =
    peakBin >= 0 ? Math.round((peakBin / POLAR_BINS) * 360) : null;

  let suspectedSignature: FaultSignatureKind = 'healthy_nominal';
  let signatureSummaryZh = '周向跳动与圆度波形平稳（RONt <= 6 μm），无明显剥落或异常磨损特征。';

  if (Math.abs(maxNegSpike) >= 0.035 || estimatedFormRontMm >= 0.045) {
    suspectedSignature = 'spall_pit';
    signatureSummaryZh = `检测到局部尖锐脉冲跌落（峰值深 ${Math.abs(maxNegSpike * 1000).toFixed(1)} μm @ ~${peakDefectAngleDeg ?? 0}°），呈现典型疲劳剥落坑 (Spalling) 特征。`;
  } else if (c3Um >= 5 && c3Um > c2Um * 1.15) {
    suspectedSignature = 'trilobe_chatter';
    signatureSummaryZh = `3 阶棱圆谐波显著（C3 = ${c3Um} μm），符合三爪夹紧压扁或三棱波纹度特征，两点法千分尺易漏检！`;
  } else if (estimatedFormRontMm >= 0.012 || c2Um >= 4.5) {
    suspectedSignature = 'wear_or_ovality';
    signatureSummaryZh = `去偏心后圆度误差达 ${(estimatedFormRontMm * 1000).toFixed(1)} μm（2 阶椭圆 C2 = ${c2Um} μm），存在微动磨耗或滚道椭圆化趋势。`;
  } else if (c1Um >= 6) {
    suspectedSignature = 'eccentricity_only';
    signatureSummaryZh = `主分量以 1 阶偏心简谐波为主（C1 = ${c1Um} μm），主要源自装夹定心偏移，零件自身形貌尚好。`;
  }

  return {
    sampleCount: samples.length,
    binCount: POLAR_BINS,
    coverageRatio,
    tirMm,
    estimatedFormRontMm,
    harmonicsUm: {
      c1EccentricityUm: c1Um,
      c2OvalityUm: c2Um,
      c3TrilobeUm: c3Um,
    },
    maxNegativeSpikeMm: Number(maxNegSpike.toFixed(6)),
    maxPositiveSpikeMm: Number(maxPosSpike.toFixed(6)),
    peakDefectAngleDeg,
    suspectedSignature,
    signatureSummaryZh,
  };
}

export type BearingLoadCase = 'rotating_inner_heavy' | 'stationary_inner_light';

export interface BearingFitSimulationInput {
  readonly nominalBoreMm: number;
  readonly accuracyClass: BearingAccuracyClass;
  readonly shaftSymbol: string;
  readonly loadCase: BearingLoadCase;
}

export interface BearingFitSimulationResult {
  readonly bearing: ToleranceBandResult;
  readonly shaft: ToleranceBandResult;
  /** Positive = interference (tight), Negative = clearance (loose). */
  readonly minInterferenceUm: number;
  readonly maxInterferenceUm: number;
  /** Approx inner ring hoop expansion reducing radial internal bearing clearance (~0.8x). */
  readonly estimatedClearanceLossUm: number;
  readonly fitVerdict:
    | 'optimal'
    | 'too_loose_creep'
    | 'excessive_interference_spall'
    | 'marginal';
  readonly consequenceZh: string;
  readonly recommendationZh: string;
}

/**
 * Simulate aerospace bearing inner-ring + shaft assembly interference & failure mechanism
 * per GB/T 307.1 / GB/T 275.
 */
export function simulateBearingFitAssembly(
  input: BearingFitSimulationInput,
): BearingFitSimulationResult {
  const bearing = getBearingBoreTolerance(input.nominalBoreMm, input.accuracyClass);
  const shaft = calculateToleranceBand(input.shaftSymbol, input.nominalBoreMm);

  // Bearing inner bore upper ES = 0, lower EI < 0
  // Tightest interference = shaft max (es) - bearing min (EI < 0)
  // Loosest (or clearance if negative) = shaft min (ei) - bearing max (0)
  const maxInterferenceUm = shaft.upperUm - bearing.lowerUm;
  const minInterferenceUm = shaft.lowerUm - bearing.upperUm;
  const avgInterferenceUm = 0.5 * (maxInterferenceUm + minInterferenceUm);
  const estimatedClearanceLossUm = Number(
    (Math.max(0, maxInterferenceUm) * 0.8).toFixed(1),
  );

  let fitVerdict: BearingFitSimulationResult['fitVerdict'] = 'optimal';
  let consequenceZh = '';
  let recommendationZh = '';

  if (input.loadCase === 'rotating_inner_heavy') {
    if (minInterferenceUm < -2) {
      fitVerdict = 'too_loose_creep';
      consequenceZh = `轴径下偏差偏小（最小过盈 ${minInterferenceUm} μm，存在松动间隙）：在航发转子旋转径向重载下将诱发内圈“蠕动打滑 (Creep)”，短期内形成大面积滑动微动磨损带及发热烧伤！`;
      recommendationZh = '旋转重载内圈应选用正过盈或过渡偏紧配合（推荐 Ø50 k6 / m5 配合 P6/P5 级轴承）。';
    } else if (maxInterferenceUm > 35 || avgInterferenceUm > 24) {
      fitVerdict = 'excessive_interference_spall';
      consequenceZh = `过盈量过大（最大过盈 +${maxInterferenceUm} μm，内圈胀大消耗游隙约 ${estimatedClearanceLossUm} μm）：导致滚道工作径向游隙丧失及极高环向拉应力，高速运转后迅速诱发次表面疲劳剥落 (Spalling)！`;
      recommendationZh = '除非选用 C3/C4 大游隙轴承并做温升校核，否则不宜在普通游隙下配用过紧的 n6/p6 轴，建议回调至 k6 或 js6。';
    } else if (minInterferenceUm < 0) {
      fitVerdict = 'marginal';
      consequenceZh = `配合处于临界过渡状态（极限间隙/过盈 ${minInterferenceUm} ~ +${maxInterferenceUm} μm）：轻中载尚可工作，重载剧烈冲击下仍存局部微动滑移风险。`;
      recommendationZh = '建议提升轴公差至 k6 并配 P5/P6 精密轴承以保证稳定微过盈。';
    } else {
      fitVerdict = 'optimal';
      consequenceZh = `配合过盈合理（+${minInterferenceUm} ~ +${maxInterferenceUm} μm，游隙损耗仅 ${estimatedClearanceLossUm} μm）：既能锁止重载内圈防止蠕动磨损，又为高速热膨胀保留了充足径向工作游隙。`;
      recommendationZh = `当前方案（${input.shaftSymbol} 配 ${input.accuracyClass} 级轴承）满足航发转子长寿命可靠性要求。`;
    }
  } else {
    // Stationary inner ring light load: transitional clearance acceptable, tight interference hurts axial float
    if (maxInterferenceUm > 26) {
      fitVerdict = 'excessive_interference_spall';
      consequenceZh = `静载荷内圈却采用过紧过盈（最大过盈 +${maxInterferenceUm} μm）：不仅拆装困难导致滚道压痕，还会阻碍热膨胀游动。`;
      recommendationZh = '内圈固定轻载工况建议采用 h6 或 g6 间隙/小过渡配合。';
    } else {
      fitVerdict = 'optimal';
      consequenceZh = `静载荷内圈配合得当（${minInterferenceUm} ~ +${maxInterferenceUm} μm）：利于轴承在轴颈上平滑游动并便于定期检修拆卸。`;
      recommendationZh = '推荐方案保持合理。';
    }
  }

  return {
    bearing,
    shaft,
    minInterferenceUm,
    maxInterferenceUm,
    estimatedClearanceLossUm,
    fitVerdict,
    consequenceZh,
    recommendationZh,
  };
}

export type StudentFaultDiagnosisChoice =
  | 'fatigue_spalling'
  | 'fretting_wear'
  | 'chuck_distortion_or_eccentricity'
  | 'healthy_nominal';

export interface BearingDiagnosisEvalInput {
  readonly workpieceId: string;
  readonly polarAnalysis: PolarAnalysisResult;
  readonly studentFaultChoice: StudentFaultDiagnosisChoice;
  readonly recommendedShaftSymbol: string;
  readonly recommendedBearingClass: BearingAccuracyClass;
  readonly chuckEccentricityUm: number;
  readonly threeJawOverclampUm: number;
}

export interface BearingDiagnosisEvalResult {
  readonly scoreOutOf100: number;
  readonly isCorrectFault: boolean;
  readonly fitResult: BearingFitSimulationResult;
  readonly diagnosticsZh: readonly string[];
}

/**
 * Evaluate full Phase 2 bearing fault diagnosis + corrective interchangeability pairing decision.
 */
export function evaluateBearingDiagnosisAttempt(
  input: BearingDiagnosisEvalInput,
): BearingDiagnosisEvalResult {
  const diagnosticsZh: string[] = [];
  let score = 100;

  if (input.polarAnalysis.coverageRatio < 0.75) {
    score -= 20;
    diagnosticsZh.push(
      `周向采样覆盖率不足（仅 ${(input.polarAnalysis.coverageRatio * 100).toFixed(0)}%）：未完成至少 75% 的整周回转扫查即下结论，极易遗漏局部剥落缺陷。`,
    );
  }

  if (input.chuckEccentricityUm > 8 || input.threeJawOverclampUm > 6) {
    score -= 15;
    diagnosticsZh.push(
      `工装装夹干扰未排除：当前三爪定心偏心 (${input.chuckEccentricityUm} μm) 或夹紧压扁 (${input.threeJawOverclampUm} μm) 引入了强 1阶/3阶虚假跳动谐波，实操前须先用百分表找正定心并轻扭矩锁紧。`,
    );
  }

  // Ground-truth fault determination based on preset workpiece
  let expectedFault: StudentFaultDiagnosisChoice = 'healthy_nominal';
  if (input.workpieceId === 'bearing_50_faulty_inner') {
    expectedFault = 'fatigue_spalling';
  } else if (input.workpieceId === 'flange_bore_40_H7_stepped') {
    expectedFault = 'fretting_wear';
  } else if (input.workpieceId === 'bearing_50_healthy_inner') {
    expectedFault =
      input.chuckEccentricityUm > 10 || input.threeJawOverclampUm > 8
        ? 'chuck_distortion_or_eccentricity'
        : 'healthy_nominal';
  }

  const isCorrectFault = input.studentFaultChoice === expectedFault;
  if (!isCorrectFault) {
    score -= 35;
    const labels: Record<StudentFaultDiagnosisChoice, string> = {
      fatigue_spalling: '疲劳剥落坑 + 滑动磨损 (Spalling)',
      fretting_wear: '尺寸超差 / 滑动微动磨损',
      chuck_distortion_or_eccentricity: '装夹偏心 / 三爪夹紧压扁变形',
      healthy_nominal: '几何与轮廓合格正常件',
    };
    diagnosticsZh.push(
      `故障溯源判断偏差：试件主缺陷类型应为「${labels[expectedFault]}」，${input.polarAnalysis.signatureSummaryZh}`,
    );
  } else {
    diagnosticsZh.push(`故障定位准确：${input.polarAnalysis.signatureSummaryZh}`);
  }

  const fitResult = simulateBearingFitAssembly({
    nominalBoreMm: input.workpieceId === 'flange_bore_40_H7_stepped' ? 40 : 50,
    accuracyClass: input.recommendedBearingClass,
    shaftSymbol: input.recommendedShaftSymbol,
    loadCase: 'rotating_inner_heavy',
  });

  if (fitResult.fitVerdict === 'too_loose_creep' || fitResult.fitVerdict === 'excessive_interference_spall') {
    score -= 25;
  } else if (fitResult.fitVerdict === 'marginal') {
    score -= 10;
  }
  diagnosticsZh.push(`装配选配仿真 (${input.recommendedShaftSymbol} + ${input.recommendedBearingClass})：${fitResult.consequenceZh}`);

  return {
    scoreOutOf100: Math.max(0, Math.min(100, score)),
    isCorrectFault,
    fitResult,
    diagnosticsZh,
  };
}
