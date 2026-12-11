/**
 * Stage 2 Interactive Bearing Fault Test Rig Vibration & FFT Cursor Physics Kernel.
 *
 * Pure TypeScript module (100% unit-testable, zero React/Three.js deps):
 * - Models physical IEPE accelerometer placement attenuation & SNR:
 *   'pedestal_top' (1.0x, high SNR) vs 'pedestal_side' (0.56x) vs 'bed_remote' (0.14x, noise-buried)
 * - Generates deterministic 250-bin (1 Hz..250 Hz) FFT envelope demodulation spectra
 *   synced to 6205 bearing geometry & live VFD shaft RPM
 * - Evaluates student's hands-on cursor peak pick (f_cursor / fr order ratio) and fault component verdict.
 */

import {
  computeBearingFaultFrequencies,
  type Task2FaultKind,
} from './dualTaskCurriculum';

export type BearingFaultSite = 'outer' | 'inner' | 'ball' | 'cage';

export type SensorMountLocation =
  | 'unmounted'
  | 'pedestal_top'
  | 'pedestal_side'
  | 'bed_remote';

export interface SensorMountSpec {
  readonly id: SensorMountLocation;
  readonly labelZh: string;
  readonly attenuation: number;
  readonly noiseFloorG: number;
  readonly qualityNoteZh: string;
}

export const SENSOR_MOUNT_SPECS: Record<SensorMountLocation, SensorMountSpec> = {
  unmounted: {
    id: 'unmounted',
    labelZh: '未安装（置于工作台）',
    attenuation: 0,
    noiseFloorG: 0.01,
    qualityNoteZh: '传感器尚未固定至试验台测点，无有效振动拾取。',
  },
  pedestal_top: {
    id: 'pedestal_top',
    labelZh: '轴承座正上方载荷区（M6 螺柱直连）',
    attenuation: 1.0,
    noiseFloorG: 0.04,
    qualityNoteZh: '传递路径最短、刚性耦合最佳，故障冲击信噪比最高（推荐测点）。',
  },
  pedestal_side: {
    id: 'pedestal_side',
    labelZh: '轴承座水平剖分耳板侧面',
    attenuation: 0.56,
    noiseFloorG: 0.07,
    qualityNoteZh: '偏离主径向载荷方向，冲击幅值衰减约 44%，高阶倍频较弱。',
  },
  bed_remote: {
    id: 'bed_remote',
    labelZh: '远端铸铁 T 型槽床身底座',
    attenuation: 0.14,
    noiseFloorG: 0.14,
    qualityNoteZh: '经多道螺栓结合面衰减高达 86%，故障特征峰几乎被宽频噪声淹没！',
  },
};

export interface EnvelopeSpectrumBin {
  readonly freqHz: number;
  readonly amplitudeG: number;
}

export interface EnvelopeSpectrumResult {
  readonly bins: readonly EnvelopeSpectrumBin[];
  readonly peakFreqHz: number;
  readonly peakAmplitudeG: number;
  readonly snrDb: number;
  readonly shaftFreqHz: number;
  readonly trueTargetFreqHz: number;
  readonly trueOrderRatio: number;
}

export interface SpectrumCursorDiagnosisResult {
  readonly passed: boolean;
  readonly scoreOutOf100: number;
  readonly cursorHz: number;
  readonly measuredOrderRatio: number;
  readonly expectedFreqHz: number;
  readonly expectedOrderRatio: number;
  readonly freqErrorHz: number;
  readonly headlineZh: string;
  readonly feedbackZh: readonly string[];
}

/** Deterministic pseudo-noise in [0, 1] for reproducible FFT spectrum rendering & testing. */
function detNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generate a 250-bin (1..250 Hz) envelope demodulation FFT spectrum for the 6205 test rig.
 */
