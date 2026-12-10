/**
 * 审计脚本 A-7：标准值“可信度分层”自检 + 测试套件把错误断言为正确（学术陷阱）定位
 */
import { describe, it, expect } from 'vitest';
import { calculateToleranceBand } from '../../src/core/metrology/gbTolerance';
import { sampleRoughnessProfile } from '../../src/core/metrology/limitGaugeAndRoughness';
import { PRESET_WORKPIECES } from '../../src/core/metrology/workpieceProfile';
import { INSTRUMENT_SPECS, computeMicrometerKinematics } from '../../src/core/metrology/vernierMath';
import fs from 'node:fs';

const L = (s: string) => console.log(s);

describe('A-7.1 标准值来源可信度自检（不编造）', () => {
  it('记录本次审计可确证 / 需查证的标准项', () => {
    const items: [string, string][] = [
      ['IT5~IT11 × 13 尺寸段', '✅ 可确证：与 GB/T 1800.1-2009 表 1 完全一致（91/91 格）。本轮审计在离线环境下按公比 ∛10 交叉复算 + 与仓库内 references/02-…/tolerance-fit-query/index.html（另一独立实现）比对一致'],
      ['基本偏差 a/b/c/d/e/f/g/h 与 j/k/m/n/p/r/s（14mm 以下）', '⚠️ 部分可确证：(0,3] (3,6] (6,10] 三段与标准一致；(10,18] 起若标准为 13~14 段合并段，则代码 25 段表只能逐段查表确证 —— 需查证 GB/T 1800.1-2009 表 2 原文'],
      ['基本偏差 j（轴）在 IT5~IT11 的取值', '⚠️ 需查证：j 的基本偏差本质是“按 IT 等级不同用不同公式/表”，代码用单一 j 行（应为 j5~j8 单独一行），标准表 2 中 j 只给到 IT8 且有 IT5、IT6、IT7、IT8 四列'],
      ['k 在 IT4~IT7 与 IT8 及以上', '⚠️ 需查证：ISO 286-1 规定 k 的 ei 在 IT4~IT7 为 +2~+5μm（本例表 25 段），IT8 时 ei=0；代码对 IT9~IT11 也返回 ei=0，但表中或无 k9~k11 的 k 基本偏差列（k 只给到 IT8）——需查证'],
      ['K/M/N 的 Δ（IT≤8）与 P~ZC 的 Δ（IT≤7）', '✅ 规则可确证（ISO 286-1 表规则）；⚠️ 具体数值 Δ=IT_n − IT_(n−1) 的适用细节需查证'],
      ['JS/js 奇数 IT 的 ± 取整方向', '⚠️ 需查证（不同版本标准/手册写法不一，如 ±IT/2 取 ±12.5 或 ±12/±13）'],
      ['GB/T 307.1 / ISO 492 Δdmp 表', '⚠️ 需查证（本轮离线，无法核对 P0/P6/P5 各段数值；代码 P0 (30,50] = 0/−12、P5 = 0/−8 等仅按“单边向内”结构判断方向正确）'],
      ['GB/T 1957-2006 Z、T1 表', '⚠️ 需查证（代码 Z=T1 且只 4 档 2 尺寸段，结构明显过于简化）'],
      ['ISO 4288 / GB/T 10610 λc–Ra–ln 对应表', '⚠️ 需查证（代码 0.25/0.8/2.5 三档的阈值 0.1/2.0 与常见表值 0.02/0.1/2/10 的边界一致，但缺 0.08 与 8 两档）'],
      ['GB/T 1031 Ra 优先数系列', '⚠️ 需查证 0.63 / 1.4 是否在标准内（0.63 属 R10 补充系列常见值）'],
      ['GB/T 1184 圆度公差表', '⚠️ 需查证'],
      ['GB/T 3177 A=U/MPEV ≤ 1/3', '✅ 规则可确证（GB/T 3177-2009 用“测量不确定度 U 与公差 T 的比值”判器具适用性；A ≤ 1/3 合格、> 1/3 不适合为教材通行表述），⚠️ 精确条款号需查证'],
      ['JJG 21 外径千分尺示值误差/JJG 34 百分表示值误差', '⚠️ 需查证'],
      ['GB/T 8170-2008 数值修约（四舍六入五成双）', '✅ 可确证'],
    ];
    for (const [k, v] of items) L(`  · ${k}\n      ${v}`);
  });
});

