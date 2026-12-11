import { describe, expect, it } from 'vitest';
import {
  INITIAL_ASSEMBLY_STATE,
  INSTRUMENT_SPECS,
  PRESET_WORKPIECES,
  TASK1_DESIGN_STEPS,
  TASK2_DIAGNOSIS_STEPS,
  analyzePolarWaveform,
  calculateToleranceBand,
  checkBearingMountAttempt,
  checkInstrumentCapability,
  checkSequentialMountOrder,
  computeBearingFaultFrequencies,
  computeBearingThermalExpansionUm,
  computeDialIndicatorKinematics,
  computeMicrometerKinematics,
  computeOverallCurriculumSummary,
  computeRoundnessSummary,
  decomposeScaleReading,
  evaluate3DDefectPin,
  evaluateBearingDiagnosisAttempt,
  evaluateFit,
  evaluateHiddenAssemblyPath,
  evaluateMeasurementTrial,
  evaluateSpectrumCursorDiagnosis,
  evaluateStage1Design,
  evaluateStage2Progress,
  evaluateTestBenchRun,
  generateEnvelopeSpectrum,
  getBearingBoreTolerance,
  projectPointOntoHiddenPath,
  resolveAssemblyBlueprintUrl,
  sampleDialIndicatorReadingMm,
  sampleRoughnessProfile,
  sampleTwoPointDiameterMm,
  simulateBearingFitAssembly,
  simulateLimitGaugeCheck,
  simulateMeasurementPhysics,
} from '../index';

describe('vernierMath', () => {
  it('decomposes 0.02 mm vernier caliper readings cleanly without float drift', () => {
    const spec = INSTRUMENT_SPECS.vernier_caliper_002;
    const dec = decomposeScaleReading(24.68, spec);
    expect(dec.totalTicks).toBe(1234);
    expect(dec.mainScaleMm).toBe(24);
    expect(dec.coincidentLine).toBe(34);
    expect(dec.fractionalMm).toBeCloseTo(0.68, 6);
    expect(dec.indicatedMm).toBeCloseTo(24.68, 6);
  });

  it('handles negative zero error cleanly via positive modulo', () => {
    const spec = INSTRUMENT_SPECS.vernier_caliper_002;
    const dec = decomposeScaleReading(-0.04, spec);
    expect(dec.totalTicks).toBe(-2);
    expect(dec.coincidentLine).toBe(48);
    expect(dec.indicatedMm).toBeCloseTo(-0.04, 6);
  });

  it('computes micrometer half-mm sleeve marks and thimble rotation accurately', () => {
    const spec = INSTRUMENT_SPECS.outside_micrometer_001;
    const k1 = computeMicrometerKinematics(12.37, spec);
    expect(k1.halfMmExposed).toBe(false);
    expect(k1.decomposition.coincidentLine).toBe(37);
    expect(k1.thimbleAngleRad).toBeCloseTo((12.37 / 0.5) * Math.PI * 2, 6);

    const k2 = computeMicrometerKinematics(12.87, spec);
    expect(k2.halfMmExposed).toBe(true);
    expect(k2.decomposition.coincidentLine).toBe(37);
  });

  it('computes dial indicator plunger stroke and bezel offset', () => {
    const kin = computeDialIndicatorKinematics(2.35, 2.0);
    expect(kin.indicatedMm).toBeCloseTo(0.35, 6);
    expect(kin.decomposition.coincidentLine).toBe(35);
    expect(kin.revNeedleAngleRad).toBeCloseTo((2.35 / 10) * Math.PI * 2, 6);
  });

  it('models axial tilt cosine error (> D) and bore chord error (< D) accurately', () => {
    const mic = INSTRUMENT_SPECS.inside_micrometer_001;

    // Pure axial tilt increases apparent diameter: D / cos(theta)
    const tilted = simulateMeasurementPhysics({
      spec: mic,
      mode: 'inside_bore',
      trueDimensionMm: 50.0,
      zeroErrorMm: 0,
      isZeroCalibrated: true,
      axialTiltDeg: 5.0,
      lateralOffsetMm: 0,
      abbeTiltDeg: 0,
      isLockedBeforeRead: true,
    });
    expect(tilted.errorBreakdownMm.cosineTiltErrorMm).toBeGreaterThan(0.18);
    expect(tilted.rawIndicatedMm).toBeGreaterThan(50.0);

    // Pure lateral chord offset inside a bore decreases chord: 2*sqrt(R^2 - e^2)
    const offCenter = simulateMeasurementPhysics({
      spec: mic,
      mode: 'inside_bore',
      trueDimensionMm: 50.0,
      zeroErrorMm: 0,
      isZeroCalibrated: true,
      axialTiltDeg: 0,
      lateralOffsetMm: 2.0,
      abbeTiltDeg: 0,
      isLockedBeforeRead: true,
    });
    expect(offCenter.errorBreakdownMm.chordOffsetErrorMm).toBeLessThan(-0.15);
    expect(offCenter.rawIndicatedMm).toBeLessThan(50.0);
  });

  it('injects uncalibrated zero error and unlocked caliper slip when student skips steps', () => {
    const cal = INSTRUMENT_SPECS.vernier_caliper_002;
    const sloppy = simulateMeasurementPhysics({
      spec: cal,
      mode: 'outside_diameter',
      trueDimensionMm: 30.0,
      zeroErrorMm: 0.04,
      isZeroCalibrated: false,
      axialTiltDeg: 0,
      lateralOffsetMm: 0,
      abbeTiltDeg: 0,
      isLockedBeforeRead: false,
      unlockedSlipMm: 0.06,
    });
    expect(sloppy.errorBreakdownMm.zeroOffsetBiasMm).toBeCloseTo(0.04, 6);
    expect(sloppy.errorBreakdownMm.unlockSlipErrorMm).toBeCloseTo(0.06, 6);
    expect(sloppy.decomposition.indicatedMm).toBeCloseTo(30.1, 6);
  });
});

