/**
 * Stage 1 Interactive Hands-On Assembly & 12,000 rpm Test Bench Physics Kernel.
 *
 * Grounded in real mechanical engineering standards:
 * - SKF Induction Heating Guidelines: optimal 95–115 °C (standard 110 °C), max safe 120 °C
 *   (exceeding 120 °C risks martensite tempering & hardness loss in GCr15 bearing steel).
 * - DIN 5406 (MB6 Lockwasher) + DIN 981 / GB/T 812 (KM6 4-Slot Locknut).
 * - Monotonic Stepped-Shaft Single-End Front Coaxial Assembly Sequence (+Z -> -Z):
 *   1. Torque Key (optional for free-trial slip test) -> 2. Driven Gear (rear journal z=-26)
 *   -> 3. Main Bearing (heated if interference, front journal z=0) -> 4. MB6 Washer (z=+10.35)
 *   -> 5. KM6 Locknut (helical screwing onto M30x1.5 at z=+15.0).
 * - Hidden 2-stage physical motion path (staging -> front coaxial entry [0,0,+68] -> axial insertion)
 *   for natural 3D mouse dragging with magnetic auto-snap.
 */

import type { Stage1DesignEvaluation } from './curriculumMission';

export const STEEL_CTE_PER_C = 11.5e-6; // GCr15 bearing steel linear CTE
export const AMBIENT_TEMP_C = 20;
export const SKF_MAX_SAFE_TEMP_C = 120;

export type AssemblyPartId = 'torqueKey' | 'gear' | 'bearing' | 'mb6' | 'km6';

export interface AssemblyWorkbenchState {
  readonly bearingTempC: number;
  readonly bearingOverheated: boolean;
  readonly bearingInstalled: boolean;
  readonly mb6Installed: boolean;
  readonly km6Installed: boolean;
  readonly km6TorqueNm: number; // target >= 25 N·m
  readonly torqueKeyInstalled: boolean;
  readonly gearInstalled: boolean;
}

export const INITIAL_ASSEMBLY_STATE: AssemblyWorkbenchState = {
  bearingTempC: AMBIENT_TEMP_C,
  bearingOverheated: false,
  bearingInstalled: false,
  mb6Installed: false,
  km6Installed: false,
  km6TorqueNm: 0,
  torqueKeyInstalled: false,
  gearInstalled: false,
};

export interface PartStagingSpec {
  readonly id: AssemblyPartId;
  readonly nameZh: string;
  readonly stagingPos: readonly [number, number, number];
  readonly stagingRotY: number;
  /** Front coaxial entry point directly in front of the shaft nose (+Z). */
  readonly frontEntryPos: readonly [number, number, number];
  /** Final seated position on the stepped shaft. */
  readonly seatedPos: readonly [number, number, number];
  /** Whether the part rotates helically during final coaxial insertion (KM6 locknut). */
  readonly helicalScrew?: boolean;
}

export const ASSEMBLY_PART_PATHS: Record<AssemblyPartId, PartStagingSpec> = {
  torqueKey: {
    id: 'torqueKey',
    nameZh: '传扭平键 / 花键定心块',
    stagingPos: [76, -24, 34],
    stagingRotY: 0,
    frontEntryPos: [0, 26, 62],
    seatedPos: [0, 15.6, -26],
  },
  gear: {
    id: 'gear',
    nameZh: '传动齿轮 (z=26)',
    stagingPos: [82, 8, -10],
    stagingRotY: 0,
    frontEntryPos: [0, 0, 68],
    seatedPos: [0, 0, -26],
  },
  bearing: {
    id: 'bearing',
    nameZh: '主支承滚动轴承',
    stagingPos: [-84, -2, 0],
    stagingRotY: Math.PI / 2,
    frontEntryPos: [0, 0, 68],
    seatedPos: [0, 0, 0],
  },
  mb6: {
    id: 'mb6',
    nameZh: 'MB6 止动垫圈 (DIN 5406)',
    stagingPos: [78, -22, 16],
    stagingRotY: 0,
    frontEntryPos: [0, 0, 66],
    seatedPos: [0, 0, 0], // baked at z=+10.35 inside occt_stepped_shaft_km6.glb
  },
  km6: {
    id: 'km6',
    nameZh: 'KM6 四槽锁紧圆螺母 (DIN 981)',
    stagingPos: [78, -22, -14],
    stagingRotY: 0,
    frontEntryPos: [0, 0, 66],
    seatedPos: [0, 0, 0], // baked at z=+15.0 inside occt_stepped_shaft_km6.glb
    helicalScrew: true,
  },
};

