/**
 * Task-Driven College Curriculum Engine (《互换性与测量技术》航空主轴轴承实训主线).
 *
 * Bridges the 4 pedagogical stages into one coherent engineering mission:
 * - Stage 1: Aerospace Engine Spindle Bearing & Interchangeability Design Selection
 * - Stage 2: Incoming Part 3D Metrology Inspection & Conformity QA (Shaft, Bore/Gauge, Roughness)
 * - Stage 3: In-Service Fault Bearing 3D Polar Roundness & Root-Cause Redesign
 * - Stage 4: Final Engineering Deliverable Portfolio & 100-pt Weighted Rubric
 *
 * Pure TypeScript module (zero React / Three.js dependencies) — 100% unit-testable.
 */

import {
  calculateToleranceBand,
  evaluateFit,
  type BearingAccuracyClass,
  type FitEvaluationResult,
  type ToleranceBandResult,
} from './gbTolerance';
import {
  simulateBearingFitAssembly,
  type BearingDiagnosisEvalResult,
  type BearingFitSimulationResult,
} from './bearingDiagnosis';
import type { MeasurementAttemptRecord } from './telemetryBus';

export type TrainingStageId = 'stage1_design' | 'stage2_incoming_qa' | 'stage3_fault_diag' | 'stage4_deliverable';

export type EngineSpindleKind = 'turbofan' | 'turbojet' | 'turboshaft' | 'piston';
export type BearingStructureKind = 'angular_contact' | 'deep_groove' | 'tapered_roller';
export type TorqueKeyKind = 'involute_spline' | 'flat_key';
export type TransmissionGearKind = 'helical_gear' | 'spur_gear';

export interface EngineWorkingCondition {
  readonly id: EngineSpindleKind;
  readonly nameZh: string;
  readonly rpmRangeText: string;
  readonly radialLoadKn: number;
  readonly axialThrustKn: number;
  readonly operatingTempC: number;
  readonly imageUrl: string;
  readonly missionBriefZh: string;
}

export const ENGINE_CONDITIONS: Record<EngineSpindleKind, EngineWorkingCondition> = {
  turbofan: {
    id: 'turbofan',
    nameZh: '民航大涵道比涡扇发动机高压主轴',
    rpmRangeText: '12,000 – 15,000 rpm',
    radialLoadKn: 18.5,
    axialThrustKn: 24.0,
    operatingTempC: 165,
    imageUrl: '/engine-turbofan.svg',
    missionBriefZh:
      '高转速、大轴向气动推力与旋转内圈重载联合作用，要求支承轴承兼具高速极限转速、双向轴向承载刚度及防内圈蠕动过盈配合。',
  },
  turbojet: {
    id: 'turbojet',
    nameZh: '军用超音速涡喷发动机转子主轴',
    rpmRangeText: '15,000 – 20,000 rpm',
    radialLoadKn: 14.0,
    axialThrustKn: 19.5,
    operatingTempC: 185,
    missionBriefZh:
      '超高转速伴随剧烈机动过载，对轴承摩擦发热与高速离心力极其敏感，严禁选用线接触低极限转速轴承或松动间隙配合。',
    imageUrl: '/engine-turbojet.svg',
  },
  turboshaft: {
    id: 'turboshaft',
    nameZh: '重型武装直升机涡轴动力输出主轴',
    rpmRangeText: '9,000 – 14,000 rpm',
    radialLoadKn: 22.0,
    axialThrustKn: 15.0,
    operatingTempC: 140,
    imageUrl: '/engine-turboshaft.svg',
    missionBriefZh:
      '主减速器端输出扭矩极大且伴随旋翼气动交变冲击，轴毂连接须具备高定心精度与多齿均载传扭能力。',
  },
  piston: {
    id: 'piston',
    nameZh: '通航轻型活塞航空发动机曲轴/辅轴',
    rpmRangeText: '2,400 – 5,500 rpm',
    radialLoadKn: 9.5,
    axialThrustKn: 2.2,
    operatingTempC: 95,
    imageUrl: '/engine-piston.svg',
    missionBriefZh:
      '中低转速、以周期性径向爆发载荷为主且轴向推力较小，兼顾制造成本、拆装维护便利性与经济公差等级。',
  },
};

export interface Stage1DesignSelection {
  readonly engineKind: EngineSpindleKind;
  readonly bearingKind: BearingStructureKind;
  readonly bearingClass: BearingAccuracyClass;
  readonly nominalShaftMm: number;
  readonly shaftToleranceSymbol: string;
  readonly housingToleranceSymbol: string;
  readonly keyKind: TorqueKeyKind;
  readonly gearKind: TransmissionGearKind;
  readonly rationaleNote: string;
}