export function generateEnvelopeSpectrum(params: {
  rpm: number;
  faultKind: Task2FaultKind;
  trueFaultSite: BearingFaultSite;
  sensorMount: SensorMountLocation;
  bncConnected: boolean;
}): EnvelopeSpectrumResult {
  const freq = computeBearingFaultFrequencies(
    params.rpm,
    params.faultKind,
    params.trueFaultSite === 'inner' ? 'inner' : 'outer',
  );
  const spec = SENSOR_MOUNT_SPECS[params.sensorMount];

  const trueTargetFreqHz =
    params.trueFaultSite === 'outer'
      ? freq.bpfoHz
      : params.trueFaultSite === 'inner'
        ? freq.bpfiHz
        : params.trueFaultSite === 'ball'
          ? freq.twoBsfHz
          : freq.ftfHz;

  const trueOrderRatio = Number((trueTargetFreqHz / Math.max(0.1, freq.shaftFreqHz)).toFixed(2));

  if (!params.bncConnected || params.sensorMount === 'unmounted') {
    const emptyBins = Array.from({ length: 250 }, (_, i) => ({
      freqHz: i + 1,
      amplitudeG: 0.005,
    }));
    return {
      bins: emptyBins,
      peakFreqHz: 0,
      peakAmplitudeG: 0.005,
      snrDb: 0,
      shaftFreqHz: freq.shaftFreqHz,
      trueTargetFreqHz,
      trueOrderRatio,
    };
  }

  const bins: EnvelopeSpectrumBin[] = [];
  let peakFreqHz = 1;
  let peakAmplitudeG = 0;

  for (let f = 1; f <= 250; f++) {
    // Baseline deterministic noise floor
    let amp = spec.noiseFloorG * (0.45 + 0.55 * detNoise(f * 3.1 + params.rpm * 0.07));

    // Shaft 1x & 2x unbalance/misalignment peaks
    const d1x = Math.abs(f - freq.shaftFreqHz);
    if (d1x < 2.2) amp += 0.22 * spec.attenuation * Math.exp(-(d1x * d1x) / 1.2);

    // True bearing fault 1x, 2x, 3x harmonics
    for (const h of [1, 2, 3]) {
      const fH = trueTargetFreqHz * h;
      const dist = Math.abs(f - fH);
      if (dist < 3.0) {
        const basePeak = h === 1 ? 0.96 : h === 2 ? 0.58 : 0.30;
        amp += basePeak * spec.attenuation * Math.exp(-(dist * dist) / 1.1);
      }
    }

    // Inner-ring modulation sidebands (BPFI +/- fr)
    if (params.trueFaultSite === 'inner') {
      for (const sb of [trueTargetFreqHz - freq.shaftFreqHz, trueTargetFreqHz + freq.shaftFreqHz]) {
        const dSb = Math.abs(f - sb);
        if (dSb < 2.0) amp += 0.32 * spec.attenuation * Math.exp(-(dSb * dSb) / 0.9);
      }
    }

    const rounded = Number(Math.min(1.25, amp).toFixed(3));
    bins.push({ freqHz: f, amplitudeG: rounded });
    if (rounded > peakAmplitudeG) {
      peakAmplitudeG = rounded;
      peakFreqHz = f;
    }
  }

  const snrRatio = peakAmplitudeG / Math.max(0.01, spec.noiseFloorG);
  const snrDb = Number(Math.max(0, 20 * Math.log10(snrRatio)).toFixed(1));

  return {
    bins,
    peakFreqHz,
    peakAmplitudeG,
    snrDb,
    shaftFreqHz: freq.shaftFreqHz,
    trueTargetFreqHz,
    trueOrderRatio,
  };
}

/**
 * Evaluate the student's hands-on sensor setup + FFT cursor pick + fault site verdict.
 */