describe('gbTolerance', () => {
  it('computes 50 H7/k6 transition fit per GB/T 1800.1-2009', () => {
    const fit = evaluateFit(50, 'H7', 'k6');
    expect(fit.hole.upperUm).toBe(25);
    expect(fit.hole.lowerUm).toBe(0);
    expect(fit.shaft.lowerUm).toBe(2);
    expect(fit.shaft.upperUm).toBe(18);
    expect(fit.fitCategory).toBe('transition');
    expect(fit.xMaxUm).toBe(23);
    expect(fit.yMaxUm).toBe(18);
  });

  it('enforces GB/T 1800.1 special rule where shaft k8 has ei = 0', () => {
    const k6 = calculateToleranceBand('k6', 50);
    const k8 = calculateToleranceBand('k8', 50);
    expect(k6.lowerUm).toBe(2);
    expect(k8.lowerUm).toBe(0);
    expect(k8.upperUm).toBe(39);
  });

  it('computes 30 H7/f6 clearance fit accurately', () => {
    const fit = evaluateFit(30, 'H7', 'f6');
    expect(fit.hole.upperUm).toBe(21);
    expect(fit.shaft.upperUm).toBe(-20);
    expect(fit.shaft.lowerUm).toBe(-33);
    expect(fit.fitCategory).toBe('clearance');
    expect(fit.xMinUm).toBe(20);
    expect(fit.xMaxUm).toBe(54);
  });

  it('returns GB/T 307.1 / ISO 492 bearing bore tolerances (P0/P6/P5)', () => {
    const b15 = getBearingBoreTolerance(15, 'P0');
    expect(b15.upperUm).toBe(0);
    expect(b15.lowerUm).toBe(-8);

    const b50p0 = getBearingBoreTolerance(50, 'P0');
    expect(b50p0.lowerUm).toBe(-12);

    const b50p5 = getBearingBoreTolerance(50, 'P5');
    expect(b50p5.lowerUm).toBe(-8);
  });

  it('flags vernier caliper as incapable for IT5/IT6 tight tolerances', () => {
    const check = checkInstrumentCapability(0.02, 13); // 0.02mm caliper on 30k6 (13 um)
    expect(check.compatible).toBe(false);
    expect(check.ratio).toBeGreaterThan(1);

    const micCheck = checkInstrumentCapability(0.001, 13);
    expect(micCheck.compatible).toBe(true);
  });
});