export interface Stage1DesignEvaluation {
  readonly selection: Stage1DesignSelection;
  readonly scoreOutOf100: number;
  readonly blueprintImageUrl: string;
  readonly cadPreviewPartId: string;
  readonly bearingFitSim: BearingFitSimulationResult;
  readonly housingFitEval: FitEvaluationResult;
  readonly findingsZh: readonly {
    readonly aspect: string;
    readonly status: 'pass' | 'warn' | 'error';
    readonly detailZh: string;
  }[];
}

/**
 * Resolve the matching GB/T academic vector reference drawing in `public/`.
 * (Live parametric cross-section blueprints are rendered via `<AssemblyBlueprintSvg />`.)
 */
export function resolveAssemblyBlueprintUrl(sel: Stage1DesignSelection): string {
  if (sel.bearingKind === 'angular_contact') return '/bearing-fit.svg';
  if (sel.bearingKind === 'tapered_roller') return '/bearing-tapered.svg';
  return '/deep-groove-bearing.svg';
}

/**
 * Evaluate Stage 1 interchangeability & bearing-spindle design choices without hard-blocking.
 */
export function evaluateStage1Design(
  sel: Stage1DesignSelection,
): Stage1DesignEvaluation {
  const cond = ENGINE_CONDITIONS[sel.engineKind];
  const findingsZh: { aspect: string; status: 'pass' | 'warn' | 'error'; detailZh: string }[] = [];
  let score = 100;

  const isHighSpeedJet =
    sel.engineKind === 'turbofan' ||
    sel.engineKind === 'turbojet' ||
    sel.engineKind === 'turboshaft';

  // 1. Bearing type vs speed & axial load (including helical gear axial force Fa = Ft * tan(beta))
  const hasSignificantAxialForce =
    cond.axialThrustKn > 10 || sel.gearKind === 'helical_gear';

  if (isHighSpeedJet) {
    if (sel.bearingKind === 'angular_contact') {
      findingsZh.push({
        aspect: '轴承构型匹配',
        status: 'pass',
        detailZh: `角接触球轴承兼具极高极限转速与轴向/径向联合承载能力，适配 ${cond.nameZh} (${cond.rpmRangeText})。`,
      });
    } else if (sel.bearingKind === 'tapered_roller') {
      score -= 22;
      findingsZh.push({
        aspect: '轴承构型匹配',
        status: 'error',
        detailZh: `圆锥滚子轴承为线接触，在 ${cond.rpmRangeText} 高速主轴上会产生剧烈滚子端面滑动发热与保持架离心抱死风险，高速航发主轴宜改选角接触球轴承！`,
      });
    } else {
      score -= hasSignificantAxialForce ? 16 : 8;
      findingsZh.push({
        aspect: '轴承构型匹配',
        status: 'warn',
        detailZh: `深沟球轴承轴向承载裕度有限，面对 ${cond.axialThrustKn} kN 推力${sel.gearKind === 'helical_gear' ? '及斜齿轮附加轴向力 Fa' : ''}易导致接触椭圆截断与早期剥落。`,
      });
    }
  } else {
    // Piston medium-low speed
    if (sel.bearingKind === 'deep_groove' && sel.gearKind === 'helical_gear') {
      score -= 10;
      findingsZh.push({
        aspect: '轴承-齿轮轴向力耦合',
        status: 'warn',
        detailZh: '斜齿轮传动产生附加轴向力 Fa = Ft·tanβ，选用深沟球轴承时须校核轴向当量动载荷，或改配角接触球/圆锥滚子轴承。',
      });
    } else {
      findingsZh.push({
        aspect: '轴承构型匹配',
        status: 'pass',
        detailZh: `所选轴承类型符合中低速 ${cond.nameZh} 的载荷与经济性要求。`,
      });
    }
  }

  // 2. Shaft-Bearing Fit & Accuracy Class (GB/T 307.1 & GB/T 275)
  const bearingFitSim = simulateBearingFitAssembly({
    nominalBoreMm: sel.nominalShaftMm,
    accuracyClass: sel.bearingClass,
    shaftSymbol: sel.shaftToleranceSymbol,
    loadCase: 'rotating_inner_heavy',
  });

  if (bearingFitSim.fitVerdict === 'optimal') {
    findingsZh.push({
      aspect: '轴-轴承内圈公差配合',
      status: 'pass',
      detailZh: `Ø${sel.nominalShaftMm} ${sel.shaftToleranceSymbol} 配 ${sel.bearingClass} 级轴承：${bearingFitSim.consequenceZh}`,
    });
  } else if (bearingFitSim.fitVerdict === 'marginal') {
    score -= 12;
    findingsZh.push({
      aspect: '轴-轴承内圈公差配合',
      status: 'warn',
      detailZh: bearingFitSim.consequenceZh,
    });
  } else {
    score -= 25;
    findingsZh.push({
      aspect: '轴-轴承内圈公差配合',
      status: 'error',
      detailZh: bearingFitSim.consequenceZh,
    });
  }

  if (isHighSpeedJet && sel.bearingClass === 'P0') {
    score -= 12;
    findingsZh.push({
      aspect: '轴承旋转精度等级',
      status: 'warn',
      detailZh: '航空高速主轴支承旋转跳动要求严苛，普通级 P0 易激发转子临界转速共振，建议选用 P5 或 P6 精密级。',
    });
  } else {
    findingsZh.push({
      aspect: '轴承旋转精度等级',
      status: 'pass',
      detailZh: `已选 ${sel.bearingClass} 级公差等级，满足当前转速段跳动控制需求。`,
    });
  }

  // 3. Housing Bore Fit check (Outer ring stationary load -> H7 or JS7 transition/float)
  let housingBand: ToleranceBandResult;
  try {
    housingBand = calculateToleranceBand(sel.housingToleranceSymbol, 62);
  } catch {
    housingBand = calculateToleranceBand('H7', 62);
  }
  const housingFitEval = evaluateFit(62, housingBand.symbol, 'h6');
  if (housingFitEval.fitCategory === 'interference') {
    score -= 10;
    findingsZh.push({
      aspect: '轴承座外圈配合',
      status: 'warn',
      detailZh: `轴承座孔选用 ${sel.housingToleranceSymbol} 偏紧，游动端外圈受热膨胀时无法轴向自由游动，易卡死产生附加热预紧！宜选 H7 或 JS7。`,
    });
  } else {
    findingsZh.push({
      aspect: '轴承座外圈配合',
      status: 'pass',
      detailZh: `轴承座孔选用 ${sel.housingToleranceSymbol} (${housingFitEval.fitCategoryZh})，便于外圈安装及受热轴向微量游动补偿。`,
    });
  }

  // 4. Torque Key / Spline Connection
  if (isHighSpeedJet && sel.keyKind === 'flat_key') {
    score -= 15;
    findingsZh.push({
      aspect: '轴毂传扭连接互换性',
      status: 'error',
      detailZh: '普通平键单侧受压且键槽削弱主轴疲劳强度、高速动平衡对中性差；航空高速大扭矩主轴应采用自动定心的渐开线花键！',
    });
  } else {
    findingsZh.push({
      aspect: '轴毂传扭连接互换性',
      status: 'pass',
      detailZh:
        sel.keyKind === 'involute_spline'
          ? '渐开线花键齿侧自动定心、多齿均载，承载能力为平键的 2–3 倍，契合高可靠传动要求。'
          : '中低速轻载工况采用平键连接结构简单、制造成本可控。',
    });
  }

  const cadPreviewPartId =
    sel.gearKind === 'helical_gear'
      ? 'mvrp_reducer_gear'
      : sel.bearingKind === 'deep_groove'
        ? 'bearing_6202_open_simple'
        : 'bearing_flanged_f6001_simple';

  return {
    selection: sel,
    scoreOutOf100: Math.max(0, Math.min(100, score)),
    blueprintImageUrl: resolveAssemblyBlueprintUrl(sel),
    cadPreviewPartId,
    bearingFitSim,
    housingFitEval,
    findingsZh,
  };
}

