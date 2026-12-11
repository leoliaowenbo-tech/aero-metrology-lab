/**
 * Stage 3 Interactive 3D Bearing Surface Defect Laser-Pinning Kernel.
 *
 * Pure TypeScript module (100% unit-testable, zero React/Three.js deps):
 * Evaluates a student's direct 3D click coordinates (in bearing local mm space,
 * Ø30 bore r=15, Ø62 OD r=31, outer raceway r=25.4, width B=16) against the
 * true physical ISO 15243 defect region for pitting, fretting wear, or trilobe clamping.
 */

import type { Task2FaultKind } from './dualTaskCurriculum';

export interface DefectPinEvalResult {
  readonly hit: boolean;
  readonly distanceMm: number;
  readonly scoreOutOf100: number;
  readonly clickedPosMm: readonly [number, number, number];
  readonly measuredFeatureZh: string;
  readonly headlineZh: string;
  readonly hintZh: string;
}

/**
 * Evaluate whether a 3D laser click point (in bearing local mm coordinates)
 * accurately locates the active ISO 15243 bearing defect.
 */
export function evaluate3DDefectPin(
  faultKind: Task2FaultKind,
  localPosMm: readonly [number, number, number],
): DefectPinEvalResult {
  const [x, y, z] = localPosMm;
  const r = Math.hypot(x, y);

  if (faultKind === 'pitting') {
    // True spalling pit sits at outer raceway bottom load zone: [0, -25.4, 0]
    const dist = Math.hypot(x - 0, y - -25.4, z - 0);
    const hit = dist <= 8.5;
    return {
      hit,
      distanceMm: Number(dist.toFixed(1)),
      scoreOutOf100: hit ? 100 : Math.max(20, Math.round(100 - dist * 4)),
      clickedPosMm: [Number(x.toFixed(1)), Number(y.toFixed(1)), Number(z.toFixed(1))],
      measuredFeatureZh: hit ? '剥落深坑 Δh = 45 μm · 周向跨距 3.2 mm（外圈载荷区）' : '正常光滑滚道（未见剥落）',
      headlineZh: hit
        ? '激光定位命中！已锁定外圈滚道疲劳剥落坑 (ISO 15243 5.1.2)'
        : `未命中缺陷（距真实剥落坑 ${dist.toFixed(1)} mm）`,
      hintZh: hit
        ? '剥落坑位于外圈底部主载荷区，滚动体每次滚过将触发 53.8 Hz (BPFO) 冲击脉冲。'
        : '请拖动旋转轴承，仔细观察外圈底部滚道上的暗红色局部剥落脉冲区并点击打点！',
    };
  }

  if (faultKind === 'wear') {
    // True fretting wear oxide band covers inner bore surface: r in [13.0, 17.5], |z| <= 9.5
    const radialDist = Math.abs(r - 15.1);
    const axialExcess = Math.max(0, Math.abs(z) - 8.5);
    const dist = Math.hypot(radialDist, axialExcess);
    const hit = dist <= 3.8;
    return {
      hit,
      distanceMm: Number(dist.toFixed(1)),
      scoreOutOf100: hit ? 100 : Math.max(20, Math.round(100 - dist * 4)),
      clickedPosMm: [Number(x.toFixed(1)), Number(y.toFixed(1)), Number(z.toFixed(1))],
      measuredFeatureZh: hit ? '内孔周向 Fe₂O₃ 氧化微动磨损带 · Ra = 2.8 μm' : '非配合面区域（无微动磨痕）',
      headlineZh: hit
        ? '激光定位命中！已锁定内孔周向微动蠕动磨损带 (ISO 15243 5.2)'
        : `未命中缺陷（距内孔磨损带 ${dist.toFixed(1)} mm）`,
      hintZh: hit
        ? '内孔表面呈红褐色微动氧化磨痕，证实旋转内圈与轴颈配合过松引发周向打滑。'
        : '微动蠕动磨损发生在轴承「内孔配合表面（Ø30 红褐色磨痕带）」，请点击内孔内壁打点！',
    };
  }

  // misalignment / 3-lobe clamping distortion on outer ring perimeter (r ~ 31 mm)
  const radialDist = Math.abs(r - 31.0);
  const hit = radialDist <= 5.5;
  return {
    hit,
    distanceMm: Number(radialDist.toFixed(1)),
    scoreOutOf100: hit ? 100 : Math.max(20, Math.round(100 - radialDist * 4)),
    clickedPosMm: [Number(x.toFixed(1)), Number(y.toFixed(1)), Number(z.toFixed(1))],
    measuredFeatureZh: hit ? '薄壁外圈三阶棱圆弹性变形 · C3 = 14.6 μm（120° 周期）' : '非变形主导区域',
    headlineZh: hit
      ? '激光定位命中！已锁定外圈三爪夹紧三棱圆变形区'
      : `未命中缺陷（距外圈棱圆变形区 ${radialDist.toFixed(1)} mm）`,
    hintZh: hit
      ? '外圈在 120° 三点夹紧力下产生三阶棱圆变形，需用极坐标傅里叶谐波 C3 剥离。'
      : '请点击外圈外缘（橙色 120° 周期力矢量环附近）标定三棱圆变形区！',
  };
}
