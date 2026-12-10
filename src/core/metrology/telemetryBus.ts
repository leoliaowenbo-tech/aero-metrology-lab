/**
 * Free-Trial Action Telemetry Bus & Causal Diagnostic Evaluator.
 *
 * Philosophy: NEVER block the student from making mistakes (wrong tool, skipping
 * zero calibration, tilting the caliper, failing to sweep for turning point,
 * leaving the lock screw loose). Instead, record every physical action, let the
 * 3D simulation produce the authentic physical consequence, and provide causal
 * post-hoc diagnostics.
 */

import { create } from 'zustand';
import {
  INSTRUMENT_SPECS,
  simulateMeasurementPhysics,
  type InstrumentKind,
  type MeasureOrientationMode,
  type MeasurementPhysicsOutput,
} from './vernierMath';
import { checkInstrumentCapability } from './gbTolerance';
import type { GaugeForceMode, RoughnessCutoffMm } from './limitGaugeAndRoughness';

export interface TelemetryEvent {
  readonly id: string;
  readonly timestamp: number;
  readonly category: 'tool' | 'calibration' | 'positioning' | 'measurement' | 'decision';
  readonly severity: 'info' | 'warning' | 'error' | 'success';
  readonly summaryZh: string;
  readonly detailZh?: string;
}

export interface MeasurementAttemptRecord {
  readonly id: string;
  readonly timestamp: number;
  readonly workpieceId: string;
  readonly featureId: string;
  readonly toolKind: InstrumentKind;
  readonly mode: MeasureOrientationMode;
  readonly physics: MeasurementPhysicsOutput;
  readonly studentReadingMm: number | null;
  readonly studentVerdict?: 'pass' | 'reject' | null;
  readonly trueConformity: boolean | null;
  readonly toleranceUm?: number;
  readonly diagnosticsZh: readonly string[];
  readonly readingErrorMm: number | null;
  readonly scoreOutOf100: number | null;
}

export interface EvaluateAttemptInput {
  readonly workpieceId: string;
  readonly featureId: string;
  readonly toolKind: InstrumentKind;
  readonly mode: MeasureOrientationMode;
  readonly trueDimensionMm: number;
  readonly zeroErrorMm: number;
  readonly isZeroCalibrated: boolean;
  readonly isSurfaceCleaned?: boolean;
  readonly axialTiltDeg: number;
  readonly lateralOffsetMm: number;
  readonly abbeTiltDeg: number;
  readonly isLockedBeforeRead: boolean;
  readonly unlockedSlipMm?: number;
  readonly studentReadingMm: number | null;
  readonly studentVerdict?: 'pass' | 'reject' | null;
  readonly toleranceMinMm?: number;
  readonly toleranceMaxMm?: number;
  readonly toleranceUm?: number;
}

/**
 * Pure causal evaluation function (zero React dependency, directly testable).
 */