describe('workpieceProfile', () => {
  it('detects spalling pit and wear band in faulty bearing inner ring', () => {
    const bearing = PRESET_WORKPIECES.bearing_50_faulty_inner;
    const summary = computeRoundnessSummary(bearing, 0.52, 360);
    // Spall pit depth 0.09 mm + wear + ovality creates large roundness/TIR error
    expect(summary.rontMm).toBeGreaterThan(0.08);
    expect(summary.tirMm).toBeGreaterThan(0.08);

    // Dial indicator probe aligned over spall pit (centerAngleRad = 3.4) sees sharp negative dip
    const normalReading = sampleDialIndicatorReadingMm(bearing, 0, 1.8, 0.52);
    const spallReading = sampleDialIndicatorReadingMm(bearing, 0, 3.4, 0.52);
    expect(spallReading).toBeLessThan(normalReading - 0.06);
  });

  it('reflects ovality in 2-point diameter while canceling pure eccentricity', () => {
    const shaft = PRESET_WORKPIECES.shaft_30_k6_journal;
    const d0 = sampleTwoPointDiameterMm(shaft, shaft.ovalityPhaseRad, 0.5);
    const d90 = sampleTwoPointDiameterMm(shaft, shaft.ovalityPhaseRad + Math.PI / 2, 0.5);
    // 2*ovalityAmplitude * 2 = 0.010 mm difference between major and minor axis
    expect(d0 - d90).toBeCloseTo(4 * shaft.ovalityAmplitudeMm, 3);
  });
});

describe('telemetryBus evaluator', () => {
  it('diagnoses multiple free-trial mistakes and deducts score objectively', () => {
    const sloppy = evaluateMeasurementTrial({
      workpieceId: 'shaft_30_k6_journal',
      featureId: 'journal',
      toolKind: 'vernier_caliper_002',
      mode: 'outside_diameter',
      trueDimensionMm: 30.009,
      zeroErrorMm: 0.04,
      isZeroCalibrated: false,
      axialTiltDeg: 4.5,
      lateralOffsetMm: 0,
      abbeTiltDeg: 0,
      isLockedBeforeRead: false,
      unlockedSlipMm: 0.04,
      studentReadingMm: 30.18,
      toleranceUm: 13,
    });
    expect(sloppy.diagnosticsZh.length).toBeGreaterThanOrEqual(4);
    expect(sloppy.scoreOutOf100).toBeLessThan(65);
  });

  it('awards full score for proper calibration, alignment, capable tool, and exact reading', () => {
    const clean = evaluateMeasurementTrial({
      workpieceId: 'shaft_30_k6_journal',
      featureId: 'journal',
      toolKind: 'outside_micrometer_001',
      mode: 'outside_diameter',
      trueDimensionMm: 30.01,
      zeroErrorMm: 0.02,
      isZeroCalibrated: true,
      axialTiltDeg: 0.1,
      lateralOffsetMm: 0,
      abbeTiltDeg: 0,
      isLockedBeforeRead: true,
      studentReadingMm: 30.01,
      toleranceUm: 30,
    });
    expect(clean.scoreOutOf100).toBe(100);
    expect(clean.readingErrorMm).toBe(0);
  });

  it('evaluates GB/T conformity verdicts (pass vs scrap bore) and axial taper', () => {
    const rough = PRESET_WORKPIECES.shaft_28_h9_rough;
    const dLeft = sampleTwoPointDiameterMm(rough, 0, 0.1);
    const dRight = sampleTwoPointDiameterMm(rough, 0, 0.9);
    expect(dRight - dLeft).toBeGreaterThan(0.008);

    const scrap = PRESET_WORKPIECES.flange_bore_40_H7_stepped;
    const wrongPass = evaluateMeasurementTrial({
      workpieceId: scrap.id,
      featureId: 'bore_40',
      toolKind: 'vernier_caliper_002',
      mode: 'inside_bore',
      trueDimensionMm: 40.036,
      zeroErrorMm: 0,
      isZeroCalibrated: true,
      isSurfaceCleaned: false,
      axialTiltDeg: 0,
      lateralOffsetMm: 0,
      abbeTiltDeg: 0,
      isLockedBeforeRead: true,
      studentReadingMm: 40.04,
      studentVerdict: 'pass',
      toleranceMinMm: 40.0,
      toleranceMaxMm: 40.025,
      toleranceUm: 25,
    });
    expect(wrongPass.trueConformity).toBe(false);
    expect(wrongPass.diagnosticsZh.some((d) => d.includes('合格性判研有误'))).toBe(true);
    expect(wrongPass.diagnosticsZh.some((d) => d.includes('未清洁'))).toBe(true);

    const rightReject = evaluateMeasurementTrial({
      workpieceId: scrap.id,
      featureId: 'bore_40',
      toolKind: 'bore_gauge_001',
      mode: 'inside_bore',
      trueDimensionMm: 40.036,
      zeroErrorMm: 0,
      isZeroCalibrated: true,
      isSurfaceCleaned: true,
      axialTiltDeg: 0,
      lateralOffsetMm: 0,
      abbeTiltDeg: 0,
      isLockedBeforeRead: true,
      studentReadingMm: 40.04,
      studentVerdict: 'reject',
      toleranceMinMm: 40.0,
      toleranceMaxMm: 40.025,
      toleranceUm: 25,
    });
    expect(rightReject.trueConformity).toBe(false);
    expect(rightReject.scoreOutOf100).toBe(100);
  });
});