export interface HiddenPathPose {
  readonly pos: readonly [number, number, number];
  readonly rotY: number;
  readonly rotZ: number;
  /** True once part has reached the front coaxial insertion rail (t >= 0.48). */
  readonly isCoaxialPhase: boolean;
}

/**
 * Evaluate the hidden 2-stage front-coaxial physical motion path for t in [0, 1]:
 * - Stage 1 (t in [0, 0.48]): Smooth arc lift from staging tray/heater to front coaxial entry [0,0,+68],
 *   rotating smoothly to coaxial alignment (rotY -> 0). Never passes through the shaft side!
 * - Stage 2 (t in [0.48, 1.0]): Pure dead-ahead coaxial straight-line insertion from +Z onto the shaft.
 */
export function evaluateHiddenAssemblyPath(
  partId: AssemblyPartId,
  tRaw: number,
): HiddenPathPose {
  const t = Math.max(0, Math.min(1, tRaw));
  const spec = ASSEMBLY_PART_PATHS[partId];
  const split = 0.48;

  if (t <= split) {
    const u = t / split;
    const smooth = u * u * (3 - 2 * u);
    // Arc lift above bench so parts never clip through V-blocks or shaft side
    const arcLiftY = Math.sin(u * Math.PI) * 20;
    const x = spec.stagingPos[0] + (spec.frontEntryPos[0] - spec.stagingPos[0]) * smooth;
    const y = spec.stagingPos[1] + (spec.frontEntryPos[1] - spec.stagingPos[1]) * smooth + arcLiftY;
    const z = spec.stagingPos[2] + (spec.frontEntryPos[2] - spec.stagingPos[2]) * smooth;
    const rotY = spec.stagingRotY * (1 - smooth);
    return { pos: [x, y, z], rotY, rotZ: 0, isCoaxialPhase: false };
  }

  const v = (t - split) / (1 - split);
  const x = spec.frontEntryPos[0] + (spec.seatedPos[0] - spec.frontEntryPos[0]) * v;
  const y = spec.frontEntryPos[1] + (spec.seatedPos[1] - spec.frontEntryPos[1]) * v;
  const z = spec.frontEntryPos[2] + (spec.seatedPos[2] - spec.frontEntryPos[2]) * v;
  const rotZ = spec.helicalScrew && v > 0.55 ? ((v - 0.55) / 0.45) * Math.PI * 3.0 : 0;

  return { pos: [x, y, z], rotY: 0, rotZ, isCoaxialPhase: true };
}

/**
 * Project a 3D dragged world point (in bench local space) onto the part's hidden path,
 * returning the closest progress parameter t in [0, 1] for smooth magnetic auto-snap.
 */
export function projectPointOntoHiddenPath(
  partId: AssemblyPartId,
  point: readonly [number, number, number],
  samples = 40,
): number {
  let bestT = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pose = evaluateHiddenAssemblyPath(partId, t);
    const dx = pose.pos[0] - point[0];
    const dy = pose.pos[1] - point[1];
    const dz = pose.pos[2] - point[2];
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestT = t;
    }
  }
  return bestT;
}

export interface BearingMountCheckResult {
  readonly allowed: boolean;
  readonly thermalExpansionUm: number;
  readonly effectiveClearanceUm: number;
  readonly reasonZh: string;
}

export interface PartOrderCheckResult {
  readonly allowed: boolean;
  readonly reasonZh: string;
}

/**
 * Enforce realistic single-end front-to-back coaxial assembly order:
 * 1. Gear (and optional Torque Key) MUST be installed before Bearing (so gear can pass front journal!).
 * 2. Bearing MUST be installed before MB6 Lockwasher.
 * 3. MB6 Lockwasher MUST be installed before KM6 Locknut.
 */