export function evaluateMeasurementTrial(
  input: EvaluateAttemptInput,
): Omit<MeasurementAttemptRecord, 'id' | 'timestamp'> {
  const spec = INSTRUMENT_SPECS[input.toolKind];
  const physics = simulateMeasurementPhysics({
    spec,
    mode: input.mode,
    trueDimensionMm: input.trueDimensionMm,
    zeroErrorMm: input.zeroErrorMm,
    isZeroCalibrated: input.isZeroCalibrated,
    axialTiltDeg: input.axialTiltDeg,
    lateralOffsetMm: input.lateralOffsetMm,
    abbeTiltDeg: input.abbeTiltDeg,
    isLockedBeforeRead: input.isLockedBeforeRead,
    unlockedSlipMm: input.unlockedSlipMm,
  });

  const diagnosticsZh: string[] = [];

  if (physics.outOfRange) {
    diagnosticsZh.push(
      `量程不匹配：被测特征尺寸 ${input.trueDimensionMm.toFixed(3)} mm 超出 ${spec.nameZh} 量程 [${spec.rangeMm[0]}, ${spec.rangeMm[1]}] mm。`,
    );
  }

  if (input.toleranceUm !== undefined) {
    const cap = checkInstrumentCapability(spec.maxPermissibleErrorMm, input.toleranceUm);
    if (!cap.compatible || cap.ratio > 0.33) {
      diagnosticsZh.push(cap.recommendationZh);
    }
  }

  if (!input.isZeroCalibrated && Math.abs(input.zeroErrorMm) > 1e-6) {
    diagnosticsZh.push(
      `未进行零位校准：当前量具存在 ${input.zeroErrorMm > 0 ? '+' : ''}${input.zeroErrorMm.toFixed(3)} mm 零点系统误差，直接带入了本次示值。`,
    );
  }

  if (Math.abs(physics.errorBreakdownMm.cosineTiltErrorMm) >= spec.leastCountMm * 0.5) {
    diagnosticsZh.push(
      `量具未垂直轴线对正（偏斜 ${Math.abs(input.axialTiltDeg).toFixed(1)}°）：引入余弦倾斜误差 +${physics.errorBreakdownMm.cosineTiltErrorMm.toFixed(3)} mm。`,
    );
  }

  if (Math.abs(physics.errorBreakdownMm.chordOffsetErrorMm) >= spec.leastCountMm * 0.5) {
    diagnosticsZh.push(
      `内孔测量未沿径向摆动寻找最大直径拐点（偏心 ${Math.abs(input.lateralOffsetMm).toFixed(2)} mm）：测得弦长偏小 ${physics.errorBreakdownMm.chordOffsetErrorMm.toFixed(3)} mm。`,
    );
  }

  if (!input.isLockedBeforeRead && Math.abs(physics.errorBreakdownMm.unlockSlipErrorMm) > 0) {
    diagnosticsZh.push(
      `取下卡尺前未拧紧紧固螺钉：滑框发生漂移（${physics.errorBreakdownMm.unlockSlipErrorMm > 0 ? '+' : ''}${physics.errorBreakdownMm.unlockSlipErrorMm.toFixed(3)} mm）。`,
    );
  }

  if (input.isSurfaceCleaned === false) {
    diagnosticsZh.push(
      '测量前未清洁测量面与零件基准面：实际车间中油污与切屑微粒会垫高测量基准，建议先擦拭测面。',
    );
  }

  let trueConformity: boolean | null = null;
  let verdictWrong = false;
  if (input.toleranceMinMm !== undefined && input.toleranceMaxMm !== undefined) {
    trueConformity =
      input.trueDimensionMm >= input.toleranceMinMm &&
      input.trueDimensionMm <= input.toleranceMaxMm;
    if (input.studentVerdict) {
      const judgedPass = input.studentVerdict === 'pass';
      if (judgedPass !== trueConformity) {
        verdictWrong = true;
        diagnosticsZh.push(
          `合格性判研有误：按标准极限尺寸 [${input.toleranceMinMm.toFixed(3)}, ${input.toleranceMaxMm.toFixed(3)}] mm，被测特征真值 ${input.trueDimensionMm.toFixed(3)} mm 实际应判为「${trueConformity ? '合格 (Pass)' : '不合格/报废 (Reject)'}」。`,
        );
      }
    }
  }

  let readingErrorMm: number | null = null;
  let scoreOutOf100: number | null = null;

  if (input.studentReadingMm !== null && Number.isFinite(input.studentReadingMm)) {
    readingErrorMm = Number(
      (input.studentReadingMm - physics.decomposition.indicatedMm).toFixed(6),
    );
    const absReadErr = Math.abs(readingErrorMm);
    const absTrueErr = Math.abs(input.studentReadingMm - input.trueDimensionMm);

    if (absReadErr > spec.leastCountMm * 1.1) {
      const unitLabel = input.toolKind === 'roughness_profilometer' ? 'μm' : 'mm';
      diagnosticsZh.push(
        `读数偏差提示：量具当前实际示值为 ${physics.decomposition.indicatedMm.toFixed(3)} ${unitLabel}，你的填报值为 ${input.studentReadingMm.toFixed(3)} ${unitLabel}。`,
      );
    }

    // Scoring: 40 pts tool/calibration/alignment/cleaning, 30 pts scale reading accuracy, 15 pts conformity verdict, 15 pts proximity
    let score = 100;
    if (physics.outOfRange) score -= 30;
    if (input.toleranceUm !== undefined) {
      const cap = checkInstrumentCapability(spec.maxPermissibleErrorMm, input.toleranceUm);
      if (!cap.compatible) score -= 20;
    }
    if (!input.isZeroCalibrated && Math.abs(input.zeroErrorMm) > 1e-6) score -= 15;
    if (input.isSurfaceCleaned === false) score -= 5;
    if (Math.abs(input.axialTiltDeg) > 1.5) score -= Math.min(15, Math.round(Math.abs(input.axialTiltDeg) * 2));
    if (input.mode === 'inside_bore' && Math.abs(input.lateralOffsetMm) > 0.25) score -= 15;
    if (!input.isLockedBeforeRead) score -= 10;
    if (verdictWrong) score -= 15;
    if (absReadErr > spec.leastCountMm * 1.1) {
      score -= Math.min(30, Math.round((absReadErr / spec.leastCountMm) * 4));
    } else if (absTrueErr <= spec.leastCountMm && diagnosticsZh.length === 0) {
      diagnosticsZh.push('规范操作：量具选型、清洁、校零、对正找拐点、读数与合格性判定均符合 GB/T 计量规程。');
    }

    scoreOutOf100 = Math.max(0, Math.min(100, score));
  }

  return {
    workpieceId: input.workpieceId,
    featureId: input.featureId,
    toolKind: input.toolKind,
    mode: input.mode,
    physics,
    studentReadingMm: input.studentReadingMm,
    studentVerdict: input.studentVerdict,
    trueConformity,
    toleranceUm: input.toleranceUm,
    diagnosticsZh,
    readingErrorMm,
    scoreOutOf100,
  };
}