describe('bearingDiagnosis Phase 2', () => {
  it('separates spalling pit spikes vs 3-jaw chuck trilobe distortion via polar DFT', () => {
    const faulty = PRESET_WORKPIECES.bearing_50_faulty_inner;
    const faultSamples = Array.from({ length: 72 }, (_, i) => {
      const angleRad = (i / 72) * Math.PI * 2;
      return {
        angleRad,
        readingMm: sampleDialIndicatorReadingMm(faulty, angleRad, Math.PI, 0.52),
      };
    });
    const spallAnalysis = analyzePolarWaveform(faultSamples);
    expect(spallAnalysis.coverageRatio).toBe(1);
    expect(spallAnalysis.suspectedSignature).toBe('spall_pit');
    expect(Math.abs(spallAnalysis.maxNegativeSpikeMm)).toBeGreaterThan(0.06);

    // Healthy bearing mounted with heavy 3-jaw over-clamping (12 μm C3 trilobe)
    const healthy = PRESET_WORKPIECES.bearing_50_healthy_inner;
    const clampedSamples = Array.from({ length: 72 }, (_, i) => {
      const angleRad = (i / 72) * Math.PI * 2;
      const base = sampleDialIndicatorReadingMm(healthy, angleRad, Math.PI, 0.5);
      const trilobe = 0.012 * Math.cos(3 * angleRad);
      return { angleRad, readingMm: base + trilobe };
    });
    const clampAnalysis = analyzePolarWaveform(clampedSamples);
    expect(clampAnalysis.suspectedSignature).toBe('trilobe_chatter');
    expect(clampAnalysis.harmonicsUm.c3TrilobeUm).toBeGreaterThan(10);
  });

  it('simulates rotating inner-ring bearing-shaft fit failures and scores root-cause attempts', () => {
    const tooLoose = simulateBearingFitAssembly({
      nominalBoreMm: 50,
      accuracyClass: 'P0',
      shaftSymbol: 'g6',
      loadCase: 'rotating_inner_heavy',
    });
    expect(tooLoose.fitVerdict).toBe('too_loose_creep');

    const tooTight = simulateBearingFitAssembly({
      nominalBoreMm: 50,
      accuracyClass: 'P0',
      shaftSymbol: 'n6',
      loadCase: 'rotating_inner_heavy',
    });
    expect(tooTight.fitVerdict).toBe('excessive_interference_spall');

    const optimal = simulateBearingFitAssembly({
      nominalBoreMm: 50,
      accuracyClass: 'P5',
      shaftSymbol: 'k6',
      loadCase: 'rotating_inner_heavy',
    });
    expect(optimal.fitVerdict).toBe('optimal');

    const faulty = PRESET_WORKPIECES.bearing_50_faulty_inner;
    const samples = Array.from({ length: 72 }, (_, i) => {
      const angleRad = (i / 72) * Math.PI * 2;
      return {
        angleRad,
        readingMm: sampleDialIndicatorReadingMm(faulty, angleRad, Math.PI, 0.52),
      };
    });
    const polar = analyzePolarWaveform(samples);
    const evalGood = evaluateBearingDiagnosisAttempt({
      workpieceId: faulty.id,
      polarAnalysis: polar,
      studentFaultChoice: 'fatigue_spalling',
      recommendedShaftSymbol: 'k6',
      recommendedBearingClass: 'P5',
      chuckEccentricityUm: 0,
      threeJawOverclampUm: 0,
    });
    expect(evalGood.isCorrectFault).toBe(true);
    expect(evalGood.scoreOutOf100).toBe(100);
  });
});

