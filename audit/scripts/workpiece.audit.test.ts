/**
 * 审计脚本 A-4：工件的真实偏差 vs 标称容差标注 / 两点法奇数阶谐波 / 采样点云统计
 * 关键：用 sampleCylindricalSurface 真实点云，按“理想圆柱/内切外接”定义算实际尺寸，
 *       与注释里假设的 meanDiameterDeviationMm 对比 —— 两者并不相等。
 */
import { describe, it, expect } from 'vitest';
import {
  PRESET_WORKPIECES,
  sampleCylindricalSurface,
  sampleTwoPointDiameterMm,
  computeRoundnessSummary,
  type CylindricalFeatureSpec,
} from '../../src/core/metrology/workpieceProfile';
import { calculateToleranceBand, getBearingBoreTolerance } from '../../src/core/metrology/gbTolerance';

const L = (s: string) => console.log(s);

/** 在给定截面 u 上，用细采样求：最小/最大两点径、最小/最大极半径 */
function sectionStats(spec: CylindricalFeatureSpec, u: number, n = 720) {
  let d2min = Infinity;
  let d2max = -Infinity;
  let rmin = Infinity;
  let rmax = -Infinity;
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2;
    const s = sampleCylindricalSurface(spec, th, u, false);
    rmin = Math.min(rmin, s.formRadiusMm);
    rmax = Math.max(rmax, s.formRadiusMm);
    if (i < n / 2) {
      const d = sampleTwoPointDiameterMm(spec, th, u);
      d2min = Math.min(d2min, d);
      d2max = Math.max(d2max, d);
    }
  }
  return { d2min, d2max, rmin, rmax };
}

describe('A-4.1 两点法 / 奇数阶谐波：数学推导 + 数值验证', () => {
  it('理想 n 阶谐波 r(θ)=R+a·cos(nθ) 的两点径', () => {
    // 两点径 = r(θ)+r(θ+π) = 2R + a[cos(nθ)+cos(nθ+nπ)]
    //  n 偶数：cos(nθ+nπ) = cos(nθ) → 2R + 2a·cos(nθ)      → 完全可见
    //  n 奇数：cos(nθ+nπ) = −cos(nθ) → 2R                  → 完全不可见
    for (const n of [1, 2, 3, 4, 5]) {
      const a = 0.01;
      const R = 15;
      const rr = (t: number) => R + a * Math.cos(n * t);
      const vals: number[] = [];
      for (let i = 0; i < 72; i++) vals.push(rr((i / 72) * Math.PI * 2) + rr((i / 72) * Math.PI * 2 + Math.PI));
      const pv = Math.max(...vals) - Math.min(...vals);
      L(`  n=${n}: 两点径变化量 = ${(pv * 1000).toFixed(1)}μm（解析：偶数 n 应为 ${(4 * a * 1000).toFixed(0)}μm = 4a，奇数 n 应为 0）`);
    }
  });

  it('但代码的 trilobe 不是纯奇数阶：max−min 与两点法漏检的真实数值', () => {
    for (const key of ['shaft_30_k6_journal', 'bearing_50_faulty_inner']) {
      const w = PRESET_WORKPIECES[key];
      const s = sectionStats(w, 0.5);
      const thin = 0.5 * (s.rmin + s.rmax); // 极半径中值
      const thinMax = 0.5 * (s.rmax - s.rmin);
      L(
        `${key}: 极半径 min/max = ${(s.rmin * 1000).toFixed(1)}/${(s.rmax * 1000).toFixed(1)}μm（中值 ${(thin * 1000).toFixed(1)}，半幅 ${(thinMax * 1000).toFixed(1)}μm）；两点径 ${(s.d2min * 1000).toFixed(1)}~${(s.d2max * 1000).toFixed(1)}μm，相差 ${((s.d2max - s.d2min) * 1000).toFixed(1)}μm`,
      );
      L(`  标称 meanDiameterDeviationMm = ${(w.meanDiameterDeviationMm * 1000).toFixed(1)}μm → 标称“名义直径” ${(w.nominalDiameterMm * 1000).toFixed(0)}μm`);
    }
    L(`>>> trilobe 用 cos(3θ) 且 amplitude=1μm → 两点径中该项严格为 0（奇数阶抵消，数学上正确 ✓）。`);
    L(`    但 eccentricity 是 cos(1θ)，同样是奇数阶：sampleTwoPointDiameterMm 用的是 formRadius（不含 ecc）故正确 ✓；`);
    L(`    YET：代码注释 workpieceProfile.ts:185-188 把“两点法消除奇数阶谐波”与“消除偏心”并列，物理上两者机制不同（偏心是工件整体平移，`);
    L(`    任意测量截面都是圆，两点法读到的直径与偏心无关，这是刚体平移而非谐波抵消），教学表述应区分。`);
  });

  it('“两点法消除奇数阶谐波”的教材正确表述（不应全信）', () => {
    L(`  GB/T 1184 / 教材（圆度误差与测量）：两点法读数 D2(θ)=r(θ)+r(θ+π)；`);
    L(`    对含奇数阶（3、5、7…）的棱圆，两点法的“直径”不变，但**圆度误差仍在**——所以两点法测量“漏检奇数棱”。`);
    L(`    教材常用“V 形块法”或“三点法”来放大奇数阶，灵敏系数 = 1 − cos(n·α/2)/cos(α/2)；代码完全没有三点法/V 形块，`);
    L(`    仅给出 0.035mm 负尖峰与 45μm 圆度阈值（bearingDiagnosis.ts:187），学生学不到“为什么千分尺测不出三棱”。`);
  });
});

