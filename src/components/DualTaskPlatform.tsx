'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  FileImage,
  Layers,
  Pause,
  Play,
  Scissors,
  Tag,
  ZoomIn,
} from 'lucide-react';
import {
  INITIAL_ASSEMBLY_STATE,
  SENSOR_MOUNT_SPECS,
  TASK1_DESIGN_STEPS,
  TASK2_DIAGNOSIS_STEPS,
  analyzePolarWaveform,
  buildStage1SelectionFromSteps,
  computeBearingFaultFrequencies,
  computeBearingThermalExpansionUm,
  computeOverallCurriculumSummary,
  evaluate3DDefectPin,
  evaluateBearingDiagnosisAttempt,
  evaluateSpectrumCursorDiagnosis,
  evaluateStage1Design,
  evaluateStage2Progress,
  evaluateTestBenchRun,
  generateEnvelopeSpectrum,
  mapTask2ToolChoiceToInstrument,
  sampleDialIndicatorReadingMm,
  PRESET_WORKPIECES,
  useMetrologyStore,
  type ActiveModuleKind,
  type AssemblyPartId,
  type AssemblyWorkbenchState,
  type BearingAccuracyClass,
  type BearingFaultSite,
  type BearingStructureKind,
  type DefectPinEvalResult,
  type EngineSpindleKind,
  type SensorMountLocation,
  type SpectrumCursorDiagnosisResult,
  type Task2FaultKind,
  type TestBenchRunResult,
  type TorqueKeyKind,
  type TransmissionGearKind,
} from '@/core/metrology';
import { AssemblyBlueprintSvg } from './AssemblyBlueprintSvg';
import { StepEngineeringBlueprintSvg } from './StepEngineeringBlueprintSvg';
import { Task2BlueprintSvg } from './Task2BlueprintSvg';
import {
  DecisionConsolePanel,
  DualTaskTopBar,
  TaskHallView,
} from './DualTaskShell';
import { EngineeringDrawingLightbox } from './EngineeringDrawingLightbox';
import { MetrologyWorkbench } from './MetrologyWorkbench';
import { OnboardingTourOverlay } from './OnboardingTourOverlay';
import { Stage4DeliverableView } from './Stage4DeliverableView';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const DesignStageCanvas = dynamic(
  () => import('@/engine3d/DesignStageCanvas').then((m) => m.DesignStageCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs text-slate-500">
        正在加载学术级三维机械仿真场景...
      </div>
    ),
  },
);

const DiagnosisStageCanvas = dynamic(
  () =>
    import('@/engine3d/DiagnosisStageCanvas').then(
      (m) => m.DiagnosisStageCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs text-slate-500">
        正在加载轴承故障精密诊断与试验台三维场景...
      </div>
    ),
  },
);

const InteractiveAssemblyCanvas = dynamic(
  () =>
    import('@/engine3d/InteractiveAssemblyCanvas').then(
      (m) => m.InteractiveAssemblyCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs text-slate-500">
        正在加载三维电磁热装与 12,000 rpm 装配试车台...
      </div>
    ),
  },
);