describe('limitGauge & roughnessProfilometry', () => {
  it('enforces Taylor Principle for Go/No-Go plug and snap gauges (GB/T 1957)', () => {
    const shaft28 = PRESET_WORKPIECES.shaft_28_h9_rough;
    const band28h9 = calculateToleranceBand('h9', 28);
    const snapRes = simulateLimitGaugeCheck(shaft28, band28h9, 'gentle');
    expect(snapRes.gauge.gaugeType).toBe('snap');
    expect(snapRes.goPasses).toBe(true);
    expect(snapRes.noGoPasses).toBe(false);
    expect(snapRes.passesTaylorPrinciple).toBe(true);

    // Oversize Ø40 H7 bore (40.036 mm > 40.025 mm) lets No-Go (Z) pass -> scrap!
    const bore40 = PRESET_WORKPIECES.flange_bore_40_H7_stepped;
    const band40H7 = calculateToleranceBand('H7', 40);
    const plugRes = simulateLimitGaugeCheck(bore40, band40H7, 'gentle');
    expect(plugRes.gauge.gaugeType).toBe('plug');
    expect(plugRes.goPasses).toBe(true);
    expect(plugRes.noGoPasses).toBe(true);
    expect(plugRes.passesTaylorPrinciple).toBe(false);
  });

  it('computes stylus Ra/Rz and flags wrong GB/T 10610 cutoff filter selection', () => {
    const roughShaft = PRESET_WORKPIECES.shaft_28_h9_rough; // Ra = 3.2 μm -> needs λc = 2.5 mm
    const rightCutoff = sampleRoughnessProfile(roughShaft, 2.5, 0.5);
    expect(rightCutoff.isCutoffCorrect).toBe(true);
    expect(rightCutoff.raUm).toBeGreaterThan(2.2);

    const wrongShortCutoff = sampleRoughnessProfile(roughShaft, 0.25, 0.5);
    expect(wrongShortCutoff.isCutoffCorrect).toBe(false);
    expect(wrongShortCutoff.raUm).toBeLessThan(rightCutoff.raUm);
  });
});

