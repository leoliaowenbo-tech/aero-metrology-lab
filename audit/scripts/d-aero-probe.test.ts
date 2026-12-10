// 审计 D 探针：不改 src/，只调用导出函数复现审计结论中的数值证据。
import { describe, it, expect } from 'vitest';
import {
  calculateToleranceBand,
  evaluateFit,
  getBearingBoreTolerance,
} from '@/core/metrology/gbTolerance';
import {
  simulateBearingFitAssembly,
  analyzePolarWaveform,
  evaluateBearingDiagnosisAttempt,
} from '@/core/metrology/bearingDiagnosis';
import {
  ENGINE_CONDITIONS,
  evaluateStage1Design,
  type Stage1DesignSelection,
} from '@/core/metrology/curriculumMission';
import { PRESET_WORKPIECES, computeRoundnessSummary } from '@/core/metrology/workpieceProfile';

const base: Stage1DesignSelection = {
  engineKind: 'turbofan',
  bearingKind: 'angular_contact',
  bearingClass: 'P5',
  nominalShaftMm: 30,
  shaftToleranceSymbol: 'k6',
  housingToleranceSymbol: 'H7',
  keyKind: 'involute_spline',
  gearKind: 'helical_gear',
  rationaleNote: '',
};

describe('D-audit probe', () => {
  it('1. housingFitEval 名义尺寸硬编码 62 且外圈用 h6', () => {
    const e30 = evaluateStage1Design({ ...base, nominalShaftMm: 30 });
    const e50 = evaluateStage1Design({ ...base, nominalShaftMm: 50 });
    console.log('housing nominal 30 vs 50 :', e30.housingFitEval.nominalMm, e50.housingFitEval.nominalMm);
    console.log('housing hole kind        :', e30.housingFitEval.hole.kind, e30.housingFitEval.hole.symbol);
    console.log('housing "shaft" (=h6)    :', e30.housingFitEval.shaft.kind, e30.housingFitEval.shaft.symbol,
      e30.housingFitEval.shaft.upperUm, e30.housingFitEval.shaft.lowerUm);
    console.log('housing fitCategory      :', e30.housingFitEval.fitCategory, 'xMax', e30.housingFitEval.xMaxUm, 'xMin', e30.housingFitEval.xMinUm);
    expect(e30.housingFitEval.nominalMm).toBe(62);
    expect(e50.housingFitEval.nominalMm).toBe(62);
  });

  it('2. 座孔选项的判定结果（H7/JS7/K7/N7 @62，外圈按 h6）', () => {
    for (const sym of ['H7', 'JS7', 'K7', 'N7']) {
      const e = evaluateStage1Design({ ...base, housingToleranceSymbol: sym });
      const h = e.housingFitEval;
      console.log(`${sym}: ${h.fitCategoryZh}  Xmax=${h.xMaxUm} Xmin=${h.xMinUm} Ymax=${h.yMaxUm} Ymin=${h.yMinUm} score=${e.scoreOutOf100}`);
    }
    // 用正确的 6206 外径 Ø62 与 ΔDmp(P0)=0/-15 复算 H7 / K7 / N7
    for (const sym of ['H7', 'JS7', 'K7', 'N7']) {
      const dmp = calculateToleranceBand('h6', 62); // 仅作占位，下面手动处理
      const hole = calculateToleranceBand(sym, 62);
      const outerUpper = 0, outerLower = -15; // GB/T 307.1 P0 ΔDmp for (50,80]
      const Xmax = hole.upperUm - outerLower;
      const Xmin = hole.lowerUm - outerUpper;
      const Ymax = outerUpper - hole.lowerUm;
      const Ymin = outerLower - hole.upperUm;
      const cat = Xmin >= 0 ? 'clearance' : Ymin >= 0 ? 'interference' : 'transition';
      console.log(`CORRECT ${sym}@62 vs outer 0/-15: ${cat} Xmax=${Xmax} Xmin=${Xmin} Ymax=${Ymax} Ymin=${Ymin} (dmp placeholder tol ${dmp.toleranceUm})`);
    }
  });

  it('3. getBearingBoreTolerance 范围/档位', () => {
    try {
      getBearingBoreTolerance(150, 'P0');
    } catch (err) {
      console.log('>120mm throws:', (err as Error).message);
    }
    for (const nm of [30, 40, 50, 62, 120]) {
      console.log(`Δdmp Ø${nm}: P0 ${getBearingBoreTolerance(nm, 'P0').lowerUm} / P6 ${getBearingBoreTolerance(nm, 'P6').lowerUm} / P5 ${getBearingBoreTolerance(nm, 'P5').lowerUm}`);
    }
  });

  it('4. P0 0/-12μm 的说法 @Ø50 实际是 0/-12，但被当成"内圈内孔"判定时 faulty 件 +8μm 是否被判超差', () => {
    const spec = PRESET_WORKPIECES.bearing_50_faulty_inner;
    const band = getBearingBoreTolerance(spec.nominalDiameterMm, 'P0');
    const actual = spec.nominalDiameterMm + spec.meanDiameterDeviationMm;
    console.log('band min/max', band.minMm, band.maxMm, 'actual mean', actual);
    console.log('mean actual within band?', actual >= band.minMm && actual <= band.maxMm);
    // 是否 meanDiameterDeviationMm 与 toleranceSymbol 在运行时被用于合格性判定？
    console.log('toleranceSymbol of faulty  :', spec.toleranceSymbol);
  });

  it('5. Stage1 组合：真实的 P0/P5 与 k6/m6/n6 的 verdict', () => {
    for (const sym of ['g6', 'h6', 'js6', 'k6', 'm6', 'n6']) {
      for (const cls of ['P0', 'P6', 'P5'] as const) {
        const r = simulateBearingFitAssembly({ nominalBoreMm: 30, accuracyClass: cls, shaftSymbol: sym, loadCase: 'rotating_inner_heavy' });
        console.log(`Ø30 ${sym} + ${cls}: [${r.minInterferenceUm}, ${r.maxInterferenceUm}] um loss ${r.estimatedClearanceLossUm} -> ${r.fitVerdict}`);
      }
    }
  });

  it('6. analyzePolarWaveform 的空环/单点行为', () => {
    const r1 = analyzePolarWaveform([{ angleRad: 0, readingMm: 0.01 }]);
    console.log('single sample ->', r1.tirMm, r1.estimatedFormRontMm, r1.coverageRatio, r1.suspectedSignature);
    const half = analyzePolarWaveform(
      Array.from({ length: 36 }, (_, i) => ({ angleRad: (i / 36) * Math.PI * 2, readingMm: 0.001 * Math.sin(2 * ((i / 36) * Math.PI * 2)) })),
    );
    console.log('half-scan (50% coverage) ->', half.coverageRatio, half.tirMm, half.harmonicsUm);
  });

  it('7. 三棱圆：2点法/3点法对比（V 型块是否实现）', () => {
    const spec = PRESET_WORKPIECES.bearing_50_healthy_inner;
    const tri = { ...spec, trilobeAmplitudeMm: 0.01, ovalityAmplitudeMm: 0 };
    const sum2 = computeRoundnessSummary(tri, 0.5, 180);
    const sumOval = computeRoundnessSummary({ ...tri, trilobeAmplitudeMm: 0, ovalityAmplitudeMm: 0.01 }, 0.5, 180);
    console.log('3lobe 10um: 2pt diam span', (sum2.maxDiameterMm - sum2.minDiameterMm) * 1000, 'um; 2pt diam span oval 10um:', (sumOval.maxDiameterMm - sumOval.minDiameterMm) * 1000, 'um');
  });

  it('8. 诊断评分：选了错误工件时的 expectedFault 判定 / 直径选择', () => {
    const pol = analyzePolarWaveform([]);
    const res = evaluateBearingDiagnosisAttempt({
      workpieceId: 'bearing_50_faulty_inner',
      polarAnalysis: pol,
      studentFaultChoice: 'nd' as never,
      recommendedShaftSymbol: 'k6',
      recommendedBearingClass: 'P5',
      chuckEccentricityUm: 0,
      threeJawOverclampUm: 0,
      // @ts-expect-error 故意测试
    } as never);
    console.log('empty-scan submit score:', res.scoreOutOf100);
    const pol2 = analyzePolarWaveform([]);
    const res2 = evaluateBearingDiagnosisAttempt({
      workpieceId: 'SHAFT_UNKNOWN_id',
      polarAnalysis: pol2,
      studentFaultChoice: 'fatigue_spalling',
      recommendedShaftSymbol: 'k6',
      recommendedBearingClass: 'P5',
      chuckEccentricityUm: 0,
      threeJawOverclampUm: 0,
    });
    console.log('unknown workpiece score:', res2.scoreOutOf100, res2.diagnosticsZh[0]);
  });

  it('9. ENGINE_CONDITIONS 数值打印（供报告引用）', () => {
    console.log(JSON.stringify(ENGINE_CONDITIONS, null, 0).slice(0, 1200));
  });

  it('10. 座孔 30mm 时 Q：H7 @30 是否为 clearance（正确情形应为 H7 与 ΔDmp 0/-10）', () => {
    const f = evaluateFit(30, 'H7', 'h6');
    console.log('H7/h6@30 (错误组合) :', f.fitCategory, f.xMaxUm, f.xMinUm);
  });
});