export interface Stage2SubtaskStatus {
  readonly id: 'shaft_journal' | 'housing_bore' | 'surface_roughness';
  readonly titleZh: string;
  readonly targetWorkpieceId: string;
  readonly recommendedToolId:
    | 'outside_micrometer_001'
    | 'bore_gauge_001'
    | 'limit_gauge'
    | 'roughness_profilometer';
  readonly requirementZh: string;
  readonly completed: boolean;
  readonly bestScore: number | null;
  readonly latestAttempt: MeasurementAttemptRecord | null;
}

/**
 * Derive Stage 2 Incoming Inspection QA subtask completion directly from recorded 3D attempts.
 */
export function evaluateStage2Progress(
  attempts: readonly MeasurementAttemptRecord[],
): readonly Stage2SubtaskStatus[] {
  const shaftAttempts = attempts.filter((a) => a.workpieceId === 'shaft_30_k6_journal');
  const boreAttempts = attempts.filter((a) => a.workpieceId === 'flange_bore_40_H7_stepped');
  const roughAttempts = attempts.filter((a) => a.toolKind === 'roughness_profilometer');

  const bestOf = (list: readonly MeasurementAttemptRecord[]) =>
    list.length === 0
      ? null
      : Math.max(...list.map((a) => a.scoreOutOf100 ?? 0));

  return [
    {
      id: 'shaft_journal',
      titleZh: '工单 2-1：主轴轴颈精密外径验收 (Ø30 k6)',
      targetWorkpieceId: 'shaft_30_k6_journal',
      recommendedToolId: 'outside_micrometer_001',
      requirementZh:
        '装夹 Ø30 k6 轴颈 → 选用外径千分尺 → 擦拭测面 + 装入 25mm 校对杆对零 → 测得外径并提交合格性评定。',
      completed: shaftAttempts.length > 0,
      bestScore: bestOf(shaftAttempts),
      latestAttempt: shaftAttempts[0] ?? null,
    },
    {
      id: 'housing_bore',
      titleZh: '工单 2-2：轴承座内孔尺寸 / 通止塞规验收 (Ø40 H7)',
      targetWorkpieceId: 'flange_bore_40_H7_stepped',
      recommendedToolId: 'limit_gauge',
      requirementZh:
        '装夹 Ø40 H7 轴承座孔 → 使用光滑极限塞规（试通端 T 与止端 Z）或自定心内径百分表检测，拦截超差报废品！',
      completed: boreAttempts.length > 0,
      bestScore: bestOf(boreAttempts),
      latestAttempt: boreAttempts[0] ?? null,
    },
    {
      id: 'surface_roughness',
      titleZh: '工单 2-3：配合轴段表面粗糙度轮廓验收 (Ra)',
      targetWorkpieceId: 'shaft_28_h9_rough',
      recommendedToolId: 'roughness_profilometer',
      requirementZh:
        '装夹 Ø28 h9 轴段 → 切换触针式表面粗糙度仪 → 按 GB/T 10610 选定取样长度 λc = 2.5 mm → 读取 Ra 并提交。',
      completed: roughAttempts.length > 0,
      bestScore: bestOf(roughAttempts),
      latestAttempt: roughAttempts[0] ?? null,
    },
  ];
}