describe('curriculumMission guided pipeline', () => {
  it('evaluates Stage 1 optimal vs suboptimal aerospace spindle selections causally', () => {
    const optimalSel = {
      engineKind: 'turbofan' as const,
      bearingKind: 'angular_contact' as const,
      bearingClass: 'P5' as const,
      nominalShaftMm: 30,
      shaftToleranceSymbol: 'k6',
      housingToleranceSymbol: 'H7',
      keyKind: 'involute_spline' as const,
      gearKind: 'helical_gear' as const,
      rationaleNote: '高速涡扇主轴受双向推力与斜齿轮轴向力，选P5角接触球轴承+k6过盈防蠕动+花键定心传扭。',
    };
    const evalOpt = evaluateStage1Design(optimalSel);
    expect(evalOpt.scoreOutOf100).toBe(100);
    expect(evalOpt.blueprintImageUrl).toBe('/bearing-fit.svg');
    expect(evalOpt.findingsZh.every((f) => f.status === 'pass')).toBe(true);

    const flawedSel = {
      engineKind: 'turbojet' as const,
      bearingKind: 'tapered_roller' as const,
      bearingClass: 'P0' as const,
      nominalShaftMm: 30,
      shaftToleranceSymbol: 'g6',
      housingToleranceSymbol: 'N7',
      keyKind: 'flat_key' as const,
      gearKind: 'spur_gear' as const,
      rationaleNote: '',
    };
    const evalFlawed = evaluateStage1Design(flawedSel);
    expect(evalFlawed.scoreOutOf100).toBeLessThan(40);
    expect(evalFlawed.findingsZh.some((f) => f.status === 'error')).toBe(true);
    expect(resolveAssemblyBlueprintUrl({
      ...flawedSel,
      shaftToleranceSymbol: 'k6',
      keyKind: 'involute_spline',
    })).toBe('/bearing-tapered.svg');
  });

  it('tracks Stage 2 3-work-order progress and computes 100-pt weighted Stage 4 deliverable rubric', () => {
    const emptyProgress = evaluateStage2Progress([]);
    expect(emptyProgress.every((t) => !t.completed)).toBe(true);

    const mockAttempts = [
      {
        id: 'a1',
        timestamp: 1700000001,
        ...evaluateMeasurementTrial({
          workpieceId: 'shaft_30_k6_journal',
          featureId: 'od_30_k6',
          toolKind: 'outside_micrometer_001',
          mode: 'outside_diameter',
          trueDimensionMm: 30.009,
          zeroErrorMm: 0,
          isZeroCalibrated: true,
          isSurfaceCleaned: true,
          axialTiltDeg: 0,
          lateralOffsetMm: 0,
          abbeTiltDeg: 0,
          isLockedBeforeRead: true,
          studentReadingMm: 30.01,
          studentVerdict: 'pass',
          toleranceMinMm: 30.002,
          toleranceMaxMm: 30.015,
          toleranceUm: 13,
        }),
      },
      {
        id: 'a2',
        timestamp: 1700000002,
        ...evaluateMeasurementTrial({
          workpieceId: 'flange_bore_40_H7_stepped',
          featureId: 'bore_40_H7',
          toolKind: 'limit_gauge',
          mode: 'inside_bore',
          trueDimensionMm: 40.036,
          zeroErrorMm: 0,
          isZeroCalibrated: true,
          isSurfaceCleaned: true,
          axialTiltDeg: 0,
          lateralOffsetMm: 0,
          abbeTiltDeg: 0,
          isLockedBeforeRead: true,
          studentReadingMm: 40.036,
          studentVerdict: 'reject',
          toleranceMinMm: 40.0,
          toleranceMaxMm: 40.025,
          toleranceUm: 25,
        }),
      },
      {
        id: 'a3',
        timestamp: 1700000003,
        ...evaluateMeasurementTrial({
          workpieceId: 'shaft_28_h9_rough',
          featureId: 'od_28_h9',
          toolKind: 'roughness_profilometer',
          mode: 'length_step',
          trueDimensionMm: 3.12,
          zeroErrorMm: 0,
          isZeroCalibrated: true,
          isSurfaceCleaned: true,
          axialTiltDeg: 0,
          lateralOffsetMm: 0,
          abbeTiltDeg: 0,
          isLockedBeforeRead: true,
          studentReadingMm: 3.12,
          studentVerdict: 'pass',
          toleranceMinMm: 0,
          toleranceMaxMm: 3.2,
          toleranceUm: 3200,
        }),
      },
    ];

    const fullProgress = evaluateStage2Progress(mockAttempts);
    expect(fullProgress.every((t) => t.completed)).toBe(true);

    const s1 = evaluateStage1Design({
      engineKind: 'turbofan',
      bearingKind: 'angular_contact',
      bearingClass: 'P5',
      nominalShaftMm: 30,
      shaftToleranceSymbol: 'k6',
      housingToleranceSymbol: 'H7',
      keyKind: 'involute_spline',
      gearKind: 'helical_gear',
      rationaleNote: '测试完成',
    });

    const faulty = PRESET_WORKPIECES.bearing_50_faulty_inner;
    const polar = analyzePolarWaveform(
      Array.from({ length: 72 }, (_, i) => ({
        angleRad: (i / 72) * Math.PI * 2,
        readingMm: sampleDialIndicatorReadingMm(faulty, (i / 72) * Math.PI * 2, Math.PI, 0.52),
      })),
    );
    const s3 = evaluateBearingDiagnosisAttempt({
      workpieceId: faulty.id,
      polarAnalysis: polar,
      studentFaultChoice: 'fatigue_spalling',
      recommendedShaftSymbol: 'k6',
      recommendedBearingClass: 'P5',
      chuckEccentricityUm: 0,
      threeJawOverclampUm: 0,
    });

    const summary = computeOverallCurriculumSummary(s1, fullProgress, s3);
    expect(summary.isAllStagesCompleted).toBe(true);
    expect(summary.totalWeightedScore).toBeGreaterThanOrEqual(98);
    expect(summary.gradeLabelZh).toBe('优秀 (A)');
  });

  it('preserves strict 6-step Task 1 + 5-step Task 2 workflow and exact 6205 bearing fault frequencies', () => {
    expect(TASK1_DESIGN_STEPS).toHaveLength(6);
    expect(TASK2_DIAGNOSIS_STEPS).toHaveLength(5);

    const freq900 = computeBearingFaultFrequencies(900, 'pitting', 'outer');
    expect(freq900.shaftFreqHz).toBe(15.0);
    expect(freq900.ftfHz).toBe(6.0);
    expect(freq900.bpfoHz).toBe(53.8);
    expect(freq900.bpfiHz).toBe(81.2);
    expect(freq900.twoBsfHz).toBe(70.7);
    expect(freq900.activeFaultChannel).toBe('BPFO');
  });

  it('enforces induction-heater shrink-fit expansion and physical 12,000 rpm test-bench fault modes', () => {
    const evalOpt = evaluateStage1Design({
      engineKind: 'turbofan',
      bearingKind: 'angular_contact',
      bearingClass: 'P5',
      nominalShaftMm: 30,
      shaftToleranceSymbol: 'k6',
      housingToleranceSymbol: 'H7',
      keyKind: 'involute_spline',
      gearKind: 'helical_gear',
      rationaleNote: '',
    });

    expect(computeBearingThermalExpansionUm(30, 110)).toBeCloseTo(31.05, 1);
    expect(checkBearingMountAttempt(evalOpt, 20).allowed).toBe(false);
    expect(checkBearingMountAttempt(evalOpt, 110).allowed).toBe(true);

    const slipRun = evaluateTestBenchRun(evalOpt, {
      ...INITIAL_ASSEMBLY_STATE,
      bearingInstalled: true,
      mb6Installed: true,
      km6Installed: true,
      km6TorqueNm: 35,
      torqueKeyInstalled: false,
      gearInstalled: true,
    });
    expect(slipRun.passed).toBe(false);
    expect(slipRun.faultCode).toBe('GEAR_SLIP_NO_TORQUE');

    const walkRun = evaluateTestBenchRun(evalOpt, {
      ...INITIAL_ASSEMBLY_STATE,
      bearingInstalled: true,
      mb6Installed: true,
      km6Installed: true,
      km6TorqueNm: 5,
      torqueKeyInstalled: true,
      gearInstalled: true,
    });
    expect(walkRun.faultCode).toBe('AXIAL_WALKOUT');

    const passRun = evaluateTestBenchRun(evalOpt, {
      ...INITIAL_ASSEMBLY_STATE,
      bearingTempC: 110,
      bearingInstalled: true,
      mb6Installed: true,
      km6Installed: true,
      km6TorqueNm: 35,
      torqueKeyInstalled: true,
      gearInstalled: true,
    });
    expect(passRun.passed).toBe(true);
    expect(passRun.faultCode).toBe('PASS');
    expect(passRun.targetRpm).toBe(12000);
  });

  it('models IEPE sensor placement SNR attenuation and evaluates FFT cursor peak diagnosis', () => {
    const topSpec = generateEnvelopeSpectrum({
      rpm: 900,
      faultKind: 'pitting',
      trueFaultSite: 'outer',
      sensorMount: 'pedestal_top',
      bncConnected: true,
    });
    const remoteSpec = generateEnvelopeSpectrum({
      rpm: 900,
      faultKind: 'pitting',
      trueFaultSite: 'outer',
      sensorMount: 'bed_remote',
      bncConnected: true,
    });
    expect(topSpec.peakFreqHz).toBe(54); // 53.8 Hz BPFO bin
    expect(topSpec.snrDb).toBeGreaterThan(remoteSpec.snrDb + 12);

    const openCircuit = evaluateSpectrumCursorDiagnosis({
      rpm: 900,
      faultKind: 'pitting',
      trueFaultSite: 'outer',
      sensorMount: 'pedestal_top',
      bncConnected: false,
      cursorHz: 54,
      studentFaultSite: 'outer',
    });
    expect(openCircuit.passed).toBe(false);
    expect(openCircuit.scoreOutOf100).toBe(0);

    const passDiag = evaluateSpectrumCursorDiagnosis({
      rpm: 900,
      faultKind: 'pitting',
      trueFaultSite: 'outer',
      sensorMount: 'pedestal_top',
      bncConnected: true,
      cursorHz: 54,
      studentFaultSite: 'outer',
    });
    expect(passDiag.passed).toBe(true);
    expect(passDiag.scoreOutOf100).toBe(100);
    expect(passDiag.measuredOrderRatio).toBeCloseTo(3.6, 1);
  });

  it('enforces hidden front-coaxial assembly path, single-end order, and SKF 120°C limit', () => {
    // Hidden path must pass through dead-ahead front entry [0, 0, +68] at t=0.48 before entering shaft
    const midBearing = evaluateHiddenAssemblyPath('bearing', 0.48);
    expect(midBearing.pos[0]).toBeCloseTo(0, 1);
    expect(midBearing.pos[2]).toBeCloseTo(68, 1);
    expect(midBearing.rotY).toBeCloseTo(0, 2);

    const endGear = evaluateHiddenAssemblyPath('gear', 1.0);
    expect(endGear.pos[0]).toBe(0);
    expect(endGear.pos[2]).toBe(-26);
    expect(projectPointOntoHiddenPath('gear', [0, 0, 10])).toBeGreaterThan(0.7);

    // Single-end assembly order: bearing blocked until gear is installed; km6 blocked until mb6 installed
    expect(checkSequentialMountOrder('bearing', INITIAL_ASSEMBLY_STATE).allowed).toBe(false);
    expect(
      checkSequentialMountOrder('bearing', { ...INITIAL_ASSEMBLY_STATE, gearInstalled: true }).allowed,
    ).toBe(true);
    expect(checkSequentialMountOrder('km6', { ...INITIAL_ASSEMBLY_STATE, bearingInstalled: true }).allowed).toBe(false);

    // SKF >120°C overheat tempering failure
    const evalOpt = evaluateStage1Design({
      engineKind: 'turbofan',
      bearingKind: 'angular_contact',
      bearingClass: 'P5',
      nominalShaftMm: 30,
      shaftToleranceSymbol: 'k6',
      housingToleranceSymbol: 'H7',
      keyKind: 'involute_spline',
      gearKind: 'helical_gear',
      rationaleNote: '',
    });
    const overheatedRun = evaluateTestBenchRun(evalOpt, {
      ...INITIAL_ASSEMBLY_STATE,
      bearingTempC: 135,
      bearingOverheated: true,
      torqueKeyInstalled: true,
      gearInstalled: true,
      bearingInstalled: true,
      mb6Installed: true,
      km6Installed: true,
      km6TorqueNm: 35,
    });
    expect(overheatedRun.passed).toBe(false);
    expect(overheatedRun.faultCode).toBe('BEARING_OVERHEAT_TEMPERED');
  });

  it('evaluates 3D bearing defect laser-pinning hits and misses accurately', () => {
    // Pitting spall at [0, -25.4, 0]
    expect(evaluate3DDefectPin('pitting', [1.2, -24.5, 0.5]).hit).toBe(true);
    expect(evaluate3DDefectPin('pitting', [0, 25.0, 0]).hit).toBe(false);

    // Inner bore fretting wear at r=15.1
    expect(evaluate3DDefectPin('wear', [15.0, 0, 2.0]).hit).toBe(true);
    expect(evaluate3DDefectPin('wear', [30.5, 0, 0]).hit).toBe(false);

    // Outer ring 3-lobe clamping distortion at r=31.0
    expect(evaluate3DDefectPin('misalignment', [31.0, 0, 0]).hit).toBe(true);
    expect(evaluate3DDefectPin('misalignment', [15.0, 0, 0]).hit).toBe(false);
  });
});