export function checkSequentialMountOrder(
  partId: AssemblyPartId,
  state: AssemblyWorkbenchState,
): PartOrderCheckResult {
  if (partId === 'torqueKey') {
    if (state.gearInstalled) {
      return {
        allowed: false,
        reasonZh: '传动齿轮已先装入遮挡了后段键槽，请先点击「拆解复位」再先装传扭键！',
      };
    }
    return { allowed: true, reasonZh: '传扭键已从正前方滑入后段键槽就位。' };
  }
  if (partId === 'gear') {
    if (state.bearingInstalled) {
      return {
        allowed: false,
        reasonZh: '主轴承已占据前段轴颈，传动齿轮无法从正前方越过轴承！请先拆解并先装后段齿轮。',
      };
    }
    return {
      allowed: true,
      reasonZh: state.torqueKeyInstalled
        ? '传动齿轮已从正前方同轴推入，经 Ø30 轴颈顺畅越过并贴紧后定位轴肩！'
        : '传动齿轮已从正前方同轴推入（注意：您尚未装入传扭键，试车时可能发生轮毂打滑！）。',
    };
  }
  if (partId === 'bearing') {
    if (!state.gearInstalled) {
      return {
        allowed: false,
        reasonZh: '单端顺序装配受阻：必须先从正前方装入后段「传动齿轮」，否则主轴承就位后齿轮无法越过！',
      };
    }
    return { allowed: true, reasonZh: '满足单端顺序装配规范，允许热装主轴承。' };
  }
  if (partId === 'mb6') {
    if (!state.bearingInstalled) {
      return {
        allowed: false,
        reasonZh: '请先将主轴承热装至 Ø30 轴颈定位轴肩，再从正前方套入 MB6 止动垫圈！',
      };
    }
    return {
      allowed: true,
      reasonZh: 'MB6 止动垫圈已从正前方同轴套入，内舌准确卡入轴端键槽并贴紧轴承内圈端面。',
    };
  }
  if (partId === 'km6') {
    if (!state.mb6Installed) {
      return {
        allowed: false,
        reasonZh: '规范提示（DIN 5406）：必须先套入 MB6 止动垫圈，再从正前方旋入 KM6 锁紧圆螺母！',
      };
    }
    return {
      allowed: true,
      reasonZh: 'KM6 四槽锁紧圆螺母已从正前方旋入 M30×1.5 螺纹，请用右侧月牙扳手继续拧紧至 ≥ 25 N·m！',
    };
  }
  return { allowed: true, reasonZh: '装配就位。' };
}

export type TestBenchFaultCode =
  | 'PASS'
  | 'INCOMPLETE_ASSEMBLY'
  | 'GEAR_SLIP_NO_TORQUE'
  | 'AXIAL_WALKOUT'
  | 'INNER_RING_CREEP'
  | 'THERMAL_SEIZURE'
  | 'EXCESSIVE_INTERFERENCE_LOCK'
  | 'BEARING_OVERHEAT_TEMPERED';

export interface TestBenchRunResult {
  readonly passed: boolean;
  readonly faultCode: TestBenchFaultCode;
  readonly targetRpm: number;
  readonly steadyTempC: number;
  readonly vibrationMmS: number;
  readonly axialShiftMm: number;
  readonly headlineZh: string;
  readonly physicalCauseZh: string;
  readonly remediationStepIndex: number | null;
}

export function computeBearingThermalExpansionUm(
  nominalBoreMm: number,
  tempC: number,
): number {
  const deltaT = Math.max(0, tempC - AMBIENT_TEMP_C);
  return Number((nominalBoreMm * STEEL_CTE_PER_C * deltaT * 1000).toFixed(2));
}