export function DualTaskPlatform() {
  const [activeModule, setActiveModule] = useState<ActiveModuleKind>('task1_design');

  // Onboarding modal & arrow tour (synced via useEffect to avoid static-export hydration mismatch)
  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(true);
  const [isTourActive, setIsTourActive] = useState<boolean>(false);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('sandbox') === '1') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveModule('free_sandbox');
      setShowWelcomeModal(false);
    } else if (sp.get('notour') === '1') {
      setShowWelcomeModal(false);
    }
  }, []);

  // Handbook & Drawing Lightbox
  const [handbookOpen, setHandbookOpen] = useState<boolean>(false);
  const [lightboxDoc, setLightboxDoc] = useState<{
    title: string;
    caption?: string;
    src?: string;
    isBlueprint?: boolean;
    stepBlueprintIndex?: number;
    task2BlueprintIndex?: number;
  } | null>(null);

  // Task 1 (Strict 6 Steps: 0..5) State
  const [t1StepIdx, setT1StepIdx] = useState<number>(0);
  const [t1Completed, setT1Completed] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  const [t1Options, setT1Options] = useState<
    [
      EngineSpindleKind,
      BearingStructureKind,
      string,
      TorqueKeyKind,
      TransmissionGearKind,
    ]
  >(['turbofan', 'angular_contact', 'k6', 'involute_spline', 'helical_gear']);
  const [t1Rationales, setT1Rationales] = useState<(string | null)[]>([
    'r_eng_high_axial',
    'r_brg_ac',
    'r_fit_k6',
    'r_key_spline',
    'r_gear_helical',
    null,
  ]);
  const [bearingClass, setBearingClass] = useState<BearingAccuracyClass>('P5');
  const [housingSymbol, setHousingSymbol] = useState<string>('H7');

  // 3D Scene View Controls (default: complete intact 360° solid models; cutaway is opt-in)
  const [isExploded, setIsExploded] = useState<boolean>(false);
  const [isCutaway, setIsCutaway] = useState<boolean>(false);
  const [isSpinning, setIsSpinning] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [step5ViewMode, setStep5ViewMode] = useState<'hands_on' | '3d' | 'blueprint'>('hands_on');
  const [assemblyState, setAssemblyState] = useState<AssemblyWorkbenchState>(INITIAL_ASSEMBLY_STATE);
  const [assemblyFeedback, setAssemblyFeedback] = useState<{ text: string; tone: 'info' | 'warn' | 'pass' } | null>({
    text: '请直接在左侧 3D 工作台用鼠标按住各零件，拖拽至主轴正前方自动吸附装入（单端顺序：传扭键 → 传动齿轮 → 加热后主轴承 → MB6 垫圈 → KM6 锁母）。',
    tone: 'info',
  });
  const [isRunningTest, setIsRunningTest] = useState<boolean>(false);
  const [testRunResult, setTestRunResult] = useState<TestBenchRunResult | null>(null);

  // Task 2 (Strict 5 Steps: 0..4) State
  const [t2StepIdx, setT2StepIdx] = useState<number>(0);
  const [t2Completed, setT2Completed] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [t2Options, setT2Options] = useState<[Task2FaultKind, string, string]>([
    'pitting',
    'roundness',
    'dial_indicator_001',
  ]);
  const [t2Rationales, setT2Rationales] = useState<(string | null)[]>([
    'r_f_pit',
    'r_m_round',
    'r_t_match',
    null,
    null,
  ]);
  const [testRigRpm, setTestRigRpm] = useState<number>(900);
  const [sensorMount, setSensorMount] = useState<SensorMountLocation>('unmounted');
  const [bncConnected, setBncConnected] = useState<boolean>(false);
  const [cursorHz, setCursorHz] = useState<number>(30);
  const [studentFaultSite, setStudentFaultSite] = useState<BearingFaultSite>('outer');
  const [cursorDiagResult, setCursorDiagResult] = useState<SpectrumCursorDiagnosisResult | null>(null);
  const [defectPinResult, setDefectPinResult] = useState<DefectPinEvalResult | null>(null);

  // Metrology store sync
  const attempts = useMetrologyStore((s) => s.attempts);
  const setActiveTool = useMetrologyStore((s) => s.setActiveTool);
  const setActiveWorkpiece = useMetrologyStore((s) => s.setActiveWorkpiece);

  // Derived Task 1 Evaluation
  const stage1Selection = useMemo(() => {
    const rationaleSummary = TASK1_DESIGN_STEPS.slice(0, 5)
      .map((st, i) => {
        const r = st.rationales.find((item) => item.id === t1Rationales[i]);
        return r ? `${st.shortNavTitleZh}: ${r.textZh}` : null;
      })
      .filter(Boolean)
      .join('；');

    return buildStage1SelectionFromSteps({
      engineKind: t1Options[0],
      bearingKind: t1Options[1],
      bearingClass,
      shaftToleranceSymbol: t1Options[2],
      housingToleranceSymbol: housingSymbol,
      keyKind: t1Options[3],
      gearKind: t1Options[4],
      rationaleSummary,
    });
  }, [t1Options, t1Rationales, bearingClass, housingSymbol]);

  const stage1Eval = useMemo(
    () => evaluateStage1Design(stage1Selection),
    [stage1Selection],
  );

  const stage2Tasks = useMemo(
    () => evaluateStage2Progress(attempts),
    [attempts],
  );

  // Synthetic/derived polar & fault evaluation for report integration
  const defaultPolarSamples = useMemo(
    () =>
      Array.from({ length: 72 }, (_, i) => {
        const angleRad = (i / 72) * Math.PI * 2;
        return {
          angleRad,
          readingMm: sampleDialIndicatorReadingMm(
            PRESET_WORKPIECES.bearing_50_faulty_inner,
            angleRad,
            Math.PI,
            0.52,
          ),
        };
      }),
    [],
  );
  const polarAnalysis = useMemo(
    () => analyzePolarWaveform(defaultPolarSamples),
    [defaultPolarSamples],
  );

  const stage3Eval = useMemo(() => {
    if (!t2Completed[4]) return null;
    const faultMap = {
      pitting: 'fatigue_spalling',
      wear: 'fretting_wear',
      misalignment: 'chuck_distortion_or_eccentricity',
    } as const;
    return evaluateBearingDiagnosisAttempt({
      workpieceId: 'bearing_50_faulty_inner',
      polarAnalysis,
      studentFaultChoice: faultMap[t2Options[0]],
      recommendedShaftSymbol: t1Options[2],
      recommendedBearingClass: bearingClass,
      chuckEccentricityUm: 0,
      threeJawOverclampUm: 0,
    });
  }, [t2Completed, t2Options, polarAnalysis, t1Options, bearingClass]);

  const overallSummary = useMemo(
    () => computeOverallCurriculumSummary(stage1Eval, stage2Tasks, stage3Eval),
    [stage1Eval, stage2Tasks, stage3Eval],
  );

  const rigFreq = useMemo(
    () => computeBearingFaultFrequencies(testRigRpm, t2Options[0], 'outer'),
    [testRigRpm, t2Options[0]],
  );

  const liveSpectrum = useMemo(
    () =>
      generateEnvelopeSpectrum({
        rpm: testRigRpm,
        faultKind: t2Options[0],
        trueFaultSite: 'outer',
        sensorMount,
        bncConnected,
      }),
    [testRigRpm, t2Options, sensorMount, bncConnected],
  );

  // Active Step Spec
  const activeSteps =
    activeModule === 'task2_diagnosis' ? TASK2_DIAGNOSIS_STEPS : TASK1_DESIGN_STEPS;
  const currentStepIdx =
    activeModule === 'task2_diagnosis' ? t2StepIdx : t1StepIdx;
  const currentStepSpec = activeSteps[currentStepIdx] ?? activeSteps[0];

  const currentSelectedOption =
    activeModule === 'task1_design'
      ? t1StepIdx < 5
        ? t1Options[t1StepIdx]
        : null
      : t2StepIdx < 3
        ? t2Options[t2StepIdx]
        : null;

  const currentSelectedRationale =
    activeModule === 'task1_design'
      ? t1Rationales[t1StepIdx]
      : t2Rationales[t2StepIdx];

  // Causal hint for current step (free-trial, never hard-blocks!)
  const causalStepFeedback = useMemo(() => {
    if (activeModule === 'task1_design') {
      if (t1StepIdx === 1) {
        const f = stage1Eval.findingsZh.find((x) => x.aspect.includes('轴承构型'));
        return f
          ? { text: f.detailZh, tone: f.status === 'pass' ? 'pass' : 'warn' }
          : null;
      }
      if (t1StepIdx === 2) {
        return {
          text: stage1Eval.bearingFitSim.consequenceZh,
          tone:
            stage1Eval.bearingFitSim.fitVerdict === 'optimal' ? 'pass' : 'warn',
        };
      }
      if (t1StepIdx === 3) {
        const f = stage1Eval.findingsZh.find((x) => x.aspect.includes('轴毂'));
        return f
          ? { text: f.detailZh, tone: f.status === 'pass' ? 'pass' : 'warn' }
          : null;
      }
      if (t1StepIdx === 4 && t1Options[4] === 'helical_gear') {
        return {
          text: `斜齿轮啮合产生附加轴向力 Fa = Ft·tan15°，当前搭配「${
            t1Options[1] === 'angular_contact'
              ? '角接触球轴承 (可安全平衡轴向力)'
              : '非角接触轴承 (注意核查轴向承载裕度!)'
          }」。`,
          tone: t1Options[1] === 'angular_contact' ? 'pass' : 'warn',
        };
      }
    }
    if (activeModule === 'task2_diagnosis' && t2StepIdx === 2) {
      if (t2Options[2] === 'vernier_caliper_002') {
        return {
          text: '自由试错预警：0.02 mm 游标卡尺最大允许误差 ±20 μm，已超过 IT6 级配合公差（13 μm），按 GB/T 3177 不宜作为终检量具（但您仍可带入下一步体验误差后果）。',
          tone: 'warn',
        };
      }
    }
    return null;
  }, [activeModule, t1StepIdx, t2StepIdx, stage1Eval, t1Options, t2Options]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-100 text-slate-900 print:h-auto print:overflow-visible">
      <DualTaskTopBar
        activeModule={activeModule}
        onChangeModule={setActiveModule}
        steps={activeSteps}
        currentStepIndex={currentStepIdx}
        completedFlags={
          activeModule === 'task2_diagnosis' ? t2Completed : t1Completed
        }
        onSelectStep={(idx) => {
          if (activeModule === 'task2_diagnosis') setT2StepIdx(idx);
          else setT1StepIdx(idx);
        }}
        summary={overallSummary}
        onOpenTour={() => {
          setIsTourActive(false);
          setShowWelcomeModal(true);
        }}
        onOpenHandbook={() => setHandbookOpen(true)}
      />

      {/* Welcome Modal & 4-Step Arrow Guided Tour */}
      <OnboardingTourOverlay
        openWelcome={showWelcomeModal}
        tourActive={isTourActive}
        onStartTour={() => {
          setShowWelcomeModal(false);
          setIsTourActive(true);
        }}
        onSkipAll={() => {
          setShowWelcomeModal(false);
          setIsTourActive(false);
        }}
        onFinishTour={() => {
          setShowWelcomeModal(false);
          setIsTourActive(false);
        }}
      />

      {/* 1. Hall View */}
      {activeModule === 'hall' && (
        <TaskHallView
          onStartTask1={() => setActiveModule('task1_design')}
          onStartTask2={() => setActiveModule('task2_diagnosis')}
          onOpenReport={() => setActiveModule('final_report')}
          onOpenSandbox={() => setActiveModule('free_sandbox')}
          task1DoneCount={t1Completed.filter(Boolean).length}
          task2DoneCount={t2Completed.filter(Boolean).length}
          summary={overallSummary}
        />
      )}

      {/* 2. Task 1: Strict 6-Step Bearing & Interchangeability Design */}
      {activeModule === 'task1_design' && (
        <div className="flex flex-1 overflow-hidden">
          {/* Left 3D / Blueprint Stage Card */}
          <main
            className="flex flex-1 flex-col overflow-hidden p-3.5"
            data-testid="workbench-3d-viewport"
          >
            <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              {/* Stage Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-3.5 w-1 rounded-full bg-blue-600" />
                    <h2 className="text-sm font-bold text-slate-900">
                      {currentStepSpec.sceneHeaderTitleZh}
                    </h2>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    <span className="mr-1.5 inline-block size-1.5 rounded-full bg-emerald-500" />
                    标准规范：{currentStepSpec.standardCodeZh}
                  </p>
                </div>

                {/* 3D & Academic Drawing Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {t1StepIdx === 5 && (
                    <div className="mr-1 flex rounded-lg border bg-slate-100 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setStep5ViewMode('hands_on')}
                        data-testid="btn-mode-hands-on"
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          step5ViewMode === 'hands_on'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        动手装配与试车
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep5ViewMode('3d')}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          step5ViewMode === '3d'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        3D 总成预览
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep5ViewMode('blueprint')}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          step5ViewMode === 'blueprint'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        GB/T 国标总装图
                      </button>
                    </div>
                  )}

                  {t1StepIdx !== 4 && (
                    <Button
                      size="sm"
                      variant={isExploded ? 'default' : 'outline'}
                      className="h-7 gap-1 px-2 text-[11px]"
                      onClick={() => setIsExploded((v) => !v)}
                      data-testid="btn-toggle-explode"
                    >
                      <Layers className="size-3.5" />
                      {isExploded ? '复位装配' : '爆炸图'}
                    </Button>
                  )}

                  {t1StepIdx !== 4 && (
                    <Button
                      size="sm"
                      variant={isCutaway ? 'secondary' : 'outline'}
                      className="h-7 gap-1 px-2 text-[11px]"
                      onClick={() => setIsCutaway((v) => !v)}
                    >
                      <Scissors className="size-3.5" />
                      {isCutaway ? '半剖开启' : '完整外壳'}
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant={isSpinning ? 'secondary' : 'outline'}
                    className="h-7 gap-1 px-2 text-[11px]"
                    onClick={() => setIsSpinning((v) => !v)}
                  >
                    {isSpinning ? (
                      <Pause className="size-3.5" />
                    ) : (
                      <Play className="size-3.5" />
                    )}
                    {isSpinning ? '暂停运转' : '旋转演示'}
                  </Button>

                  <Button
                    size="sm"
                    variant={showLabels ? 'secondary' : 'outline'}
                    className="h-7 gap-1 px-2 text-[11px]"
                    onClick={() => setShowLabels((v) => !v)}
                  >
                    <Tag className="size-3.5" />
                    标注
                  </Button>

                  <Button
                    size="sm"
                    className="h-7 gap-1 bg-slate-900 px-2.5 text-[11px] text-white hover:bg-slate-800"
                    data-testid="btn-open-step-drawing"
                    onClick={() =>
                      setLightboxDoc(
                        t1StepIdx === 5
                          ? {
                              title: `航空主轴支承总成参数化国标装配图 (Ø30 ${t1Options[2]} / Ø62 ${housingSymbol})`,
                              caption:
                                'GB/T 4458.1 半剖视总装工程图 · 与右侧 3D CAD 总成 1:1 参数同步',
                              isBlueprint: true,
                            }
                          : {
                              title: `${currentStepSpec.shortNavTitleZh} — 1:1 参数化国标工程图 (GB/T 4458.1)`,
                              caption: `${currentStepSpec.standardCodeZh} · 与当前 3D CAD 模型尺寸及公差实时同步`,
                              stepBlueprintIndex: t1StepIdx,
                            },
                      )
                    }
                  >
                    <FileImage className="size-3.5" />
                    配套图纸放大
                  </Button>
                </div>
              </div>

              {/* Viewport Body */}
              <div className="relative flex-1 bg-slate-100">
                {t1StepIdx === 5 && step5ViewMode === 'hands_on' ? (
                  <InteractiveAssemblyCanvas
                    evaluation={stage1Eval}
                    assemblyState={assemblyState}
                    isRunningTest={isRunningTest}
                    testRunResult={testRunResult}
                    onPartMounted={(partId: AssemblyPartId, msgZh: string, tone: 'pass' | 'warn') => {
                      setAssemblyState((s) => ({
                        ...s,
                        torqueKeyInstalled: partId === 'torqueKey' ? true : s.torqueKeyInstalled,
                        gearInstalled: partId === 'gear' ? true : s.gearInstalled,
                        bearingInstalled: partId === 'bearing' ? true : s.bearingInstalled,
                        bearingOverheated:
                          partId === 'bearing' ? s.bearingTempC > 120 : s.bearingOverheated,
                        mb6Installed: partId === 'mb6' ? true : s.mb6Installed,
                        km6Installed: partId === 'km6' ? true : s.km6Installed,
                        km6TorqueNm: partId === 'km6' ? Math.max(s.km6TorqueNm, 10) : s.km6TorqueNm,
                      }));
                      setAssemblyFeedback({ text: msgZh, tone });
                    }}
                    onPartBlocked={(_partId: AssemblyPartId, reasonZh: string) => {
                      setAssemblyFeedback({ text: reasonZh, tone: 'warn' });
                    }}
                  />
                ) : t1StepIdx === 5 && step5ViewMode === 'blueprint' ? (
                  <div className="flex h-full w-full items-center justify-center overflow-auto bg-white p-4">
                    <div
                      onClick={() =>
                        setLightboxDoc({
                          title: `航空主轴支承总成参数化国标装配图 (Ø30 ${t1Options[2]} / Ø62 ${housingSymbol})`,
                          caption: '点击放大按钮可进行 60%–250% 无损缩放审图',
                          isBlueprint: true,
                        })
                      }
                      className="w-full max-w-4xl cursor-zoom-in"
                    >
                      <AssemblyBlueprintSvg evaluation={stage1Eval} />
                    </div>
                  </div>
                ) : (
                  <DesignStageCanvas
                    stepIndex={t1StepIdx}
                    evaluation={stage1Eval}
                    isExploded={isExploded}
                    isCutaway={isCutaway}
                    isSpinning={isSpinning}
                    showLabels={showLabels}
                  />
                )}

                <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-md border border-slate-200/80 bg-white/90 px-2.5 py-1 text-[11px] text-slate-600 shadow-xs">
                  <Eye className="size-3.5 text-blue-600" />
                  <span>
                    拖拽旋转 · 滚轮缩放 · 右键平移 · 点击右上角「配套图纸放大」可无损审阅国标工程图
                  </span>
                </div>
              </div>
            </div>
          </main>

          {/* Right Engineering Decision Console */}
          <DecisionConsolePanel
            moduleKind="task1_design"
            stepSpec={currentStepSpec}
            totalSteps={TASK1_DESIGN_STEPS.length}
            selectedOption={currentSelectedOption}
            onSelectOption={(val) => {
              const next = [...t1Options] as typeof t1Options;
              if (t1StepIdx === 0) next[0] = val as EngineSpindleKind;
              else if (t1StepIdx === 1) next[1] = val as BearingStructureKind;
              else if (t1StepIdx === 2) next[2] = val;
              else if (t1StepIdx === 3) next[3] = val as TorqueKeyKind;
              else if (t1StepIdx === 4) next[4] = val as TransmissionGearKind;
              setT1Options(next);
            }}
            selectedRationaleId={currentSelectedRationale}
            onSelectRationale={(id) => {
              const next = [...t1Rationales];
              next[t1StepIdx] = id;
              setT1Rationales(next);
            }}
            causalHintZh={
              causalStepFeedback?.text ?? null
            }
            causalHintTone={
              (causalStepFeedback?.tone as 'info' | 'warn' | 'pass') ?? 'info'
            }
            extraControls={
              t1StepIdx === 2 ? (
                <div className="grid grid-cols-2 gap-2 border-t pt-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-700">
                      轴承公差等级 (GB/T 307.1)
                    </span>
                    <select
                      value={bearingClass}
                      onChange={(e) =>
                        setBearingClass(e.target.value as BearingAccuracyClass)
                      }
                      className="h-8 w-full rounded-lg border px-2 font-mono text-xs"
                    >
                      <option value="P5">P5 精密级</option>
                      <option value="P6">P6 较高精度</option>
                      <option value="P0">P0 普通级</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-700">
                      机匣轴承座孔 (Ø62)
                    </span>
                    <select
                      value={housingSymbol}
                      onChange={(e) => setHousingSymbol(e.target.value)}
                      className="h-8 w-full rounded-lg border px-2 font-mono text-xs"
                    >
                      <option value="H7">Ø62 H7 (游动间隙)</option>
                      <option value="JS7">Ø62 JS7 (对称过渡)</option>
                      <option value="N7">Ø62 N7 (过紧卡死)</option>
                    </select>
                  </label>
                </div>
              ) : t1StepIdx === 5 ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl bg-slate-900 px-3 py-2 text-white">
                    <span className="text-xs font-semibold">
                      任务一综合设计契合度
                    </span>
                    <Badge className="bg-emerald-500 font-mono text-slate-950">
                      {stage1Eval.scoreOutOf100} / 100 分
                    </Badge>
                  </div>

                  {/* Interactive 3D Drag-to-Assemble & 12,000 rpm Test Bench Console */}
                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/90 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        3D 亲手拖拽装配与 12,000 rpm 试车台
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAssemblyState(INITIAL_ASSEMBLY_STATE);
                          setIsRunningTest(false);
                          setTestRunResult(null);
                          setAssemblyFeedback({
                            text: '已拆解全部零件复位。请按单端顺序直接在左侧 3D 视口鼠标拖拽零件从正前方装入。',
                            tone: 'info',
                          });
                        }}
                        className="text-[11px] font-semibold text-slate-500 underline hover:text-slate-900"
                      >
                        拆解复位
                      </button>
                    </div>

                    {/* 1. Induction Heater Control (SKF 95-115°C optimal, >120°C tempering redline) */}
                    <div className="rounded-lg border bg-white p-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-orange-700">
                          电磁感应轴承加热器（SKF 规范 ≤120 °C）
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            assemblyState.bearingTempC > 120
                              ? 'text-rose-600'
                              : assemblyState.bearingTempC >= 95
                                ? 'text-emerald-600'
                                : 'text-orange-600'
                          }`}
                        >
                          {assemblyState.bearingTempC} °C (Δd=+{computeBearingThermalExpansionUm(30, assemblyState.bearingTempC)} μm)
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={140}
                        step={5}
                        disabled={assemblyState.bearingInstalled}
                        value={assemblyState.bearingTempC}
                        onChange={(e) =>
                          setAssemblyState((s) => ({ ...s, bearingTempC: Number(e.target.value) }))
                        }
                        data-testid="slider-induction-heater"
                        className="mt-1.5 h-1.5 w-full cursor-pointer accent-orange-600 disabled:opacity-40"
                      />
                      <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                        <span>20°C 常温</span>
                        <span className="text-emerald-600">95–115°C 推荐</span>
                        <span className="text-rose-600">&gt;120°C 回火红线</span>
                      </div>
                    </div>

                    {/* 2. Read-Only 5-Part Physical Front-Insertion Checklist (No Click-to-Teleport!) */}
                    <div className="space-y-1 rounded-lg border bg-white p-2.5 text-[11px]">
                      <div className="mb-1 font-semibold text-slate-700">
                        单端正前方 3D 鼠标拖拽装配进度（无按键直装）：
                      </div>
                      {(
                        [
                          ['① 传扭平键/花键 (右托盘黄块)', assemblyState.torqueKeyInstalled],
                          ['② 传动齿轮 z=26 (右托盘大齿轮)', assemblyState.gearInstalled],
                          ['③ 主支承轴承 (左加热器，需先热胀)', assemblyState.bearingInstalled],
                          ['④ MB6 止动垫圈 (右托盘薄垫圈)', assemblyState.mb6Installed],
                          ['⑤ KM6 四槽圆螺母 (右托盘带槽螺母)', assemblyState.km6Installed],
                        ] as [string, boolean][]
                      ).map(([label, done]) => (
                        <div
                          key={label}
                          className={`flex items-center justify-between rounded px-2 py-1 ${
                            done ? 'bg-emerald-50 font-semibold text-emerald-800' : 'text-slate-600'
                          }`}
                        >
                          <span>{label}</span>
                          <span className="font-mono text-[10px]">
                            {done ? '✓ 已吸附就位' : '待 3D 拖拽'}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* 3. Hook Spanner Wrench for KM6 after dragging KM6 onto thread */}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!assemblyState.km6Installed || assemblyState.km6TorqueNm >= 35}
                      data-testid="btn-tighten-km6"
                      className="h-7 w-full border-sky-300 bg-sky-50 text-[11px] font-semibold text-sky-900"
                      onClick={() => {
                        const nextT = Math.min(35, assemblyState.km6TorqueNm + 12.5);
                        setAssemblyState((s) => ({ ...s, km6TorqueNm: nextT }));
                        setAssemblyFeedback({
                          text:
                            nextT >= 25
                              ? `KM6 月牙扳手旋紧达标（${nextT} N·m），MB6 防松舌片已扣入槽口！`
                              : `已旋紧至 ${nextT} N·m，请继续加力至 ≥ 25 N·m。`,
                          tone: nextT >= 25 ? 'pass' : 'info',
                        });
                      }}
                    >
                      🔧 月牙扳手旋紧 KM6 锁紧圆螺母（{assemblyState.km6TorqueNm} / 35 N·m）
                    </Button>

                    {/* 4. 12,000 rpm Test Bench Run */}
                    <Button
                      size="sm"
                      data-testid="btn-run-test-bench"
                      className={`h-8 w-full text-xs font-bold text-white ${
                        isRunningTest
                          ? 'bg-rose-600 hover:bg-rose-700'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                      onClick={() => {
                        setStep5ViewMode('hands_on');
                        if (isRunningTest) {
                          setIsRunningTest(false);
                          return;
                        }
                        const run = evaluateTestBenchRun(stage1Eval, assemblyState);
                        setTestRunResult(run);
                        setIsRunningTest(run.faultCode !== 'INCOMPLETE_ASSEMBLY');
                      }}
                    >
                      {isRunningTest ? '⏹ 紧急停机' : '▶ 通电满载 12,000 rpm 试车验机'}
                    </Button>

                    {assemblyFeedback && (
                      <div
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-relaxed ${
                          assemblyFeedback.tone === 'pass'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                            : assemblyFeedback.tone === 'warn'
                              ? 'border-amber-300 bg-amber-50 text-amber-950'
                              : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {assemblyFeedback.text}
                      </div>
                    )}

                    {testRunResult && (
                      <div
                        data-testid="test-bench-result-card"
                        className={`space-y-1 rounded-lg border p-2.5 text-[11px] ${
                          testRunResult.passed
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                            : 'border-rose-300 bg-rose-50 text-rose-950'
                        }`}
                      >
                        <div className="font-bold">{testRunResult.headlineZh}</div>
                        <p className="leading-relaxed opacity-90">{testRunResult.physicalCauseZh}</p>
                        {testRunResult.remediationStepIndex !== null && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsRunningTest(false);
                              setT1StepIdx(testRunResult.remediationStepIndex!);
                            }}
                            className="mt-1 inline-block rounded bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-700"
                          >
                            ← 立即返回第 {testRunResult.remediationStepIndex + 1} 步更换零件方案
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : null
            }
            onPrevStep={() => setT1StepIdx((i) => Math.max(0, i - 1))}
            onConfirmAndNext={() => {
              const nextDone = [...t1Completed];
              nextDone[t1StepIdx] = true;
              setT1Completed(nextDone);
              if (t1StepIdx < 5) {
                setT1StepIdx(t1StepIdx + 1);
                setIsExploded(false);
              } else {
                setActiveModule('task2_diagnosis');
                setT2StepIdx(0);
              }
            }}
            nextButtonLabelZh={
              t1StepIdx === 5
                ? '锁定总装方案 → 进入任务二：故障精密诊断'
                : '确认并下一步'
            }
          />
        </div>
      )}

      {/* 3. Task 2: Strict 5-Step Precision Bearing Fault Diagnosis */}
      {activeModule === 'task2_diagnosis' && (
        <div className="flex flex-1 overflow-hidden">
          {t2StepIdx === 3 ? (
            /* Step 4 (idx 3): Full Interactive Granite 3D Metrology Workbench + Next CTA Banner */
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b bg-orange-50 px-4 py-1.5 text-xs">
                <span className="font-medium text-orange-950">
                  <strong>任务二 · 第 4/5 步【模拟测量过程】：</strong>
                  已为您切入 00 级花岗岩三维精密计量台（已选主检量具：{t2Options[2]}），完成读数判研或整周圆度扫查后点击右侧进入第 5 步试验台运行验证。
                </span>
                <Button
                  size="sm"
                  className="h-7 bg-orange-600 text-xs text-white hover:bg-orange-700"
                  data-testid="btn-t2-step4-done"
                  onClick={() => {
                    const nextDone = [...t2Completed];
                    nextDone[3] = true;
                    setT2Completed(nextDone);
                    setT2StepIdx(4);
                  }}
                >
                  完成三维测量 → 进入第 5 步故障试验台结论 →
                </Button>
              </div>
              <MetrologyWorkbench embeddedSandbox />
            </div>
          ) : (
            <>
              {/* Left 3D / Preview Stage for Task 2 Steps 0, 1, 2, 4 (Phase C upgrades Steps 0,1,2,4 to dedicated Test Rig & Target Anatomy!) */}
              <main
                className="flex flex-1 flex-col overflow-hidden p-3.5"
                data-testid="workbench-3d-viewport"
              >
                <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-block h-3.5 w-1 rounded-full bg-orange-600" />
                        <h2 className="text-sm font-bold text-slate-900">
                          {currentStepSpec.sceneHeaderTitleZh}
                        </h2>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        <span className="mr-1.5 inline-block size-1.5 rounded-full bg-emerald-500" />
                        标准规范：{currentStepSpec.standardCodeZh}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant={isExploded ? 'default' : 'outline'}
                        className="h-7 gap-1 px-2 text-[11px]"
                        onClick={() => setIsExploded((v) => !v)}
                      >
                        <Layers className="size-3.5" />
                        {isExploded ? '复位' : '爆炸图'}
                      </Button>
                      <Button
                        size="sm"
                        className="h-7 gap-1 bg-slate-900 px-2.5 text-[11px] text-white hover:bg-slate-800"
                        data-testid="btn-open-task2-drawing"
                        onClick={() =>
                          setLightboxDoc({
                            title: `${currentStepSpec.shortNavTitleZh} — 1:1 参数化国标诊断工程图`,
                            caption: `${currentStepSpec.standardCodeZh} · 与当前三维故障/量具/试验台转速实时同步`,
                            task2BlueprintIndex: t2StepIdx,
                          })
                        }
                      >
                        <FileImage className="size-3.5" />
                        配套图纸放大
                      </Button>
                    </div>
                  </div>

                  <div className="relative flex-1 bg-slate-100">
                    <DiagnosisStageCanvas
                      stepIndex={t2StepIdx}
                      faultKind={t2Options[0]}
                      metricKind={t2Options[1]}
                      toolKind={t2Options[2]}
                      testRigRpm={testRigRpm}
                      sensorMount={sensorMount}
                      bncConnected={bncConnected}
                      defectPinResult={defectPinResult}
                      onDefectPinClick={(localPosMm) => {
                        setDefectPinResult(evaluate3DDefectPin(t2Options[0], localPosMm));
                      }}
                      isExploded={isExploded}
                      isSpinning={isSpinning}
                      showLabels={showLabels}
                    />
                  </div>
                </div>
              </main>

              <DecisionConsolePanel
                moduleKind="task2_diagnosis"
                stepSpec={currentStepSpec}
                totalSteps={TASK2_DIAGNOSIS_STEPS.length}
                selectedOption={currentSelectedOption}
                onSelectOption={(val) => {
                  const next = [...t2Options] as typeof t2Options;
                  if (t2StepIdx === 0) {
                    next[0] = val as Task2FaultKind;
                    setDefectPinResult(null);
                  } else if (t2StepIdx === 1) next[1] = val;
                  else if (t2StepIdx === 2) {
                    next[2] = val;
                    setActiveTool(mapTask2ToolChoiceToInstrument(val));
                  }
                  setT2Options(next);
                }}
                selectedRationaleId={currentSelectedRationale}
                onSelectRationale={(id) => {
                  const next = [...t2Rationales];
                  next[t2StepIdx] = id;
                  setT2Rationales(next);
                }}
                causalHintZh={causalStepFeedback?.text ?? null}
                causalHintTone={
                  (causalStepFeedback?.tone as 'info' | 'warn' | 'pass') ??
                  'info'
                }
                extraControls={
                  t2StepIdx === 0 ? (
                    <div
                      data-testid="defect-laser-pin-card"
                      className={`space-y-1.5 rounded-xl border p-3 text-xs ${
                        defectPinResult?.hit
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                          : defectPinResult
                            ? 'border-amber-300 bg-amber-50 text-amber-950'
                            : 'border-sky-200 bg-sky-50/70 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>🎯 3D 表面激光探针找伤打点</span>
                        <span className="font-mono text-[11px]">
                          {defectPinResult
                            ? `${defectPinResult.scoreOutOf100} 分`
                            : '请点击左侧 3D 缺陷处'}
                        </span>
                      </div>
                      {defectPinResult ? (
                        <>
                          <div className="font-semibold">{defectPinResult.headlineZh}</div>
                          <div className="font-mono text-[10.5px] opacity-85">
                            标定坐标: ({defectPinResult.clickedPosMm.join(', ')}) mm · {defectPinResult.measuredFeatureZh}
                          </div>
                          <p className="text-[11px] leading-snug opacity-90">{defectPinResult.hintZh}</p>
                        </>
                      ) : (
                        <p className="text-[11px] leading-snug text-slate-600">
                          旋转左侧 3D 返修轴承，直接用鼠标点击滚道剥落坑、内孔红褐色微动磨损带或外圈棱圆变形区即可发射激光标定并读取实测形貌尺寸。
                        </p>
                      )}
                    </div>
                  ) : t2StepIdx === 4 ? (
                    <div className="space-y-2.5 rounded-xl border border-orange-200 bg-orange-50/40 p-3 text-xs">
                      {/* 1. IEPE Sensor Mounting & BNC Cable */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">
                            ① IEPE 加速度传感器安装测点
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-orange-700">
                            SNR: {liveSpectrum.snrDb.toFixed(1)} dB
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              ['pedestal_top', '轴承座顶部 (载荷区)'],
                              ['pedestal_side', '轴承座侧面'],
                              ['bed_remote', '远端床身底座'],
                              ['unmounted', '拆下复位'],
                            ] as [SensorMountLocation, string][]
                          ).map(([loc, lbl]) => (
                            <button
                              key={loc}
                              type="button"
                              data-testid={`btn-sensor-${loc}`}
                              onClick={() => setSensorMount(loc)}
                              className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                                sensorMount === loc
                                  ? 'border-orange-600 bg-orange-600 text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-orange-400'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                        <p className="text-[10.5px] text-slate-600">
                          {SENSOR_MOUNT_SPECS[sensorMount].qualityNoteZh}
                        </p>
                        <Button
                          size="sm"
                          variant={bncConnected ? 'secondary' : 'default'}
                          data-testid="btn-toggle-bnc"
                          className="h-7 w-full text-[11px]"
                          onClick={() => setBncConnected((v) => !v)}
                        >
                          {bncConnected
                            ? '✓ BNC 同轴线已接入数采仪 CH1（点击断开）'
                            : '② 插接 BNC 同轴电缆至数采仪 CH1'}
                        </Button>
                      </div>

                      {/* 2. VFD Speed Sweep + Interactive Clickable FFT Envelope Spectrum */}
                      <div className="space-y-1.5 border-t border-orange-200/70 pt-2">
                        <div className="flex items-center justify-between font-bold text-slate-900">
                          <span>③ VFD 变转速扫频</span>
                          <span className="font-mono text-orange-600">
                            {rigFreq.rpm} rpm (fr = {rigFreq.shaftFreqHz} Hz)
                          </span>
                        </div>
                        <input
                          type="range"
                          min={300}
                          max={2400}
                          step={60}
                          value={testRigRpm}
                          onChange={(e) => setTestRigRpm(Number(e.target.value))}
                          className="h-1.5 w-full cursor-pointer accent-orange-600"
                        />

                        {/* Clickable 250-Bin FFT Oscilloscope */}
                        <div className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-100">
                          <div className="mb-1 flex items-center justify-between font-mono text-[10px]">
                            <span className="text-sky-300">包络解调谱 (点击谱线抓峰)</span>
                            <span className="font-bold text-amber-300">
                              游标 {cursorHz} Hz · 阶次 {(cursorHz / Math.max(0.1, rigFreq.shaftFreqHz)).toFixed(2)}×fr
                            </span>
                          </div>
                          <svg
                            viewBox="0 0 250 72"
                            data-testid="fft-spectrum-svg"
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                              setCursorHz(Math.max(1, Math.min(250, Math.round(ratio * 250))));
                            }}
                            className="h-20 w-full cursor-crosshair rounded bg-slate-900"
                          >
                            <line x1="0" y1="62" x2="250" y2="62" stroke="#334155" strokeWidth="1" />
                            <polyline
                              fill="none"
                              stroke={bncConnected && sensorMount !== 'unmounted' ? '#38bdf8' : '#475569'}
                              strokeWidth="1.2"
                              points={liveSpectrum.bins
                                .map((b) => `${b.freqHz},${(62 - Math.min(54, b.amplitudeG * 46)).toFixed(1)}`)
                                .join(' ')}
                            />
                            <line
                              x1={cursorHz}
                              y1="4"
                              x2={cursorHz}
                              y2="62"
                              stroke="#facc15"
                              strokeWidth="1.4"
                              strokeDasharray="3 2"
                            />
                            <circle cx={cursorHz} cy="10" r="2.5" fill="#facc15" />
                            <text x="4" y="70" fill="#94a3b8" fontSize="6.5" fontFamily="monospace">0</text>
                            <text x="118" y="70" fill="#94a3b8" fontSize="6.5" fontFamily="monospace">125 Hz</text>
                            <text x="224" y="70" fill="#94a3b8" fontSize="6.5" fontFamily="monospace">250 Hz</text>
                          </svg>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="font-mono text-[10px] text-slate-400">微调游标:</span>
                            <input
                              type="range"
                              min={1}
                              max={250}
                              step={1}
                              value={cursorHz}
                              onChange={(e) => setCursorHz(Number(e.target.value))}
                              data-testid="slider-fft-cursor"
                              className="h-1 flex-1 cursor-pointer accent-amber-400"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 3. Fault Component Verdict Submission (No Spoilers!) */}
                      <div className="space-y-1.5 border-t border-orange-200/70 pt-2">
                        <div className="font-bold text-slate-900">
                          ④ 对照 6205 理论阶次比锁定故障部位
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              ['outer', '外圈 BPFO (3.59×fr)'],
                              ['inner', '内圈 BPFI (5.41×fr)'],
                              ['ball', '滚珠 2×BSF (4.71×fr)'],
                              ['cage', '保持架 FTF (0.40×fr)'],
                            ] as [BearingFaultSite, string][]
                          ).map(([site, lbl]) => (
                            <button
                              key={site}
                              type="button"
                              data-testid={`btn-site-${site}`}
                              onClick={() => setStudentFaultSite(site)}
                              className={`rounded-md border px-2 py-1 font-mono text-[10.5px] font-semibold transition ${
                                studentFaultSite === site
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                        <Button
                          size="sm"
                          data-testid="btn-submit-fft-diagnosis"
                          className="h-7 w-full bg-orange-600 text-[11px] font-bold text-white hover:bg-orange-700"
                          onClick={() => {
                            const res = evaluateSpectrumCursorDiagnosis({
                              rpm: testRigRpm,
                              faultKind: t2Options[0],
                              trueFaultSite: 'outer',
                              sensorMount,
                              bncConnected,
                              cursorHz,
                              studentFaultSite,
                            });
                            setCursorDiagResult(res);
                          }}
                        >
                          提交频谱抓峰诊断结论
                        </Button>
                        {cursorDiagResult && (
                          <div
                            data-testid="fft-diagnosis-result"
                            className={`space-y-1 rounded-lg border p-2 text-[11px] ${
                              cursorDiagResult.passed
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                                : 'border-rose-300 bg-rose-50 text-rose-950'
                            }`}
                          >
                            <div className="font-bold">{cursorDiagResult.headlineZh}</div>
                            {cursorDiagResult.feedbackZh.map((line, i) => (
                              <p key={i} className="leading-snug opacity-90">
                                • {line}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : null
                }
                onPrevStep={() => setT2StepIdx((i) => Math.max(0, i - 1))}
                onConfirmAndNext={() => {
                  const nextDone = [...t2Completed];
                  nextDone[t2StepIdx] = true;
                  setT2Completed(nextDone);
                  if (t2StepIdx === 2) {
                    // Prepare workpiece & chosen instrument before entering Step 4 3D Granite Workbench
                    const tool = mapTask2ToolChoiceToInstrument(t2Options[2]);
                    setActiveTool(tool);
                    if (tool === 'roughness_profilometer') {
                      setActiveWorkpiece('shaft_28_h9_rough');
                    } else if (tool === 'outside_micrometer_001') {
                      setActiveWorkpiece('shaft_30_k6_journal');
                    } else if (tool === 'limit_gauge') {
                      setActiveWorkpiece('flange_bore_40_H7_stepped');
                    } else {
                      setActiveWorkpiece('bearing_50_faulty_inner');
                    }
                    setT2StepIdx(3);
                  } else if (t2StepIdx < 4) {
                    setT2StepIdx(t2StepIdx + 1);
                  } else {
                    setActiveModule('final_report');
                  }
                }}
                nextButtonLabelZh={
                  t2StepIdx === 4
                    ? '完成实训 → 生成综合实训成果报告书'
                    : '确认并下一步'
                }
              />
            </>
          )}
        </div>
      )}

      {/* 4. Final Deliverable Report */}
      {activeModule === 'final_report' && (
        <Stage4DeliverableView
          stage1Eval={stage1Eval}
          isStage1ExplicitlyLocked={t1Completed[5]}
          stage2Tasks={stage2Tasks}
          attempts={attempts}
          polarSamples={defaultPolarSamples}
          polarAnalysis={polarAnalysis}
          stage3Eval={stage3Eval}
          faultChoice={
            t2Options[0] === 'wear'
              ? 'fretting_wear'
              : t2Options[0] === 'misalignment'
                ? 'chuck_distortion_or_eccentricity'
                : 'fatigue_spalling'
          }
          recShaftSymbol={t1Options[2]}
          recBearingClass={bearingClass}
          summary={overallSummary}
          rigFreq={rigFreq}
          testRunResult={testRunResult}
          cursorDiagResult={cursorDiagResult}
          defectPinResult={defectPinResult}
          onJumpToStage={(st) => {
            if (st === 'stage1_design') setActiveModule('task1_design');
            else {
              setActiveModule('task2_diagnosis');
              setT2StepIdx(st === 'stage2_incoming_qa' ? 3 : 4);
            }
          }}
        />
      )}

      {/* 5. Open Free Sandbox */}
      {activeModule === 'free_sandbox' && (
        <MetrologyWorkbench embeddedSandbox />
      )}

      {/* Reference Handbook Modal */}
      <Dialog open={handbookOpen} onOpenChange={setHandbookOpen}>
        <DialogContent className="max-h-[85vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              航空机械互换性与测量技术 1:1 参数化国标图纸库（点击任意图无损放大）
            </DialogTitle>
            <DialogDescription>
              所有图纸均按 GB/T 4458.1 / GB/T 1800.1 / GB/T 275 / ISO 15243 实时参数化绘制，与当前三维 CAD 模型 1:1 对应。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <h4 className="mb-2 text-xs font-bold text-blue-700">
                任务一 · 航空主轴选型与互换性设计（6 套 1:1 参数化国标工程图）
              </h4>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { title: '1. 航空发动机转子与载荷谱图', caption: 'HB 5800 · SolidWorks 40件套同步', idx: 0 },
                  { title: '2. 滚动轴承剖面与端面双视图', caption: 'GB/T 276/292/297 · 6206/7206AC/30206', idx: 1 },
                  { title: '3. Ø30 轴颈配合与 KM6 锁母图', caption: 'GB/T 275 / 1800.1 · 实时公差带', idx: 2 },
                  { title: '4. 平键 / 16齿渐开线花键双视图', caption: 'GB/T 1096 / GB/T 3478', idx: 3 },
                  { title: '5. 18/26齿真实渐开线齿轮啮合图', caption: 'ISO 53 / GB/T 10095 · β=0°/15°', idx: 4 },
                  { title: '6. 主轴支承总成纵剖面国标总图', caption: 'GB/T 4458.1 · 单列轴承+KM6+齿轮', isBp: true },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => {
                      setHandbookOpen(false);
                      setLightboxDoc(
                        item.isBp
                          ? { title: item.title, caption: item.caption, isBlueprint: true }
                          : { title: item.title, caption: item.caption, stepBlueprintIndex: item.idx },
                      );
                    }}
                    className="flex flex-col justify-between rounded-lg border border-blue-100 bg-blue-50/40 p-3 text-left transition hover:border-blue-500 hover:bg-blue-50"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{item.title}</p>
                      <p className="mt-1 text-[11px] text-slate-600">{item.caption}</p>
                    </div>
                    <span className="mt-2 inline-flex w-fit items-center gap-1 rounded bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                      <ZoomIn className="size-3" />
                      打开 1:1 参数化工程图
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold text-orange-700">
                任务二 · 航空轴承故障诊断与精密计量（4 套 1:1 参数化诊断工程图）
              </h4>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  { title: '1. ISO 15243 滚动轴承失效剖面图谱', caption: '点蚀剥落 / 微动氧化磨损 / 三棱圆变形', idx: 0 },
                  { title: '2. GB/T 307.3 圆度与 Ra/Rz 评定规范图', caption: 'LSC 极坐标圆度 + λc=0.8 mm 滤波', idx: 1 },
                  { title: '3. GB/T 3177 量具不确定度校核图', caption: 'MPE vs IT6 (13 μm) 三分之一原则', idx: 2 },
                  { title: '4. 6205 轴承试验台原理与特征频率图', caption: `当前 ${rigFreq.rpm} rpm · BPFO=${rigFreq.bpfoHz.toFixed(1)} Hz`, idx: 4 },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => {
                      setHandbookOpen(false);
                      setLightboxDoc({
                        title: item.title,
                        caption: item.caption,
                        task2BlueprintIndex: item.idx,
                      });
                    }}
                    className="flex flex-col justify-between rounded-lg border border-orange-100 bg-orange-50/40 p-3 text-left transition hover:border-orange-500 hover:bg-orange-50"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{item.title}</p>
                      <p className="mt-1 text-[11px] text-slate-600">{item.caption}</p>
                    </div>
                    <span className="mt-2 inline-flex w-fit items-center gap-1 rounded bg-orange-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                      <ZoomIn className="size-3" />
                      打开 1:1 诊断工程图
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* High-Res Vector Lightbox */}
      <EngineeringDrawingLightbox
        open={lightboxDoc !== null}
        onClose={() => setLightboxDoc(null)}
        title={lightboxDoc?.title ?? ''}
        caption={lightboxDoc?.caption}
        src={lightboxDoc?.src}
        customContent={
          lightboxDoc?.isBlueprint ? (
            <AssemblyBlueprintSvg evaluation={stage1Eval} />
          ) : lightboxDoc?.stepBlueprintIndex !== undefined ? (
            <StepEngineeringBlueprintSvg
              stepIndex={lightboxDoc.stepBlueprintIndex}
              evaluation={stage1Eval}
            />
          ) : lightboxDoc?.task2BlueprintIndex !== undefined ? (
            <Task2BlueprintSvg
              stepIndex={lightboxDoc.task2BlueprintIndex}
              faultKind={t2Options[0]}
              metricKind={t2Options[1]}
              toolKind={t2Options[2]}
              rigFreq={rigFreq}
            />
          ) : undefined
        }
      />
    </div>
  );
}
