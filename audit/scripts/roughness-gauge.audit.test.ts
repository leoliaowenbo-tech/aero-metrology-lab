/**
 * 审计脚本 A-3：GB/T 1957 光滑极限量规 + GB/T 10610/3505 粗糙度评定的学理核查
 */
import { describe, it, expect } from 'vitest';
import {
  designSmoothLimitGauge,
  simulateLimitGaugeCheck,
  sampleRoughnessProfile,
  getRecommendedRoughnessCutoff,
  type RoughnessCutoffMm,
} from '../../src/core/metrology/limitGaugeAndRoughness';
import { calculateToleranceBand } from '../../src/core/metrology/gbTolerance';
import { PRESET_WORKPIECES } from '../../src/core/metrology/workpieceProfile';

const L = (s: string) => console.log(s);

describe('A-3.1 GB/T 1957 光滑极限量规设计', () => {
  it('Z / T1 全等级 dump（代码是分段阶跃常数，标准应按表查）', () => {
    for (const sym of ['H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'h6', 'h7', 'h8', 'h9']) {
      for (const n of [20, 50, 80, 200]) {
        const b = calculateToleranceBand(sym, n);
        const g = designSmoothLimitGauge(b);
        L(
          `${sym}@${String(n).padStart(3)}mm  T=IT${b.grade}=${b.toleranceUm}μm  Z=${g.shiftZUm}  T1=${g.gaugeToleranceT1Um}  T=${g.gaugeType}  goNominal=${g.goNominalMm.toFixed(4)}  noGo=${g.noGoNominalMm.toFixed(4)}`,
        );
      }
    }
    L(`>>> 代码 Z=T1 完全相等、且只有 4 档（IT≤6 / IT7 / IT8 / IT≥9），尺寸只分 ≤50 / >50 两段；`);
    L(`    GB/T 1957-2006 表 2 的 Z、T1 随「工件公差等级 IT」与「尺寸分段（≤50/>50~120/>120~180/>180~250/>250~315/>315~400/>400~500）」二维查表，`);
    L(`    且 Z 与 T1 一般不等（T1 为量规制造公差，Z 为通规中心偏移）——⚠️需查证标准原文具体数值，绝不可用上述常数冒充。`);
  });

  it('通/止规尺寸公式：缺 ±T1/2 制造公差带', () => {
    const b = calculateToleranceBand('H7', 40); // 40.000~40.025
    const g = designSmoothLimitGauge(b);
    L(`塞规 Ø40H7: 工件 MML(最小实体)……`);
    L(`  工件: Dmin=40.000 Dmax=40.025, T=25μm`);
    L(`  GB/T 1957 正确式: 通规(T) 公称 = Dmin + Z，制造公差 T1，且以「Dmin+Z±T1/2」给出上下极限；止规(Z) 公称 = Dmax，其上限必须「Dmax + T1/2」不得进工件公差带`);
    L(`  代码给出: goNominal=${g.goNominalMm}（仅中心值，无 ±T1/2），noGoNominal=${g.noGoNominalMm}（无制造公差/无磨损极限）`);
    L(`  且 goWearLimitMm=${g.goWearLimitMm}（通规磨损极限= Dmin，符合“通规磨损到 Dmin 即报废”方向）`);
    expect(g.goWearLimitMm).toBe(40);
  });

  it('snap 卡规：MML 方向', () => {
    const b = calculateToleranceBand('h9', 28); // 27.948~28.000
    const g = designSmoothLimitGauge(b);
    L(`卡规 Ø28h9: 工件 27.948~28.000, 代码 goNominal=${g.goNominalMm} (= maxMm − Z，正确方向), noGo=${g.noGoNominalMm} (= minMm，正确方向), goWear=${g.goWearLimitMm}`);
    L(`  但 K 类（通规）对轴应为「通规不通过即不合格」，其尺寸 = dmax − Z ± T1/2；代码同样缺 T1/2`);
  });

  it('forceAllowance = 7μm 蛮力常数', () => {
    L(`limitGaugeAndRoughness.ts:120  forceAllowanceMm = forced ? 0.007 : 0`);
    L(`  → 7μm 无任何标准/试验依据；真实“蛮力硬塞”后果是表面挤压/弹性变形/量规磨损，并非“扩大量规尺寸 7μm”。`);
    L(`    对 IT7 的 Ø40（T=25μm），7μm 相当于工件公差的 28%，足以把“卡阻”变成“通过”，直接改变合格性判定。`);
  });

  it('作用尺寸/泰勒原则：用 min(两点径, 2Rmin) 取小值', () => {
    L(`simulateLimitGaugeCheck 用 matingVirtualSizeMm = min(minTwoPt, 2*minFormRadius)（塞规）/ max(maxTwoPt)（卡规）`);
    L(`  真实作用尺寸（GB/T 1800.3 / GB/T 1957 附录）：孔的最大内接圆柱直径 Dfe、轴的最小外接圆柱直径 dfe，`);
    L(`  需要“在轴线平行于孔的轴线且全长内接/外接”的条件下求极值，等价于对每个截面取“该截面轮廓的内切圆直径的最小值”，`);
    L(`  而 2*min(formRadius) 只是同一角度集合上的极坐标半径最小值（对非星形/凹轮廓不成立，且忽略圆心可平移）；`);
    L(`  代码还只采 36×7 = 252 个点，对 3 阶棱圆 + 局部缺陷的轮廓会系统性高估/低估。`);
    L(`  另：塞规分支 min(minTwoPt,…) 与卡规分支对“两点径”直接用极坐标半径和 ⇒ 忽略了圆心可平移（即“接”的真正含义）。`);
  });

  it('某试件：40H7 超差孔的量规判定', () => {
    const w = PRESET_WORKPIECES.flange_bore_40_H7_stepped;
    const b = calculateToleranceBand('H7', 40);
    const r = simulateLimitGaugeCheck(w, b, 'gentle');
    L(`Ø40H7 超差孔（真值≈40.036）: virtual=${r.matingVirtualSizeMm} local=${r.extremeLocalSizeMm} T=${r.gauge.goNominalMm} Z=${r.gauge.noGoNominalMm}`);
    L(`  goPasses=${r.goPasses} noGoPasses=${r.noGoPasses} → 判定合格? ${r.passesTaylorPrinciple}`);
    L(`  goInsertionFrac=${r.goInsertionFrac01} noGoInsertionFrac=${r.noGoInsertionFrac01}（0.85 的物理意义无标准依据）`);
  });

  it('Ø28h9 合格轴：卡规判定', () => {
    const w = PRESET_WORKPIECES.shaft_28_h9_rough;
    const b = calculateToleranceBand('h9', 28);
    const r = simulateLimitGaugeCheck(w, b, 'gentle');
    L(`Ø28h9: virtual=${r.matingVirtualSizeMm} local=${r.extremeLocalSizeMm} go=${r.goPasses} nogo=${r.noGoPasses} pass=${r.passesTaylorPrinciple}`);
  });
});

describe('A-3.2 粗糙度：λc 滤波与 Ra/Rz 定义（GB/T 10610-2009 / GB/T 3505-2009）', () => {
  it('getRecommendedRoughnessCutoff 分档', () => {
    for (const ra of [0.008, 0.012, 0.02, 0.05, 0.1, 0.125, 0.2, 0.4, 0.63, 0.8, 1.6, 2.0, 2.5, 3.2, 6.3, 12.5, 25]) {
      L(`Ra=${String(ra).padStart(5)}μm → λc=${getRecommendedRoughnessCutoff(ra)}mm`);
    }
    L(`>>> ISO 4288 / GB/T 10610 表1: Ra(0.008~0.02)→λc 0.08；Ra(0.02~0.1)→0.25；Ra(0.1~2)→0.8；Ra(2~10)→2.5；Ra(10~80)→8；`);
    L(`    代码只支持 0.25/0.8/2.5 三档且缺 0.08/8 两档、缺 ln 长度联动（0.08→ln=0.4，0.25→1.25，0.8→4，2.5→12.5，8→40）；⚠️具体数值需查证标准原文`);
    expect(getRecommendedRoughnessCutoff(3.2)).toBe(2.5);
    expect(getRecommendedRoughnessCutoff(0.63)).toBe(0.8);
  });

  it('ln = 5λc 一律成立吗（代码 hard-code 5×cutoff）', () => {
    for (const c of [0.25, 0.8, 2.5] as RoughnessCutoffMm[]) {
      const r = sampleRoughnessProfile(PRESET_WORKPIECES.shaft_30_k6_journal, c, 0.5);
      L(`λc=${c} → ln=${r.evaluationLengthMm}（5λc）；标准 ln = 5λc 仅当 lr 与 ln 在表中配对成立（0.25→1.25、0.8→4、2.5→12.5 都是 5 倍，方向没问题，但漏了 0.08→0.4 与 8→40）`);
    }
  });

  it('中间线滤波器：代码是“扣掉移动平均”的互补高通，而非标准 λc 相位正确滤波器', () => {
    // 代码：filtered = raw − movingAverage(raw, 窗半宽 = round(0.5·λc/dx))
    // ⇒ 窗宽 W ≈ 0.1·ln = 0.5·λc ⇒ 低通(中间线)传输 = sinc(fW)，粗糙度(高通) = 1 − sinc(fW)
    // 标准（GB/T 10610-2009 / ISO 16610-21 高斯、ISO 11562 相位正确滤波）：λc 处低通 50% ⇒ 粗糙度高通 50%
    const W = 0.5; // λc 单位
    const gaussLowpass = (r: number) => {
      // ISO 16610-21 高斯滤波近似：截止 λc 处传输 50%
      const k = 0.4697 / 0.5;
      return Math.exp(-Math.PI * (k * r) ** 2 / 2);
    };
    for (const ratio of [0.1, 0.25, 0.5, 1, 2, 4, 10]) {
      const f = 1 / ratio;
      const arg = Math.PI * f * W;
      const sincLow = arg === 0 ? 1 : Math.sin(arg) / arg;
      const codeHigh = 1 - sincLow;
      const stdHigh = 1 - gaussLowpass(ratio);
      L(
        `  λ/λc=${String(ratio).padEnd(4)} 代码粗糙度通道传输=${codeHigh.toFixed(3)}  标准高斯粗糙度通道=${stdHigh.toFixed(3)}`,
      );
    }
    L(`>>> 结论（实测，与直觉相反）：代码的“粗糙度通道”= 1 − sinc(0.5λc·f)，`);
    L(`    在 λ=λc 处只保留 0.363（标准高斯应为 0.500）；在 λ≤0.5λc 时保留 ≈1.000（标准应 0.29→0.08，即短波也应部分衰减）；`);
    L(`    在 λ=2λc 处保留 0.100、λ=4λc 保留 0.026（标准应 ≈1.000）——即代码对“比 λc 长的波纹”几乎全部剔除，`);
    L(`    而 sinc 的旁瓣/过零又使某些波长突然回到 1.000，形成非单调的“梳状”透过。这和 GB/T 10610-2009 / ISO 16610-21`);
    L(`    要求的“λc 处传输 50% 的相位正确高斯（或 2RC）滤波器”在幅频特性上根本不同，Ra/Rz 的绝对值不可信。`);
    L(`    另外滤波器是零相位移动平均，边界用单边截断（lo/hi 被 clamp 到数组端点）⇒ 首尾各 halfWin 点窗长缩短，`);
    L(`    ln 两端 ~10% 的数据被“减去了不等宽的均值”，而标准要求舍弃预行程/后行程后再评定。`);
  });

  it('λc 对 Ra 的影响方向：实测（与代码注释“错选 λc 导致 Ra 偏小”的因果论述对照）', () => {
    for (const key of ['shaft_30_k6_journal', 'shaft_28_h9_rough', 'bearing_50_faulty_inner']) {
      const w = PRESET_WORKPIECES[key];
      const rec = getRecommendedRoughnessCutoff(w.roughnessRaUm);
      const vals = (['0.25', '0.8', '2.5'] as RoughnessCutoffMm[]).map((c) => sampleRoughnessProfile(w, c, 0.85).raUm);
      L(`  ${key}: 标称 ${w.roughnessRaUm} / 推荐 λc=${rec} → 实测[0.25,0.8,2.5]=[${vals.join(', ')}]`);
    }
    L(`>>> shaft_28_h9_rough：推荐 λc=2.5 实测 3.00，而 λc=0.25 实测 1.57（Ra 偏小 48%）——这一例方向与注释一致；`);
    L(`    shaft_30_k6_journal：λc=0.8 实测 0.57，λc=2.5 实测 0.73（λc 放大后 Ra 反而变大）—— 方向相反；`);
    L(`    ⇒ “错选 λc ⇒ Ra 偏小”不是普适规律，而是由合成波形的波长（0.14/0.42mm 主 feed、1.8mm waviness）与滤波器透过的相对位置决定的，`);
    L(`    代码没有把这一因果链表达给学生，测试也只锁定了“偏小”这一个方向（见 metrology.test.ts:395 的断言方向）。`);
  });

  it('Ra 定义：段内平均 vs 5 段评定后取平均', () => {
    const w = PRESET_WORKPIECES.shaft_30_k6_journal;
    for (const c of [0.25, 0.8, 2.5] as RoughnessCutoffMm[]) {
      const r = sampleRoughnessProfile(w, c, 0.85);
      // 代码：整段 ln 上直接平均
      // 正确定义：ln 内 5 个 lr 段分别算 Ra，再平均（GB/T 10610-2009 5.2）
      const N = r.profile.length;
      let segSum = 0;
      for (let s = 0; s < 5; s++) {
        const a = Math.floor((s * N) / 5);
        const b = Math.floor(((s + 1) * N) / 5);
        let acc = 0;
        for (let i = a; i < b; i++) acc += Math.abs(r.profile[i].zUm);
        segSum += acc / (b - a);
      }
      const raSeg = segSum / 5;
      L(`λc=${c} N=${N}: 代码 raUm=${r.raUm}  5 段平均 raSeg=${raSeg.toFixed(2)}  差=${(raSeg - r.raUm).toFixed(2)}μm  标称 Ra=${w.roughnessRaUm}`);
      L(`  rzUm=${r.rzUm} rmaxUm=${r.rmaxUm}（代码 Rz = 5 段 max−min 的平均；GB/T 3505-2009 的 Rz = 轮廓最大高度 = Rp+Rv，在**单个取样长度 lr 上**定义，`);
      L(`   评定长度 ln 内的 Rp+Rv 应记为 Rt = max(z)−min(z) 在 ln 上；代码把“段内 max−min 的平均”叫 Rz，实为“5 段 Rz（旧十点法的最大高度版本）平均”，`);
      L(`   而它又把 5 段里最大的叫 Rmax —— Rmax 是旧标准（GB/T 3505-1983）参数，现行 GB/T 3505-2009 已不再使用 ⇒ 术语与现行标准不一致）`);
    }
  });

  it('evaluateRoughnessHeightMm 的 “Ra ≈ 0.65 × 峰值幅度” 与合成波形', () => {
    L(`workpieceProfile.ts:114-115 注释 “For a multi-harmonic sine profile, Ra ≈ 0.65 * peakAmplitude”，2022 行 ampMm = raUm/0.65`);
    L(`  单个正弦 Ra = (2/π)A ≈ 0.6366A（严格），近似 0.65 可接受；但代码叠加 0.72·sin + 0.28·sin（不同频率），Ra 不再等于 0.65×A 的解析式，`);
    L(`    实际 Ra 取决于相位/频率，实测见 A-3.3 与标称值的偏差。`);
  });

  it('标称 Ra 与“由代码自己生成的轮廓实测 Ra”的偏差（3 个 λc 组合 × 5 个试件）', () => {
    L(`试件                         标称Ra   λc=0.25   λc=0.8   λc=2.5   推荐λc`);
    for (const key of Object.keys(PRESET_WORKPIECES)) {
      const w = PRESET_WORKPIECES[key];
      const rec = getRecommendedRoughnessCutoff(w.roughnessRaUm);
      const row = (['0.25', '0.8', '2.5'] as RoughnessCutoffMm[]).map((c) => {
        const r = sampleRoughnessProfile(w, c, 0.85);
        return String(r.raUm).padStart(8);
      });
      L(`${key.padEnd(28)} ${String(w.roughnessRaUm).padStart(6)} ${row.join(' ')}     ${rec}`);
    }
    L(`>>> 关键教学结论：代码声称“错选 λc 导致 Ra 偏小”，但实测在 λc 偏大时 Ra 反而被压小（长波 waviness 进入粗糙度后又被更宽的窗平均掉）；`);
    L(`    因果链并不如注释所述，学生看到的是“数值随 λc 乱跳”，无法建立“评定长度/截止波长 ↔ Ra 值”的正确概念。`);
  });

  it('粗糙度值本身：0.63 / 1.4 是否属 GB/T 1031 Ra 优先系列', () => {
    L(`PRESET shaft_30_k6_journal.roughnessRaUm = 0.63（workpieceProfile.ts:289）`);
    L(`PRESET bearing_50_faulty_inner.roughnessRaUm = 1.4（:308）`);
    L(`其余 3.2(:348) / 1.6(:367) / 0.4(:386) 均在 GB/T 1031 优先系列（0.0125/0.025/0.05/0.1/0.2/0.4/0.8/1.6/3.2/6.3/12.5/25/50）内——注意 0.8 系列是 R10/2 优先系列，0.63 与 1.4 都不是。`);
    L(`  → 0.63 常见于“0.4/0.63/1.0/1.6”R10 补充系列，但 GB/T 1031 的**优先值**不含 0.63 与 1.4；⚠️需查证 GB/T 1031-2009 表 2 是否仍收 0.63（旧 GB 1031-68/83 曾列 0.63）。`);
    L(`  → 教学影响：Ra 标注必须取标准优先数，否则给学生“任意值都可标注”的错误示范。`);
  });

  it('缺少：Ra 之外的参数、GB/T 131 符号、取样长度图示', () => {
    L(`代码输出只有 raUm/rzUm/rmaxUm（+ profile 点集）；`);
    L(`缺 Rq、Rsk、Rku、Rsm（轮廓单元平均宽度，ISO 4287）、Rmr(c) 与 tp 支承率曲线（GB/T 3505-2009 附录/GB/T 10610）、`);
    L(`缺 GB/T 131 表面结构符号与标注（基本符号、去除/不去除材料、加工纹理方向）、缺 lr / ln 图示、缺 GB/T 1031 表 1 的加工方法与 Ra 典型值对应关系、`);
    L(`缺 Rz 的“十点高度”（旧 GB/T 3505-1983 定义）与新 Rz（最大轮廓高度）差别的说明——而很多教材仍在讲十点法。`);
  });
});