export interface OverallCurriculumSummary {
  readonly stage1Score: number;
  readonly stage2Score: number;
  readonly stage3Score: number;
  readonly totalWeightedScore: number;
  readonly gradeLabelZh: '优秀 (A)' | '良好 (B)' | '合格 (C)' | '待完善 (D)';
  readonly completedSubtasksCount: number;
  readonly isAllStagesCompleted: boolean;
}

/**
 * Compute overall 100-pt weighted engineering training score across all stages:
 * - Stage 1 Design Selection: 25%
 * - Stage 2 Incoming 3D Metrology QA (3 subtasks): 40%
 * - Stage 3 Fault Bearing Polar Diagnosis & Redesign: 35%
 */
export function computeOverallCurriculumSummary(
  stage1LockedEval: Stage1DesignEvaluation | null,
  stage2Tasks: readonly Stage2SubtaskStatus[],
  stage3Eval: BearingDiagnosisEvalResult | null,
): OverallCurriculumSummary {
  const stage1Score = stage1LockedEval?.scoreOutOf100 ?? 0;

  const s2Scores = stage2Tasks.map((t) => t.bestScore ?? 0);
  const stage2Score = Math.round(
    (s2Scores[0] + s2Scores[1] + s2Scores[2]) / 3,
  );
  const completedSubtasksCount = stage2Tasks.filter((t) => t.completed).length;

  const stage3Score = stage3Eval?.scoreOutOf100 ?? 0;

  const totalWeightedScore = Math.round(
    stage1Score * 0.25 + stage2Score * 0.4 + stage3Score * 0.35,
  );

  let gradeLabelZh: OverallCurriculumSummary['gradeLabelZh'] = '待完善 (D)';
  if (totalWeightedScore >= 88) gradeLabelZh = '优秀 (A)';
  else if (totalWeightedScore >= 75) gradeLabelZh = '良好 (B)';
  else if (totalWeightedScore >= 60) gradeLabelZh = '合格 (C)';

  const isAllStagesCompleted =
    stage1LockedEval !== null &&
    completedSubtasksCount === 3 &&
    stage3Eval !== null;

  return {
    stage1Score,
    stage2Score,
    stage3Score,
    totalWeightedScore,
    gradeLabelZh,
    completedSubtasksCount,
    isAllStagesCompleted,
  };
}
