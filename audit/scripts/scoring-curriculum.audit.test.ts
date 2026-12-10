/**
 * 审计脚本 A-6：评分体系可欺骗性穷举 + 教学大纲覆盖度 + 术语/修约
 */
import { describe, it, expect } from 'vitest';
import { evaluateMeasurementTrial } from '../../src/core/metrology/telemetryBus';
import { evaluateBearingDiagnosisAttempt, simulateBearingFitAssembly, analyzePolarWaveform } from '../../src/core/metrology/bearingDiagnosis';
import { evaluateStage1Design } from '../../src/core/metrology/curriculumMission';
import { PRESET_WORKPIECES, sampleDialIndicatorReadingMm } from '../../src/core/metrology/workpieceProfile';
import fs from 'node:fs';
import path from 'node:path';

const L = (s: string) => console.log(s);

const BASE = {
  workpieceId: 'shaft_30_k6_journal',
  featureId: 'journal',
  toolKind: 'outside_micrometer_001' as const,
  mode: 'outside_diameter' as const,
  trueDimensionMm: 30.009,
  zeroErrorMm: 0.02,
  isZeroCalibrated: true,
  isSurfaceCleaned: true,
  axialTiltDeg: 0,
  lateralOffsetMm: 0,
  abbeTiltDeg: 0,
  isLockedBeforeRead: true,
  studentReadingMm: 30.01,
  studentVerdict: 'pass' as const,
  toleranceMinMm: 30.002,
  toleranceMaxMm: 30.015,
  toleranceUm: 13,
};

describe('A-6.1 evaluateMeasurementTrial 评分敏感度穷举', () => {
  it('单因素扣分表', () => {
    const base = evaluateMeasurementTrial(BASE);
    L(`基准（全规范 + 读数 30.01）score=${base.scoreOutOf100}`);
    const variants: [string, Record<string, unknown>][] = [
      ['不校零（零偏 0.02 未消）', { isZeroCalibrated: false }],
      ['不清洁', { isSurfaceCleaned: false }],
      ['偏斜 1.0°', { axialTiltDeg: 1.0 }],
      ['偏斜 1.5°', { axialTiltDeg: 1.5 }],
      ['偏斜 2.0°', { axialTiltDeg: 2.0 }],
      ['偏斜 4.5°', { axialTiltDeg: 4.5 }],
      ['偏斜 5.0°（卡尺）', { toolKind: 'vernier_caliper_002' as const }],
      ['未锁紧（卡尺）', { toolKind: 'vernier_caliper_002' as const, isLockedBeforeRead: false }],
      ['读数错 1 格 (30.02)', { studentReadingMm: 30.02 }],
      ['读数错 2 格 (30.03)', { studentReadingMm: 30.03 }],
      ['读数错 5 格 (30.06)', { studentReadingMm: 30.06 }],
      ['读数离谱 (30.5)', { studentReadingMm: 30.5 }],
      ['读数离谱 + 正确结论 pass', { studentReadingMm: 30.5, studentVerdict: 'pass' as const }],
      ['读数离谱 + 错误结论 reject', { studentReadingMm: 30.5, studentVerdict: 'reject' as const }],
      ['读数 30.009 + reject（结论错）', { studentReadingMm: 30.009, studentVerdict: 'reject' as const }],
      ['气隙：用卡尺（不匹配）', { toolKind: 'vernier_caliper_002' as const }],
      ['超量程（真值 60mm）', { trueDimensionMm: 60, toleranceMinMm: 59.9, toleranceMaxMm: 60.1 }],
      ['读数 0（乱填但结论对）', { studentReadingMm: 0 }],
      ['读数 0 + 结论对', { studentReadingMm: 0, studentVerdict: 'pass' as const }],
      ['什么都不做：不校零+不清洁+未锁+错读数+结论对', { isZeroCalibrated: false, isSurfaceCleaned: false, isLockedBeforeRead: true, toolKind: 'vernier_caliper_002' as const, studentReadingMm: 30.5, studentVerdict: 'pass' as const }],
    ];
    for (const [label, ov] of variants) {
      const r = evaluateMeasurementTrial({ ...BASE, ...(ov as object) } as typeof BASE);
      L(
        `  ${label.padEnd(42)} score=${String(r.scoreOutOf100).padStart(4)}  诊断数=${r.diagnosticsZh.length}  读数误差=${r.readingErrorMm}`,
      );
    }
    L(`>>> 注意最后一行：“什么都不做”仍能拿到相当高的分数；且“读数离谱（30.5 = 差 490μm≈49 格）”只在 absReadErr>1.1格 时扣 Math.min(30, round(err/格*4))=30，封顶 30 分。`);
  });

  it('“读数错但结论对”是否会被扣合格分', () => {
    const wrong = evaluateMeasurementTrial({
      ...BASE,
      studentReadingMm: 30.5,
      studentVerdict: 'pass',
    });
    L(`读数 30.5 + 判 pass → score=${wrong.scoreOutOf100}，trueConformity=${wrong.trueConformity}，diagnostics=${JSON.stringify(wrong.diagnosticsZh)}`);
  });

  it('绝对最坏情况：能否 0 分？', () => {
    const r = evaluateMeasurementTrial({
      ...BASE,
      toolKind: 'vernier_caliper_002',
      isZeroCalibrated: false,
      isSurfaceCleaned: false,
      isLockedBeforeRead: false,
      isLockedBeforeReadPlaceholder: undefined as never,
      axialTiltDeg: 8,
      lateralOffsetMm: 5,
      mode: 'inside_bore',
      studentReadingMm: 999,
      studentVerdict: 'pass',
    } as typeof BASE);
    L(`所有错误同时发生 → score=${r.scoreOutOf100}（看分数是否接近 0；若仍 >0 说明扣分项不能归零）`);
  });

  it('得分与“测量不确定度”无关', () => {
    L(`evaluateMeasurementTrial 的输入/输出无任何 U / k=2 / 不确定度字段；`);
    L(`评分项 = 量程匹配、器具适用（checkInstrumentCapability）、零位、清洁、对正、锁紧、读数、结论、距离 —— 共 9 项，全为“操作合规性 + 数值对错”，`);
    L(`不含“测量结果不确定度评定”与“合格性判定的误判风险（保护带 guard band）”两门课的核心内容（JJF 1059.1 / GB/T 3177）。`);
  });
});