export function checkBearingMountAttempt(
  evaluation: Stage1DesignEvaluation,
  bearingTempC: number,
): BearingMountCheckResult {
  const dMm = evaluation.selection.nominalShaftMm;
  const maxInterf = evaluation.bearingFitSim.maxInterferenceUm;
  const expansionUm = computeBearingThermalExpansionUm(dMm, bearingTempC);

  if (maxInterf <= 2) {
    return {
      allowed: true,
      thermalExpansionUm: expansionUm,
      effectiveClearanceUm: Number((expansionUm - maxInterf).toFixed(1)),
      reasonZh:
        maxInterf < 0
          ? `当前为间隙配合（松动间隙 ${Math.abs(maxInterf).toFixed(1)} μm），常温从正前方直接滑入轴颈（注意：试车时旋转内圈可能发生打滑蠕动）。`
          : `当前为轻过渡配合，已从正前方顺利滑入轴颈并贴紧定位轴肩。`,
    };
  }

  const requiredExpansion = maxInterf + 4;
  const effClearance = Number((expansionUm - maxInterf).toFixed(1));

  if (expansionUm < requiredExpansion) {
    const neededTemp = Math.ceil(
      AMBIENT_TEMP_C + requiredExpansion / (dMm * STEEL_CTE_PER_C * 1000),
    );
    return {
      allowed: false,
      thermalExpansionUm: expansionUm,
      effectiveClearanceUm: effClearance,
      reasonZh: `常温过盈干涉受阻！当前最大过盈 +${maxInterf.toFixed(1)} μm，热膨胀仅 +${expansionUm.toFixed(1)} μm。请先用电磁感应加热器将轴承加热至 ${Math.min(115, neededTemp)}–115 °C（严禁超过 SKF 120 °C 红线）后再从正前方拖入！`,
    };
  }

  if (bearingTempC > SKF_MAX_SAFE_TEMP_C) {
    return {
      allowed: true,
      thermalExpansionUm: expansionUm,
      effectiveClearanceUm: effClearance,
      reasonZh: `警告：加热温度 ${bearingTempC} °C 已超 SKF 120 °C 安全上限！虽已热装就位，但 GCr15 马氏体回火软化风险将导致试车异常磨损！`,
    };
  }

  return {
    allowed: true,
    thermalExpansionUm: expansionUm,
    effectiveClearanceUm: effClearance,
    reasonZh: `热装成功！轴承在 ${bearingTempC} °C（SKF 规范 95–115 °C 最佳区）内孔膨胀 +${expansionUm.toFixed(1)} μm，已从正前方无擦伤同轴落位至定位轴肩。`,
  };
}