export interface MetrologyWorkbenchState {
  activeTool: InstrumentKind;
  activeWorkpieceId: string;
  /** Simulated uncalibrated instrument zero offset (mm). */
  zeroErrorMm: number;
  /** Whether the student has executed zero calibration for the active tool. */
  isZeroCalibrated: boolean;
  /** Whether workpiece & jaws were cleaned before measurement. */
  isSurfaceCleaned: boolean;
  /** Whether caliper lock screw is tightened. */
  isLockScrewTightened: boolean;
  /** Current axial misalignment angle (deg) from student positioning. */
  axialTiltDeg: number;
  /** Current lateral bore offset (mm). */
  lateralOffsetMm: number;
  /** Axial sampling coordinate along cylinder [0.1, 0.9] for taper check. */
  axialFrac01: number;
  /** Manual jaw opening override (mm), or null when clamped via contact/ratchet. */
  manualJawOpeningMm: number | null;
  /** Phase 2 3-jaw chuck mounting eccentricity (μm) introducing 1st harmonic TIR. */
  chuckEccentricityUm: number;
  /** Phase 2 3-jaw chuck over-tightening clamping distortion (μm) introducing 3rd harmonic trilobe. */
  threeJawOverclampUm: number;
  /** Manual angular indexing angle (deg) when spin is paused, or null. */
  manualAngleDeg: number | null;
  /** Whether the 25.000 mm standard setting rod is placed between micrometer anvils. */
  isSettingRodInserted: boolean;
  /** Active smooth limit gauge end ('go' = T 通规, 'nogo' = Z 止规). */
  activeGaugeEnd: 'go' | 'nogo';
  /** Smooth limit gauge insertion force mode ('gentle' vs 'forced' jamming). */
  gaugeForceMode: GaugeForceMode;
  /** Active stylus roughness cutoff filter length λc (mm). */
  roughnessCutoffMm: RoughnessCutoffMm;
  /** Assessment / Exam lock mode: locks digital readout spoilers off. */
  isExamMode: boolean;
  /** Visual magnification factor for micrometer-scale mesh defects (e.g. 25x). */
  defectVisualGain: number;
  /** Currently focused camera preset. */
  cameraPreset: 'bench' | 'workpiece' | 'scale_closeup' | 'top';
  /** Recorded telemetry events & measurement attempts. */
  events: TelemetryEvent[];
  attempts: MeasurementAttemptRecord[];

  setActiveTool: (tool: InstrumentKind) => void;
  setActiveWorkpiece: (id: string) => void;
  calibrateZero: () => void;
  injectRandomZeroError: (offsetMm: number) => void;
  toggleSurfaceCleaned: () => void;
  toggleLockScrew: () => void;
  setAlignment: (axialTiltDeg: number, lateralOffsetMm: number) => void;
  setAxialFrac: (axialFrac01: number) => void;
  setManualJawOpening: (jawMm: number | null) => void;
  setChuckClamping: (eccentricityUm: number, threeJawOverclampUm: number) => void;
  setManualAngleDeg: (angleDeg: number | null) => void;
  toggleSettingRod: () => void;
  setLimitGaugeControls: (end: 'go' | 'nogo', forceMode: GaugeForceMode) => void;
  setRoughnessCutoff: (cutoffMm: RoughnessCutoffMm) => void;
  toggleExamMode: () => void;
  setDefectVisualGain: (gain: number) => void;
  setCameraPreset: (preset: MetrologyWorkbenchState['cameraPreset']) => void;
  logEvent: (event: Omit<TelemetryEvent, 'id' | 'timestamp'>) => void;
  recordAttempt: (attempt: EvaluateAttemptInput) => MeasurementAttemptRecord;
  resetWorkbench: () => void;
}