describe('A-6.2 合格性判定：示值 vs 真值', () => {
  it('边界案例：示值在带外、真值在带内', () => {
    // 真值 30.014（带内 30.002~30.015）；示值因零偏/倾斜偏大 → 学生读到 30.020（带外）
    const r = evaluateMeasurementTrial({
      ...BASE,
      trueDimensionMm: 30.014,
      zeroErrorMm: 0.02,
      isZeroCalibrated: false,
      studentReadingMm: 30.02,
      studentVerdict: 'reject',
    });
    L(`真值 30.014（带内）但示值 30.020（带外），学生判 reject → trueConformity=${r.trueConformity}，score=${r.scoreOutOf100}`);
    L(`  ⇒ 学生按“我读到的数”判不合格，逻辑上正确（示值在带外），但按“真值”判他错了并被扣分。`);
    L(`    真实计量学：示值在带外但不超 U 时应判“不能确定”，需按 GB/T 18779.1（ISO 14253-1）判定规则处理；代码完全没有这一层。`);
  });
});

describe('A-6.3 轴承配合判定阈值 / 圆度阈值 / 评分权重', () => {
  it('simulateBearingFitAssembly 阈值', () => {
    for (const sym of ['h6', 'j6', 'js6', 'k6', 'm6', 'n6', 'p6', 'r6', 's6']) {
      const r = simulateBearingFitAssembly({ nominalBoreMm: 50, accuracyClass: 'P0', shaftSymbol: sym, loadCase: 'rotating_inner_heavy' });
      L(`  Ø50 P0 + ${sym.padEnd(3)} → 过盈 ${r.minInterferenceUm}~${r.maxInterferenceUm}μm，游隙损耗 ${r.estimatedClearanceLossUm}μm，结论 ${r.fitVerdict}`);
    }
    L(`>>> 阈值：minInterference < −2μm 判 creep；max > 35μm 或 avg > 24μm 判 spall；静载 > 26μm 判过紧 —— 均为作者经验值，无 GB/T 275 / 307.1 / 文献出处；`);
    L(`    estimatedClearanceLossUm = maxInterference × 0.8 更是无依据经验系数（真实需按厚壁圆筒 Lamé 公式算内圈径向膨胀与游隙减小量）。`);
    L(`    另：判定漏掉了“配合过盈必须 ≥ 内圈在最大径向载荷下的最小必需过盈（按 Fr、d、宽度 b 的经典公式）”，即没有载荷驱动；`);
    L(`    所有 loadCase 都是 'rotating_inner_heavy' 或 'stationary_inner_light'，缺少“内圈旋转 + 轻载”（应为间隙/过渡）等标准四象限。`);
  });

  it('analyzePolarWaveform 阈值（0.035mm / 45μm / C3≥5μm / 12μm / C2≥4.5μm / C1≥6μm）', () => {
    L(`  bearingDiagnosis.ts:187  |maxNegSpike| >= 0.035mm 或 RONt >= 0.045mm → spall`);
    L(`  :190  C3 >= 5μm && C3 > 1.15·C2 → trilobe`);
    L(`  :193  RONt >= 0.012mm 或 C2 >= 4.5μm → wear/ovality`);
    L(`  :196  C1 >= 6μm → eccentricity_only`);
    L(`  :183  默认 health 说“RONt <= 6μm”（但阈值用 12μm，前后不一致）`);
    L(`  → 圆度公差应按 GB/T 1184-2008 附表查（如 50mm 段 7/8 级圆度公差约 6/10μm 量级，⚠️需查证标准表）；`);
    L(`    此处 45μm / 12μm / 5μm 无任何标准或文献出处，是“编出来的判据”。`);
    L(`    另：DFT 只算 k=1..3，且对稀疏 bin 用 globalMean 填充；对“局部剥落”这种宽带冲击，只用 5° bin 的邻域差分，`);
    L(`    分辨率 5° 对应 Ø50 上弧长 4.4mm，一个真实剥落坑 ~0.2mm ⇒ 80% 的坑被 bin 平均抹平。`);
  });

  it('evaluateBearingDiagnosisAttempt 权重 20/15/35/25', () => {
    L(`  coverage<75% −20；装夹干扰 −15；故障判错 −35；配合不合格 −25；marginal −10`);
    L(`  但“装夹干扰”扣分（:352）与“expectedFault 依赖装夹”（:367）逻辑冲突：装夹干扰大的时候，正确做法反而是“装夹干扰”这个结论，`);
    L(`  却同时被扣 15 分 + 可能被判故障正确 → 得分反而更高 ⇒ 奖励“被测坏”而非“排除干扰”。`);
    // 实测：healthy 件 + 大装夹偏心
    const healthy = PRESET_WORKPIECES.bearing_50_healthy_inner;
    const samples = Array.from({ length: 72 }, (_, i) => ({
      angleRad: (i / 72) * Math.PI * 2,
      readingMm: sampleDialIndicatorReadingMm(healthy, (i / 72) * Math.PI * 2, Math.PI, 0.5) + 0.012 * Math.cos(3 * (i / 72) * Math.PI * 2),
    }));
    const polar = analyzePolarWaveform(samples);
    const good = evaluateBearingDiagnosisAttempt({
      workpieceId: healthy.id, polarAnalysis: polar, studentFaultChoice: 'healthy_nominal',
      recommendedShaftSymbol: 'k6', recommendedBearingClass: 'P5', chuckEccentricityUm: 0, threeJawOverclampUm: 0,
    });
    const honest = evaluateBearingDiagnosisAttempt({
      workpieceId: healthy.id, polarAnalysis: polar, studentFaultChoice: 'chuck_distortion_or_eccentricity',
      recommendedShaftSymbol: 'k6', recommendedBearingClass: 'P5', chuckEccentricityUm: 12, threeJawOverclampUm: 0,
    });
    L(`  合格件被 3 爪压扁 12μm、学生申报“装夹干扰 12μm”：score=${honest.scoreOutOf100}（判 correct=${honest.isCorrectFault}）`);
    L(`  同一数据、学生申报“无偏心 0μm”并判 healthy：score=${good.scoreOutOf100}（判 correct=${good.isCorrectFault}）`);
  });
});