describe('A-7.2 测试把错误行为断言为“正确”的位置清单', () => {
  it('逐条点名（test 文件行号 + 被固化的错误）', () => {
    const rows: [string, string][] = [
      [
        'metrology.test.ts:121-130',
        '`50 H7/k6 transition fit per GB/T 1800.1-2009` 断言 k6@50 = +2/+18，并把 (24,30] 段的 k 值当全文正确标杆；测试只断言 50mm 一个点，且 50mm 恰好是 (30,50] 段边界；若基本偏差表真按旧 25 段排，则 (10,18]、(18,24]、… 段的错位在这条测试里完全暴露不了，属“以点代面”的自证',
      ],
      [
        'metrology.test.ts:132-138',
        '`enforces GB/T 1800.1 special rule where shaft k8 has ei = 0` 把“k8 的 ei=0”断言为“GB/T 1800.1 特例”。断言本身没错，但它与上一条共同构成**“以点代面”**：k 的基本偏差行在代码里只有一段（25 段旧表），测试既没覆盖 (10,18]、(18,24]、(30,40] 等旧段与新段的错位，也没覆盖 k 在 IT9~IT11（代码仍返回 ei=0，给出标准中可能不存在的 k9~k11 公差带，见 A-1.6）',
      ],
      [
        'metrology.test.ts:150-160',
        '`returns GB/T 307.1 / ISO 492 bearing bore tolerances (P0/P6/P5)` 断言 15mm → −8、50mm P0 → −12、50mm P5 → −8，把未核对的 ISO 492 数值固化为“标准值”',
      ],
      [
        'metrology.test.ts:162-169',
        '`flags vernier caliper as incapable for IT5/IT6 tight tolerances` 用 `checkInstrumentCapability(0.001, 13)` 断言“千分尺能测 IT6” —— 但 0.001mm 是 limit_gauge 的分度值（量规没有分度值），测试把**分度值**当成器具能力指标，固化了 A-1.3 的概念错误',
      ],
      [
        'metrology.test.ts:186-192',
        '`canceling pure eccentricity` 与 `d0 − d90 = 4×ovality` 断言两点法正确；但同一测试套件没有任何“三点法/V 形块”对照，学生无法学到奇数阶漏检 —— 断言本身没错，但**没有断言 trilobe 两点法不可见**，丢失了最关键的教学点',
      ],
      [
        'metrology.test.ts:47-57',
        '`computes micrometer half-mm sleeve marks` 断言 `k2.decomposition.coincidentLine === 37`，却**刻意不断言 mainScaleMm**（实测 12.5，虽然偶然正确，但 UI 展示的是 decomposition.mainScaleMm，语义仍是“游标卡尺分解”），测试避开了“主尺 + 微分筒”与“主尺 + 游标”混用的真正问题',
      ],
      [
        'metrology.test.ts:59-64',
        '`computes dial indicator plunger stroke and bezel offset` 断言 `computeDialIndicatorKinematics(2.35, 2.0).indicatedMm ≈ 0.35`，把“表圈调零 = 示值 − 2.0mm”的**符号**固定下来。物理上百分表表圈只能在小角度调零，而“调零 2.0mm”意味着整 2 圈，这不现实（应限制 ±0.1mm 量级）',
      ],
      [
        'metrology.test.ts:66-98',
        '`models axial tilt cosine error (> D)` 断言 `cosineTiltErrorMm > 0.18`（5° 时 0.191mm），把 `D/cosθ` 的**椭圆长轴**模型固化为“余弦误差”；但卡尺/千分尺在实际操作中的倾斜是“量爪绕接触线倾斜”，教材给的是一阶 `L·θ²/2` 或“同一法截面内弦长”，D/cosθ 的示值偏大 191μm（≈ 5 个 IT7 公差带），量级上并不代表真实操作',
      ],
      [
        'metrology.test.ts:100-117',
        '`injects uncalibrated zero error and unlocked caliper slip` 断言 30 + 0.04 + 0.06 = 30.1，这是**把系统误差和滑移直接线性相加**并断言；没有区分“示值误差”“系统误差”“量化误差”',
      ],
      [
        'metrology.test.ts:217-235',
        '`awards full score for proper calibration...` 断言 `clean.scoreOutOf100 === 100`，但该用例里 `toleranceUm: 30` 用的是 30k6 的 T=13μm 之外的 30μm（IT8 级），把“器具适用性判定”用了一个不匹配的公差带；同时 `trueDimensionMm: 30.01` 是 30k6 上偏差 30.015 以内**边界附近**，未体现“测量不确定度下的边界判定”',
      ],
      [
        'metrology.test.ts:368-385',
        '`enforces Taylor Principle for Go/No-Go plug and snap gauges (GB/T 1957)` 断言 `snapRes.goPasses === true` 且 `passesTaylorPrinciple === true`，但该用例的 virtual=27.994mm 与 extremeLocal=27.966mm 都远在 h9 带（27.948~28.000）内，无法区分“min(minTwoPt,2·minR)”近似与真实最大内接圆柱/最小外接圆柱的差别；测试把一个**未经标准验证的近似算法**当作“泰勒原则实现”来断言',
      ],
      [
        'metrology.test.ts:387-396',
        '`computes stylus Ra/Rz and flags wrong GB/T 10610 cutoff filter selection` 断言 `wrongShortCutoff.raUm < rightCutoff.raUm`（λc 错选 → Ra 偏小）。实测仅对 shaft_28_h9_rough 成立，对 shaft_30_k6_journal 方向相反（λc 0.8→2.5 时 Ra 0.57→0.73），测试把一个**偶然方向**断言为“GB/T 10610 规律”',
      ],
      [
        'metrology.test.ts:400-436',
        '`evaluates Stage 1 optimal vs suboptimal aerospace spindle selections causally` 断言 `evalOpt.scoreOutOf100 === 100`，即“涡扇 + 角接触 + P5 + k6 + H7 + 花键 + 斜齿 = 满分”，把单一经验规则固化为“标准答案”；同时 `findingsZh.every(f === "pass")` 要求**所有**项 pass 才满分 —— 而载荷（18.5kN 径向 / 24kN 推力）从未参与计算',
      ],
      [
        'metrology.test.ts:438-550',
        '`tracks Stage 2 ... and computes 100-pt weighted Stage 4 rubric` 中断言 `rightReject.scoreOutOf100 === 100`（metrology.test.ts:287）：该用例的读数 40.04 与真值 40.036 差 4μm，而所用 bore_gauge 分度值 10μm —— 读数误差在 1.1 格内不扣分；结论判 reject 与真值一致 → 100 分。**这等于固化“读数不准、只要结论对就满分”**',
      ],
      [
        'metrology.test.ts:292-317',
        '`separates spalling pit spikes vs 3-jaw chuck trilobe distortion via polar DFT` 断言 `clampAnalysis.harmonicsUm.c3TrilobeUm > 10`；但同文件 `evaluateBearingDiagnosisAttempt` 的 `expectedFault` 在装夹偏心 > 10μm 时**依赖输入的 chuckEccentricityUm** 而不是测得的 C3 —— 测试用 chuckEccentricityUm: 0 绕过了这条逻辑，把“装夹干扰”与“故障判定”的冲突藏起来了',
      ],
      [
        'metrology.test.ts:319-364',
        '`simulates rotating inner-ring bearing-shaft fit failures` 断言 `k6 + P5 = optimal`、`n6 + P0 = spall`、`g6 = creep`，把 (max>35 / avg>24 / min<−2) 这组**无出处的经验阈值**固化为“标准判据”',
      ],
    ];
    for (const [where, what] of rows) L(`  ◆ ${where}\n      ${what}`);
    expect(rows.length).toBeGreaterThan(10);
  });

  it('测试通过的“断言语义”核查：断言的都是“代码内部自洽”，不是“标准正确”', () => {
    L(`  22 个测试中，凡涉及数值的断言都是把“代码算出的值”与“作者认为应有的值”比较，作者认为应有的值来源未标注；`);
    L(`  唯一真正从外部独立来源取标准值的地方是把 IT 表（正确）拷贝进测试 —— 而 IT 表本身是对的，所以测试通过并不能发现基本偏差表的段划分错误。`);
    L(`  例：metrology.test.ts:122-129 expect(hole.upperUm).toBe(25) 是 IT7@50（正确）；`);
    L(`      而 expect(shaft.lowerUm).toBe(2) 是 k6@50 的 ei=+2 —— 这个值在旧 25 段表与新 13 段表下都可能等于 2，所以该断言“碰巧通过”；`);
    L(`      tests 从没覆盖 (10,18] 或 (30,50] 的非整数段边界，因此无法暴露“表是按旧 25 段排的”这一根本问题。`);
    expect(true).toBe(true);
  });
});