describe('A-4.2 试件的真实偏差 vs 标称容差（注释与实现不一致）', () => {
  it('Ø30 k6 轴颈', () => {
    const w = PRESET_WORKPIECES.shaft_30_k6_journal;
    const band = calculateToleranceBand('k6', 30);
    const s = sectionStats(w, 0.5);
    L(`标准 30k6: ${(band.minMm * 1000).toFixed(1)} ~ ${(band.maxMm * 1000).toFixed(1)}μm（代码表：es=${band.upperUm} ei=${band.lowerUm}）`);
    L(`  代码注释/作者意图: 30.009（+9μm，在内 ✓）`);
    L(`  实际点云截面：极半径 ${(s.rmin * 1000).toFixed(1)}~${(s.rmax * 1000).toFixed(2)}μm → 平均直径 ≈ ${((s.rmin + s.rmax) * 1000).toFixed(1)}μm ⇒ 偏差 ${((s.rmin + s.rmax - 30) * 1000).toFixed(1)}μm`);
    L(`  两点径 ${(s.d2min * 1000).toFixed(1)}~${(s.d2max * 1000).toFixed(1)}μm ⇒ 偏差 ${((s.d2min - 30) * 1000).toFixed(1)}~${((s.d2max - 30) * 1000).toFixed(1)}μm`);
  });

  it('Ø28 h9 粗轴', () => {
    const w = PRESET_WORKPIECES.shaft_28_h9_rough;
    const band = calculateToleranceBand('h9', 28);
    const s = sectionStats(w, 0.5);
    L(`标准 28h9: es=${band.upperUm} ei=${band.lowerUm} → ${(band.minMm * 1000).toFixed(1)}~${(band.maxMm * 1000).toFixed(1)}μm`);
    L(`  注释: 27.980（−20μm，在内 ✓）`);
    L(`  实际点云：两点径 ${(s.d2min * 1000).toFixed(1)}~${(s.d2max * 1000).toFixed(1)}μm，即偏差 ${((s.d2min - 28) * 1000).toFixed(1)}~${((s.d2max - 28) * 1000).toFixed(1)}μm（含 taper ±6μm、ovality ±8μm）`);
    L(`  ⇒ 若学生按“最大两点径”验收（正确做法：外径合格判据是“任一处实际尺寸 ≤ dmax”即两极限尺寸都满足），`);
    L(`    上端 ${(s.d2max * 1000).toFixed(1)}μm > dmax=${(band.maxMm * 1000).toFixed(0)}μm → 实际会判“不合格”，但注释说“合格件”`);
  });

  it('Ø40 H7 内孔（超差报废件）', () => {
    const w = PRESET_WORKPIECES.flange_bore_40_H7_stepped;
    const band = calculateToleranceBand('H7', 40);
    const s = sectionStats(w, 0.5);
    L(`标准 40H7: 0~+25μm；注释: 40.036（+36μm，超差 ✓）`);
    L(`  实际点云：极半径 ${(s.rmin * 1000).toFixed(1)}~${(s.rmax * 1000).toFixed(1)}μm ⇒ 平均偏差 ${((s.rmin + s.rmax - 40) * 1000).toFixed(1)}μm；两点径 ${(s.d2min * 1000).toFixed(1)}~${(s.d2max * 1000).toFixed(1)}μm（偏差 ${((s.d2min - 40) * 1000).toFixed(1)}~${((s.d2max - 40) * 1000).toFixed(1)}μm）`);
    L(`  ⚠️ 但代码 hole 的 defectSign=+1（内部去除材料→半径变大），此处 defects=[] 故仅 taper/ovality 影响；`);
    L(`  注意：代码对内部特征用“半径 = 名义/2 + 偏差/2 + taper + 椭圆……”→ 直径偏差 = meanDiameterDeviation ✓（内部和外部同一处理），`);
    L(`  但内部缺陷“材料去除”被建模为半径增大（缺陷坑），这在“内孔”上是对的，而外部则半径减小 ✓。`);
  });

  it('Ø50 P0 失效内圈 / P5 合格内圈', () => {
    const f = PRESET_WORKPIECES.bearing_50_faulty_inner;
    const h = PRESET_WORKPIECES.bearing_50_healthy_inner;
    const p0 = getBearingBoreTolerance(50, 'P0');
    const p5 = getBearingBoreTolerance(50, 'P5');
    L(`代码 Δdmp: P0 = ${p0.upperUm}/${p0.lowerUm}μm，P5 = ${p5.upperUm}/${p5.lowerUm}μm（⚠️需查证 ISO 492 表 2/3 的 (30,50] 行）`);
    L(`  失效件注释 +8μm（超出 P0 0~−12 ✓）；P5 件注释 −4μm（在内 ✓）`);
    const sf = sectionStats(f, 0.52, 360);
    const sh = sectionStats(h, 0.52, 360);
    L(`  失效件实际：极半径 ${(sf.rmin * 1000).toFixed(1)}~${(sf.rmax * 1000).toFixed(1)}μm（含 90μm 剥落坑、14μm 磨耗带）`);
    L(`  合格件实际：极半径 ${(sh.rmin * 1000).toFixed(1)}~${(sh.rmax * 1000).toFixed(1)}μm ⇒ 平均偏差 ${((sh.rmin + sh.rmax - 50) * 1000).toFixed(1)}μm）`);
    L(`  ⇒ 合格件“平均直径”≈ 50 − 4 + (taper/ovality 中点) —— 直径在带内，但**圆度**（max−min）本身超过 P5 的 Δdmp 带 8μm：`);
    const rh = computeRoundnessSummary(h, 0.5, 360);
    const rf = computeRoundnessSummary(f, 0.52, 360);
    L(`    P5 件 RONt=${(rh.rontMm * 1000).toFixed(1)}μm，TIR=${(rh.tirMm * 1000).toFixed(1)}μm；失效件 RONt=${(rf.rontMm * 1000).toFixed(1)}μm，TIR=${(rf.tirMm * 1000).toFixed(1)}μm`);
    L(`    注意：Δdmp 是“单一平面内平均直径偏差”，而 RONt/TIR 属圆度/圆跳动，分属不同公差项目；`);
    L(`    平台把两者混在同一“合格性”里讲，学生容易把“尺寸合格”当成“形位合格”。`);
  });

  it('圆度误差的评定基准：代码用 max−min 极半径 = 最小区域法(MZC)的特例', () => {
    const w = PRESET_WORKPIECES.shaft_30_k6_journal;
    L(`computeRoundnessSummary.rontMm = maxForm − minForm（对“理想圆心”的极半径差）；`);
    L(`  GB/T 1958 / GB/T 1184 的圆度误差定义为“包容同一横截面实际轮廓诸圆之半径差为最小的两同心圆半径差”（最小区域 MZC）；`);
    L(`  对纯偏心的圆，max−min 的圆心是理想圆心=R(1+e/R) 差 = 2e，而 MZC 圆度 = 0 ⇒ 代码用了“偏离理想圆心的半径差”等价于**径向全跳动**的一部分。`);
    L(`  实测：shaft 偏心 5μm → RONt=${(computeRoundnessSummary(w, 0.5, 720).rontMm * 1000).toFixed(1)}μm（formRadius 不含 ecc，故 RONt 不含偏心，这一处是对的）；`);
    L(`  但 TIR 用 datumRadius（含偏心）max−min → 单一截面内 TIR = 2e + 形状 = ${(computeRoundnessSummary(w, 0.5, 720).tirMm * 1000).toFixed(1)}μm。`);
    L(`  缺：最小二乘圆 LSC、最小外接圆、最大内切圆的四种基准，也缺“为什么基准选择不同圆度值不同”的教学。`);
  });

  it('采样缺陷：粗糙度在 u 方向用 0.72·sin(18.5x)+0.28·sin(47x)，u*length 最大值 45mm ⇒ 相位跨 832rad，采样严重混叠', () => {
    L(`evaluateRoughnessHeightMm(ra, θ, axialMm) 的自变量是 axialMm，但 sampleCylindricalSurface 传入的是 u*lengthMm`);
    L(`  → 粗糙度沿轴向的“波”其实是按毫米复现出厂 feed，这一点 OK；但 lambda≈0.34mm 与 0.134mm 的波长，`);
    L(`    在 3D 网格（通常几十段）上根本无法分辨 → 视觉上只能靠 defectVisualGain 放大，粗糙度纹理与数值无对应关系。`);
  });
});