describe('A-6.4 Stage1 评分：轴承类型硬规则', () => {
  it('深沟球/角接触/圆锥滚子的判定表', () => {
    const mk = (over: Record<string, unknown>) => ({
      engineKind: 'turbofan' as const,
      bearingKind: 'angular_contact' as const,
      bearingClass: 'P5' as const,
      nominalShaftMm: 30,
      shaftToleranceSymbol: 'k6',
      housingToleranceSymbol: 'H7',
      keyKind: 'involute_spline' as const,
      gearKind: 'spur_gear' as const,
      rationaleNote: '',
      ...over,
    });
    for (const [eng, bk, cls] of [
      ['turbofan', 'deep_groove', 'P5'],
      ['turbofan', 'angular_contact', 'P5'],
      ['turbofan', 'tapered_roller', 'P5'],
      ['piston', 'deep_groove', 'P0'],
      ['piston', 'angular_contact', 'P0'],
      ['piston', 'tapered_roller', 'P0'],
      ['turboshaft', 'deep_groove', 'P5'],
    ] as const) {
      const r = evaluateStage1Design(mk({ engineKind: eng, bearingKind: bk, bearingClass: cls }));
      L(`  ${eng.padEnd(10)} ${bk.padEnd(16)} ${cls} → ${r.scoreOutOf100}  错误项=${r.findingsZh.filter((f) => f.status === 'error').length}  警告项=${r.findingsZh.filter((f) => f.status === 'warn').length}`);
    }
    L(`>>> “高速涡扇必须角接触/圆锥滚子扣 22 分”是单一经验规则：教材的选用依据是“载荷大小与方向（Fr/Fa）、转速与极限转速、刚性、调心性、寿命计算”；`);
    L(`    大涵道比涡扇高压转子主支承恰恰常用**圆柱滚子轴承（只受径向）+ 角接触球轴承（受轴向）**组合，深沟球在高速区也并非绝对不可（如中小型发动机）；`);
    L(`    代码把“圆锥滚子”一律判错（:202-208）也不严谨（涡轮螺旋桨减速器大量使用圆锥滚子）；`);
    L(`    且完全没有“额定动载荷 C / 当量动载荷 P / 寿命 L10 = (C/P)^ε × 10⁶ 转”的计算（GB/T 6391），也没有极限转速校核。`);
    L(`    所有 4 个载荷工况（radialLoadKn/axialThrustKn）只用于打印文本，不参与任何判定 ⇒ 定量化选型教学完全缺失。`);
  });

  it('轴承座孔配合写死 Ø62', () => {
    const L2 = `curriculumMission.ts:283 calculateToleranceBand(sel.housingToleranceSymbol, 62) —— 无论选 30/40/50mm 轴，座孔一律 62mm；`;
    L(L2);
    L(`  且判断只抛“interference 就扣 10 分”，未讨论“外圈静止、内圈旋转”时的载荷方向对配合的影响（承载区固定 vs 旋转）；`);
    L(`  evaluateFit(62, symbol, 'h6') 把“轴”当成 62h6，物理上应为“外圈外径”这个轴承外径公差，模型错位。`);
  });
});

