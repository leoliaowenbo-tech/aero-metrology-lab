import { describe, it } from 'vitest';
import { calculateToleranceBand, evaluateFit, getBearingBoreTolerance, PRESET_WORKPIECES, sampleRoughnessProfile, evaluateMeasurementTrial } from '@/core/metrology';
describe('k-rule', () => {
  it('k8..k11 holes use bakøt', () => {
    for (const d of [10, 30, 50, 100]) {
      for (const g of [6,7,8,9,10,11]) {
        const b = calculateToleranceBand(`k${g}`, d);
        console.log(`k${g}@${d}: ei=${b.lowerUm} es=${b.upperUm} IT=${b.toleranceUm}`);
      }
      console.log('---');
    }
  });
  it('hole k', () => {
    for (const g of [6,7,8]) { const b = calculateToleranceBand(`K${g}`, 50); console.log(`K${g}@50 ES=${b.upperUm} EI=${b.lowerUm}`); }
    // GB/T1800.2: K7@50 = +7/-18 ; K6@50 = +4/-12 ; K8@50 = +14/-25
  });
  it('bearing 50 P0', () => {
    const b = getBearingBoreTolerance(50,'P0'); console.log('P0@50', b.upperUm, b.lowerUm);
    const b2 = getBearingBoreTolerance(50,'P5'); console.log('P5@50', b2.upperUm, b2.lowerUm);
    const b3 = getBearingBoreTolerance(50,'P6'); console.log('P6@50', b3.upperUm, b3.lowerUm);
    const b4 = getBearingBoreTolerance(120,'P0'); console.log('P0@120', b4.upperUm, b4.lowerUm);
  });
  it('roughness h9 vs roughness_ra target', () => {
    const s = PRESET_WORKPIECES.shaft_28_h9_rough;
    const r = sampleRoughnessProfile(s, 2.5, 0.5);
    console.log('Ra3.2 lc2.5 =>', r.raUm, 'target', s.roughnessRaUm, 'relative err %', ((r.raUm-s.roughnessRaUm)/s.roughnessRaUm*100).toFixed(1));
  });
  it('student reading only reachable when interactions skipped?', () => {
    // if student does NOT touch anything, submitted reading 30.009 with defaults:
    const r = evaluateMeasurementTrial({
      workpieceId:'shaft_30_k6_journal', featureId:'x', toolKind:'outside_micrometer_001',
      mode:'outside_diameter', trueDimensionMm:30.009, zeroErrorMm:0.02, isZeroCalibrated:false,
      isSurfaceCleaned:false, axialTiltDeg:0, lateralOffsetMm:0, abbeTiltDeg:0,
      isLockedBeforeRead:true, studentReadingMm:30.009, studentVerdict:'pass',
      toleranceMinMm:30.002, toleranceMaxMm:30.015, toleranceUm:13,
    });
    console.log('no-op submission score', r.scoreOutOf100, r.diagnosticsZh);
  });
});
