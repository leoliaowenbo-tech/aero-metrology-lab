import { describe, it } from 'vitest';
import {
  INSTRUMENT_SPECS, PRESET_WORKPIECES, calculateToleranceBand, evaluateFit,
  sampleTwoPointDiameterMm, computeRoundnessSummary, analyzePolarWaveform,
  sampleDialIndicatorReadingMm, checkInstrumentCapability, sampleRoughnessProfile,
  simulateLimitGaugeCheck, evaluateMeasurementTrial, getStandardToleranceUm,
} from '@/core/metrology';

describe('lead sanity', () => {
  it('GB/T calc used in UI', () => {
    for (const [sym, d] of [['H7',50],['k6',50],['g6',50],['f7',80],['N7',50],['P7',50],['JS7',50],['k6',30],['h9',28],['H7',40]] as const) {
      try {
        const b = calculateToleranceBand(sym as string, d as number);
        console.log(`${sym}@${d}: ES/es=${b.upperUm} EI/ei=${b.lowerUm} IT=${b.toleranceUm} limit=${b.minMm}~${b.maxMm}`);
      } catch(e:any) { console.log(sym, d, 'ERR', e.message); }
    }
    const fit = evaluateFit(50,'H7','k6');
    console.log('H7/k6@50 category=', fit.fitCategory, 'Xmax',fit.xMaxUm,'Xmin',fit.xMinUm,'Ymax',fit.yMaxUm,'Ymin',fit.yMinUm);
    const nh = evaluateFit(62, 'H7', 'h6');
    console.log('housing H7/h6@62 ->', nh.fitCategory, nh.xMinUm, nh.xMaxUm);
    console.log('cap caliper 0.02 vs IT13um', JSON.stringify(checkInstrumentCapability(0.02,13)));
    const wp = PRESET_WORKPIECES.shaft_30_k6_journal;
    console.log('two-pt 30k6 @0.1/0.9', sampleTwoPointDiameterMm(wp,0,0.1).toFixed(4), sampleTwoPointDiameterMm(wp,0,0.9).toFixed(4));
    const tr = PRESET_WORKPIECES.bearing_50_faulty_inner;
    console.log('trilobe amplitude test', tr.trilobeAmplitudeMm);
    const rs = computeRoundnessSummary(wp, 0.5, 180);
    console.log('roundness 30k6', rs.rontMm, rs.minDiameterMm, rs.maxDiameterMm);
  });
  it('roughness claims', () => {
    const s = PRESET_WORKPIECES.shaft_28_h9_rough; // Ra 3.2
    const rec = sampleRoughnessProfile(s, 2.5, 0.5);
    console.log('Ra3.2 with lc2.5 =>', rec.raUm, 'Rz', rec.rzUm, 'Rmax', rec.rmaxUm, 'correct?', rec.isCutoffCorrect);
    const s2 = PRESET_WORKPIECES.shaft_30_k6_journal; // Ra 0.63
    for (const lc of [0.25,0.8,2.5] as const) {
      const r = sampleRoughnessProfile(s2, lc, 0.5);
      console.log(`Ra0.63 with lc=${lc} => Ra=${r.raUm} Rz=${r.rzUm} correct=${r.isCutoffCorrect} recommend=${r.recommendedCutoffMm}`);
    }
  });
  it('limit gauge 40H7 + 30k6', () => {
    const bore = PRESET_WORKPIECES.flange_bore_40_H7_stepped;
    const g = simulateLimitGaugeCheck(bore, calculateToleranceBand('H7',40), 'gentle');
    console.log('H7@40 plug', JSON.stringify({T:g.gauge.goNominalMm, Z:g.gauge.noGoNominalMm, v:g.matingVirtualSizeMm, loc:g.extremeLocalSizeMm, go:g.goPasses, nogo:g.noGoPasses}));
    const sh = PRESET_WORKPIECES.shaft_30_k6_journal;
    const g2 = simulateLimitGaugeCheck(sh, calculateToleranceBand('k6',30), 'gentle');
    console.log('k6@30 snap', JSON.stringify({T:g2.gauge.goNominalMm, Z:g2.gauge.noGoNominalMm, v:g2.matingVirtualSizeMm, loc:g2.extremeLocalSizeMm, go:g2.goPasses, nogo:g2.noGoPasses, pass:g2.passesTaylorPrinciple}));
  });
  it('scoring exploit: wrong reading with wrong verdict', () => {
    // student submits 30.5 mm (garbage) and verdict pass; score?
    const r = evaluateMeasurementTrial({
      workpieceId:'shaft_30_k6_journal', featureId:'x', toolKind:'outside_micrometer_001',
      mode:'outside_diameter', trueDimensionMm:30.009, zeroErrorMm:0, isZeroCalibrated:true,
      isSurfaceCleaned:true, axialTiltDeg:0, lateralOffsetMm:0, abbeTiltDeg:0,
      isLockedBeforeRead:true, studentReadingMm:30.5, studentVerdict:'pass',
      toleranceMinMm:30.002, toleranceMaxMm:30.015, toleranceUm:13,
    });
    console.log('garbage reading score', r.scoreOutOf100, r.diagnosticsZh);
  });
  it('IT9/IT10 checks', () => {
    for (const d of [10,50,100]) console.log('IT9@',d, getStandardToleranceUm(9,d), 'IT10', getStandardToleranceUm(10,d));
  });
});
import { evaluateMeasurementTrial as emt } from '@/core/metrology';
describe('score recheck', () => {
  it('default no-op submission', () => {
    const base:any = { workpieceId:'shaft_30_k6_journal', featureId:'x', toolKind:'outside_micrometer_001',
      mode:'outside_diameter', trueDimensionMm:30.009, zeroErrorMm:0.02, isZeroCalibrated:false,
      isSurfaceCleaned:false, axialTiltDeg:0, lateralOffsetMm:0, abbeTiltDeg:0, isLockedBeforeRead:true,
      studentVerdict:'pass', toleranceMinMm:30.002, toleranceMaxMm:30.015, toleranceUm:13 };
    for (const [label, patch] of [
      ['no reads empty', { studentReadingMm:null }],
      ['reading=true 30.009', { studentReadingMm:30.009 }],
      ['reading=indicated 30.030', { studentReadingMm:30.030 }],
      ['reading 30.5 + pass', { studentReadingMm:30.5 }],
      ['clean cal zero + 30.009', { isZeroCalibrated:true, isSurfaceCleaned:true, studentReadingMm:30.009 }],
    ] as const) { const r = emt({...base, ...(patch as any)}); console.log(label, '=>', r.scoreOutOf100, r.diagnosticsZh.length); }
  });
});