describe('A-6.5 修约（GB/T 8170）与有效数字', () => {
  it('toFixed 全量扫描', () => {
    const files: string[] = [];
    const walk = (d: string) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(e.name)) files.push(p);
    });
    walk('/Users/wenbo/Downloads/航空/src');
    const cnt: Record<string, number> = {};
    for (const f of files) {
      const txt = fs.readFileSync(f, 'utf8');
      for (const m of txt.matchAll(/toFixed\((\d)\)/g)) cnt[`toFixed(${m[1]})`] = (cnt[`toFixed(${m[1]})`] ?? 0) + 1;
    }
    L(`src/ 下 toFixed 分布：${JSON.stringify(cnt)}`);
    L(`  → toFixed(3) 用于 mm 级读数（0.001mm 分辨力），但 0.02mm 卡尺/0.01mm 千分尺的示值不应给 3 位小数；`);
    L(`    toFixed(2) 用于粗糙度 Ra（0.01μm 分辨力）与评分——Ra 按 GB/T 8170 修约到与公差同量级（通常 1~2 位）；`);
    L(`    所有 toFixed 都是“四舍五入（远离零）”，而 GB/T 8170-2008 是“四舍六入五成双”：例 2.5→2（toFixed 得 3）、0.125→0.12（toFixed 得 0.13）。`);
  });

  it('GB/T 8170 对比示例', () => {
    const cases: [number, number][] = [
      [2.5, 0],
      [0.5, 0],
      [1.5, 0],
      [0.125, 2],
      [0.135, 2],
      [30.025, 2],
      [40.0255, 3],
      [0.0005, 3],
    ];
    for (const [v, d] of cases) {
      L(`  ${v} 保留 ${d} 位：toFixed=${v.toFixed(d)}；GB/T 8170（四舍六入五成双）= ${gb8170(v, d)}`);
    }
    L(`  → 对“极限尺寸 40.025mm 判合格”这类场景，末位 0.0005 的处理会直接改变判定（且真实规程还应考虑测量不确定度）。`);
  });

  it('单位混用：mm / μm / 无量纲混在同一对象', () => {
    L(`  ToleranceBandResult 的 upperUm/lowerUm 是 μm，maxMm/minMm 是 mm —— 命名清晰 ✓；`);
    L(`  但 meanDiameterDeviationMm / taperMm / ovalityAmplitudeMm 是 mm（0.0025 = 2.5μm），`);
    L(`  而 roughnessRaUm 是 μm，defects.depthMm 是 mm —— 同一条“偏差量”链上混排 mm 与 μm，极易写错量级；`);
    L(`  MetrologyWorkbench.tsx:527 粗糙度 toleranceUm = round(roughnessRaUm × 1000) 把 Ra(μm) 当“长度公差(μm)”传给 checkInstrumentCapability ⇒ 量纲错位（Ra 不是尺寸公差）。`);
  });
});