export function evaluateSpectrumCursorDiagnosis(params: {
  rpm: number;
  faultKind: Task2FaultKind;
  trueFaultSite: BearingFaultSite;
  sensorMount: SensorMountLocation;
  bncConnected: boolean;
  cursorHz: number;
  studentFaultSite: BearingFaultSite;
}): SpectrumCursorDiagnosisResult {
  const specResult = generateEnvelopeSpectrum(params);
  const feedbackZh: string[] = [];
  let score = 100;

  if (!params.bncConnected) {
    return {
      passed: false,
      scoreOutOf100: 0,
      cursorHz: params.cursorHz,
      measuredOrderRatio: 0,
      expectedFreqHz: specResult.trueTargetFreqHz,
      expectedOrderRatio: specResult.trueOrderRatio,
      freqErrorHz: specResult.trueTargetFreqHz,
      headlineZh: '采集回路未接通：请先将 BNC 同轴电缆插接至数采仪 CH1 通道！',
      feedbackZh: ['传感器信号未接入数据采集仪，当前包络频谱为空信号。'],
    };
  }

  if (params.sensorMount === 'unmounted') {
    return {
      passed: false,
      scoreOutOf100: 0,
      cursorHz: params.cursorHz,
      measuredOrderRatio: 0,
      expectedFreqHz: specResult.trueTargetFreqHz,
      expectedOrderRatio: specResult.trueOrderRatio,
      freqErrorHz: specResult.trueTargetFreqHz,
      headlineZh: '未安装传感器：请先将 IEPE 加速度传感器固定到试验轴承座测点！',
      feedbackZh: ['传感器仍停留在工作台上，未拾取轴承座振动加速度信号。'],
    };
  }

  if (params.sensorMount === 'bed_remote') {
    score -= 35;
    feedbackZh.push(
      `测点选择不当：传感器装在远端铸铁床身导致传递路径衰减 86%（SNR 仅 ${specResult.snrDb} dB），请移至「轴承座正上方载荷区」。`,
    );
  } else if (params.sensorMount === 'pedestal_side') {
    score -= 10;
    feedbackZh.push(
      `测点偏离主载荷区（SNR ${specResult.snrDb} dB），建议改装至轴承座正上方以获取最高冲击幅值。`,
    );
  } else {
    feedbackZh.push(`测点选择优良：轴承座正上方刚性直连，包络解调信噪比高达 ${specResult.snrDb} dB。`);
  }

  const freqErrorHz = Number(Math.abs(params.cursorHz - specResult.trueTargetFreqHz).toFixed(1));
  const measuredOrderRatio = Number((params.cursorHz / Math.max(0.1, specResult.shaftFreqHz)).toFixed(2));

  if (freqErrorHz <= 2.5) {
    feedbackZh.push(
      `频谱游标抓峰精准：标定峰值 ${params.cursorHz.toFixed(1)} Hz（阶次比 ${measuredOrderRatio}×fr，与理论值 ${specResult.trueTargetFreqHz.toFixed(1)} Hz 偏差仅 ${freqErrorHz} Hz）。`,
    );
  } else {
    score -= 35;
    feedbackZh.push(
      `游标未对准主导故障特征峰：您标定在 ${params.cursorHz.toFixed(1)} Hz（${measuredOrderRatio}×fr），实际 1× 故障主峰位于 ${specResult.trueTargetFreqHz.toFixed(1)} Hz（${specResult.trueOrderRatio}×fr）。`,
    );
  }

  const isSiteCorrect = params.studentFaultSite === params.trueFaultSite;
  if (isSiteCorrect) {
    feedbackZh.push(
      `故障部位判别正确：阶次比 ${measuredOrderRatio}×fr 与 6205 外圈故障系数 3.59×fr 严格吻合，锁定为外圈滚道剥落故障（BPFO）。`,
    );
  } else {
    score -= 35;
    feedbackZh.push(
      `故障部位误判：请对照 6205 理论阶次比（FTF=0.40×、BPFO=3.59×、2×BSF=4.71×、BPFI=5.41×），根据实测比值 ${measuredOrderRatio}×fr 重新判定。`,
    );
  }

  const finalScore = Math.max(0, score);
  const passed = finalScore >= 80 && isSiteCorrect && freqErrorHz <= 2.5;

  return {
    passed,
    scoreOutOf100: finalScore,
    cursorHz: params.cursorHz,
    measuredOrderRatio,
    expectedFreqHz: specResult.trueTargetFreqHz,
    expectedOrderRatio: specResult.trueOrderRatio,
    freqErrorHz,
    headlineZh: passed
      ? `频谱抓峰诊断通过！（${finalScore} 分 · 阶次比 ${measuredOrderRatio}×fr 锁定 BPFO 外圈故障）`
      : `诊断未达标（${finalScore} 分），请按下方提示调整测点或重新标定主峰`,
    feedbackZh,
  };
}