export function evaluateTestBenchRun(
  evaluation: Stage1DesignEvaluation,
  state: AssemblyWorkbenchState,
): TestBenchRunResult {
  const { selection, bearingFitSim } = evaluation;
  const targetRpm =
    selection.engineKind === 'turbojet'
      ? 16000
      : selection.engineKind === 'turbofan'
        ? 12000
        : selection.engineKind === 'turboshaft'
          ? 10000
          : 4200;

  if (!state.bearingInstalled || !state.gearInstalled) {
    return {
      passed: false,
      faultCode: 'INCOMPLETE_ASSEMBLY',
      targetRpm,
      steadyTempC: 25,
      vibrationMmS: 0,
      axialShiftMm: 0,
      headlineZh: '装配未完成，无法启动试车',
      physicalCauseZh: '请先按单端装配顺序在 3D 视口中将「传动齿轮」与「主轴承」从正前方拖入主轴。',
      remediationStepIndex: null,
    };
  }

  if (!state.torqueKeyInstalled) {
    return {
      passed: false,
      faultCode: 'GEAR_SLIP_NO_TORQUE',
      targetRpm,
      steadyTempC: 68,
      vibrationMmS: 4.8,
      axialShiftMm: 0,
      headlineZh: '故障：轮毂空转打滑（漏装传扭键/花键未啮合）',
      physicalCauseZh:
        '主轴高速旋转但未建立周向传扭连接，传动齿轮在负载扭矩下相对主轴完全打滑空转！请点击「拆解复位」并先拖入传扭键再装齿轮。',
      remediationStepIndex: 3,
    };
  }

  if (!state.km6Installed || !state.mb6Installed || state.km6TorqueNm < 20) {
    return {
      passed: false,
      faultCode: 'AXIAL_WALKOUT',
      targetRpm,
      steadyTempC: 112,
      vibrationMmS: 9.6,
      axialShiftMm: 4.2,
      headlineZh: '故障：轴承轴向窜动脱位（未装 MB6/KM6 或锁紧力矩不足）',
      physicalCauseZh: `在气动推力与斜齿轴向力联合作用下，因缺少 MB6 止动垫圈或 KM6 圆螺母拧紧力矩不足（当前 ${state.km6TorqueNm} N·m < 25 N·m），轴承沿轴向滑移 4.2 mm！`,
      remediationStepIndex: null,
    };
  }

  if (state.bearingOverheated || state.bearingTempC > SKF_MAX_SAFE_TEMP_C) {
    return {
      passed: false,
      faultCode: 'BEARING_OVERHEAT_TEMPERED',
      targetRpm,
      steadyTempC: 168,
      vibrationMmS: 7.4,
      axialShiftMm: 0.15,
      headlineZh: `故障：热装超温回火软化（加热 ${state.bearingTempC} °C > 120 °C SKF 红线）`,
      physicalCauseZh:
        '热装加热温度超过 120 °C 导致 GCr15 轴承钢组织回火、硬度由 62 HRC 下降并伴随尺寸微变形，试车出现早期异常温升与振动超标！请拆解复位并在 95–115 °C 区间重新热装。',
      remediationStepIndex: null,
    };
  }

  if (bearingFitSim.fitVerdict === 'too_loose_creep') {
    return {
      passed: false,
      faultCode: 'INNER_RING_CREEP',
      targetRpm,
      steadyTempC: 196,
      vibrationMmS: 11.4,
      axialShiftMm: 0.4,
      headlineZh: `故障：旋转内圈打滑蠕动红温（轴颈 Ø${selection.nominalShaftMm} ${selection.shaftToleranceSymbol} 过松）`,
      physicalCauseZh:
        '轴承内圈随主轴承受旋转载荷，因选用间隙配合导致内圈相对轴颈产生周向滑移蠕动（Creep），接触面剧烈微动摩擦发红升温至 196 °C！请返回第 3 步改选 Ø30 k6 微过盈配合。',
      remediationStepIndex: 2,
    };
  }

  if (bearingFitSim.fitVerdict === 'excessive_interference_spall') {
    return {
      passed: false,
      faultCode: 'EXCESSIVE_INTERFERENCE_LOCK',
      targetRpm,
      steadyTempC: 224,
      vibrationMmS: 14.2,
      axialShiftMm: 0,
      headlineZh: `故障：游隙归零抱死停机（过盈过大 ΔGr ≈ ${bearingFitSim.estimatedClearanceLossUm.toFixed(1)} μm）`,
      physicalCauseZh:
        '过盈量过大导致内圈径向胀大吃尽内部工作游隙，高速热膨胀后滚动体与滚道发生干摩擦抱死！请返回第 3 步调整至合理的 k6 配合。',
      remediationStepIndex: 2,
    };
  }

  const isHighSpeed =
    selection.engineKind === 'turbofan' || selection.engineKind === 'turbojet';
  if (isHighSpeed && selection.bearingKind !== 'angular_contact') {
    return {
      passed: false,
      faultCode: 'THERMAL_SEIZURE',
      targetRpm,
      steadyTempC: 214,
      vibrationMmS: 12.8,
      axialShiftMm: 1.6,
      headlineZh: `故障：高速高推力工况下轴承过热烧伤（当前：${selection.bearingKind === 'tapered_roller' ? '30206 圆锥滚子' : '6206 深沟球'}）`,
      physicalCauseZh:
        selection.bearingKind === 'tapered_roller'
          ? '圆锥滚子挡边滑动摩擦发热量极大，在 12,000+ rpm 超出极限转速引发润滑膜破裂烧伤！请返回第 2 步改选 7206AC 角接触球轴承。'
          : '深沟球轴承接触角 α=0°，难以长期承受 24 kN 级气动轴向推力与斜齿轴向力，滚道边缘应力集中过热！请返回第 2 步改选 7206AC 角接触球轴承。',
      remediationStepIndex: 1,
    };
  }

  return {
    passed: true,
    faultCode: 'PASS',
    targetRpm,
    steadyTempC: 76,
    vibrationMmS: 1.1,
    axialShiftMm: 0.02,
    headlineZh: `试车通过！${targetRpm.toLocaleString()} rpm 满载运转平稳`,
    physicalCauseZh: `按单端顺序热装就位（${state.bearingTempC} °C）、KM6 预紧力矩 ${state.km6TorqueNm} N·m 达标、稳态油温 76 °C、振动烈度 1.1 mm/s（ISO 10816 A 级优良）。`,
    remediationStepIndex: null,
  };
}