function gb8170(v: number, d: number): string {
  const f = Math.pow(10, d);
  const scaled = v * f;
  const floor = Math.floor(scaled);
  const diff = scaled - floor;
  const eps = 1e-9;
  let r: number;
  if (Math.abs(diff - 0.5) < eps) r = floor % 2 === 0 ? floor : floor + 1;
  else r = Math.round(scaled);
  return (r / f).toFixed(d);
}

describe('A-6.6 课程大纲覆盖度矩阵', () => {
  it('6 大板块覆盖情况（按 src 实证）', () => {
    const rows: [string, string, string][] = [
      ['尺寸公差与配合（GB/T 1800.1/.2）', '部分', 'IT5~IT11 表与 a~s 基本偏差表存在，但 14mm 以上尺寸段与标准不一致（见 A-1）；无 IT12~IT18、无 t~zc、无“配合制（基孔制/基轴制）”与优先/常用配合表（GB/T 1801）'],
      ['几何公差（GB/T 1182/1184，ISO 1101）', '缺失', '核心层无任何形位公差类型（直线度/平面度/圆度/圆柱度/同轴度/跳动）、无公差框格、无基准体系、无最大/最小实体要求 (MMR/LMR)、无包容要求。workpieceProfile 只输出 RONt/TIR 两个“数值”，未与 GB/T 1184 公差等级对应'],
      ['表面结构（GB/T 3505/10610/1031/131）', '部分/不合规', '有 Ra/Rz/Rmax 数值，但滤波、定义、优先数列、符号标注均有偏差（见 A-3）'],
      ['检测与量具选择（GB/T 3177、JJG 21/30/34）', '部分', '有 checkInstrumentCapability 与量具种类，但用分度值代替测量不确定度、无“器具选用表”、无视值误差规程（JJG）'],
      ['测量不确定度（JJF 1059.1 / GB/T 18779.1）', '缺失', '无 A/B 类评定、无合成/扩展不确定度 U=k·u_c、无保护带判定、无“不确定度对误判率影响”'],
      ['量值溯源/校准（计量法、JJG）', '弱', '有“校零”与“25mm 校对杆”提示，但无校准周期、无溯源链、无标准器与量块等级（GB/T 6093）、无期间核查'],
    ];
    for (const [k, s, note] of rows) L(`  【${s.padEnd(6)}】${k}\n            ${note}`);
  });
});