let seqCounter = 0;
const nextId = (prefix: string) => `${prefix}-${++seqCounter}`;

export const useMetrologyStore = create<MetrologyWorkbenchState>((set, get) => ({
  activeTool: 'outside_micrometer_001',
  activeWorkpieceId: 'shaft_30_k6_journal',
  zeroErrorMm: 0.02,
  isZeroCalibrated: false,
  isSurfaceCleaned: false,
  isLockScrewTightened: false,
  axialTiltDeg: 0,
  lateralOffsetMm: 0,
  axialFrac01: 0.5,
  manualJawOpeningMm: null,
  chuckEccentricityUm: 0,
  threeJawOverclampUm: 0,
  manualAngleDeg: null,
  isSettingRodInserted: false,
  activeGaugeEnd: 'go',
  gaugeForceMode: 'gentle',
  roughnessCutoffMm: 0.8,
  isExamMode: false,
  defectVisualGain: 35,
  cameraPreset: 'bench',
  events: [
    {
      id: 'init-1',
      timestamp: Date.now(),
      category: 'tool',
      severity: 'info',
      summaryZh: '3D 自由计量实验台就绪',
      detailZh: '当前允许完全自由试错：可直接抓取量具测量，也可先清洁测量面并执行零位校准。',
    },
  ],
  attempts: [],

  setActiveTool: (tool) => {
    const spec = INSTRUMENT_SPECS[tool];
    set((state) => ({
      activeTool: tool,
      isZeroCalibrated: false,
      isLockScrewTightened: false,
      events: [
        {
          id: nextId('evt'),
          timestamp: Date.now(),
          category: 'tool',
          severity: 'info',
          summaryZh: `切换量具为 ${spec.nameZh}`,
          detailZh: `分度值 ${spec.leastCountMm} mm · 零位校准状态已重置，请留意先校零再测。`,
        },
        ...state.events.slice(0, 39),
      ],
    }));
  },

  setActiveWorkpiece: (id) => {
    set((state) => ({
      activeWorkpieceId: id,
      isSurfaceCleaned: false,
      events: [
        {
          id: nextId('evt'),
          timestamp: Date.now(),
          category: 'positioning',
          severity: 'info',
          summaryZh: `装夹新试件：${id}`,
          detailZh: '已放置于基准台面，建议先擦拭被测面再贴合测量。',
        },
        ...state.events.slice(0, 39),
      ],
    }));
  },

  calibrateZero: () => {
    set((state) => {
      const needsRod =
        state.activeTool === 'outside_micrometer_001' && !state.isSettingRodInserted;
      return {
        isZeroCalibrated: true,
        isSettingRodInserted: false,
        events: [
          {
            id: nextId('evt'),
            timestamp: Date.now(),
            category: 'calibration',
            severity: needsRod ? 'warning' : 'success',
            summaryZh: needsRod
              ? `直接调零完成（提示：25–50mm 千分尺规范实操应先装入 25.000mm 标准校对杆核对零线，调零后取下）`
              : `已依托基准面/25mm校对杆完成零位校准（消除 ${state.zeroErrorMm >= 0 ? '+' : ''}${state.zeroErrorMm.toFixed(3)} mm 零偏）`,
          },
          ...state.events.slice(0, 39),
        ],
      };
    });
  },

  injectRandomZeroError: (offsetMm) => {
    set((state) => ({
      zeroErrorMm: offsetMm,
      isZeroCalibrated: false,
      events: [
        {
          id: nextId('evt'),
          timestamp: Date.now(),
          category: 'calibration',
          severity: 'warning',
          summaryZh: `模拟量具零点失调 (${offsetMm >= 0 ? '+' : ''}${offsetMm.toFixed(3)} mm)`,
          detailZh: '若不进行校零直接测量，示值将包含该系统误差。',
        },
        ...state.events.slice(0, 39),
      ],
    }));
  },

  toggleSurfaceCleaned: () => {
    set((state) => {
      const next = !state.isSurfaceCleaned;
      return {
        isSurfaceCleaned: next,
        events: [
          {
            id: nextId('evt'),
            timestamp: Date.now(),
            category: 'positioning',
            severity: next ? 'success' : 'info',
            summaryZh: next ? '已擦拭测量面与零件基准面' : '取消清洁标记',
          },
          ...state.events.slice(0, 39),
        ],
      };
    });
  },

  toggleLockScrew: () => {
    set((state) => {
      const next = !state.isLockScrewTightened;
      return {
        isLockScrewTightened: next,
        events: [
          {
            id: nextId('evt'),
            timestamp: Date.now(),
            category: 'tool',
            severity: 'info',
            summaryZh: next ? '已拧紧卡尺/测微锁紧螺钉' : '已松开锁紧螺钉',
          },
          ...state.events.slice(0, 39),
        ],
      };
    });
  },

  setAlignment: (axialTiltDeg, lateralOffsetMm) => {
    set({ axialTiltDeg, lateralOffsetMm });
  },

  setAxialFrac: (axialFrac01) => {
    set({ axialFrac01: Math.max(0.1, Math.min(0.9, axialFrac01)) });
  },

  setManualJawOpening: (jawMm) => {
    set({ manualJawOpeningMm: jawMm });
  },

  setChuckClamping: (chuckEccentricityUm, threeJawOverclampUm) => {
    set({ chuckEccentricityUm, threeJawOverclampUm });
  },

  setManualAngleDeg: (manualAngleDeg) => {
    set({ manualAngleDeg });
  },

  toggleSettingRod: () => {
    set((state) => {
      const next = !state.isSettingRodInserted;
      return {
        isSettingRodInserted: next,
        events: [
          {
            id: nextId('evt'),
            timestamp: Date.now(),
            category: 'calibration',
            severity: 'info',
            summaryZh: next
              ? '已将 25.000 mm 标准校对量杆放入千分尺砧座间（请核对零线并点击校零）'
              : '已取下 25.000 mm 标准校对量杆，恢复工件测量工位',
          },
          ...state.events.slice(0, 39),
        ],
      };
    });
  },

  setLimitGaugeControls: (activeGaugeEnd, gaugeForceMode) => {
    set({ activeGaugeEnd, gaugeForceMode });
  },

  setRoughnessCutoff: (roughnessCutoffMm) => {
    set({ roughnessCutoffMm });
  },

  toggleExamMode: () => {
    set((state) => {
      const next = !state.isExamMode;
      return {
        isExamMode: next,
        events: [
          {
            id: nextId('evt'),
            timestamp: Date.now(),
            category: 'decision',
            severity: next ? 'warning' : 'info',
            summaryZh: next
              ? '已进入「盲测考核模式」：实时数字示值已强制锁定隐藏，请通过 3D 刻度微距自主读数'
              : '已退出考核模式，恢复教学辅助模式',
          },
          ...state.events.slice(0, 39),
        ],
      };
    });
  },

  setDefectVisualGain: (gain) => {
    set({ defectVisualGain: gain });
  },

  setCameraPreset: (preset) => {
    set({ cameraPreset: preset });
  },

  logEvent: (event) => {
    set((state) => ({
      events: [
        { ...event, id: nextId('evt'), timestamp: Date.now() },
        ...state.events.slice(0, 39),
      ],
    }));
  },

  recordAttempt: (attemptInput) => {
    const evaluated = evaluateMeasurementTrial(attemptInput);
    const record: MeasurementAttemptRecord = {
      ...evaluated,
      id: nextId('attempt'),
      timestamp: Date.now(),
    };
    set((state) => ({
      attempts: [record, ...state.attempts.slice(0, 19)],
      events: [
        {
          id: nextId('evt'),
          timestamp: Date.now(),
          category: 'measurement',
          severity:
            record.diagnosticsZh.some((d) => d.includes('有误') || d.includes('未') || d.includes('不足'))
              ? 'warning'
              : 'success',
          summaryZh: `提交测量记录：读数 ${attemptInput.studentReadingMm?.toFixed(3) ?? '--'} mm（得分 ${record.scoreOutOf100 ?? '--'}）`,
          detailZh: record.diagnosticsZh[0],
        },
        ...state.events.slice(0, 39),
      ],
    }));
    return record;
  },

  resetWorkbench: () => {
    const s = get();
    set({
      isZeroCalibrated: false,
      isSurfaceCleaned: false,
      isLockScrewTightened: false,
      axialTiltDeg: 0,
      lateralOffsetMm: 0,
      axialFrac01: 0.5,
      manualJawOpeningMm: null,
      chuckEccentricityUm: 0,
      threeJawOverclampUm: 0,
      manualAngleDeg: null,
      isSettingRodInserted: false,
      activeGaugeEnd: 'go',
      gaugeForceMode: 'gentle',
      attempts: [],
      events: [
        {
          id: nextId('evt'),
          timestamp: Date.now(),
          category: 'tool',
          severity: 'info',
          summaryZh: `重置实验台（当前试件 ${s.activeWorkpieceId}）`,
        },
      ],
    });
  },
}));
