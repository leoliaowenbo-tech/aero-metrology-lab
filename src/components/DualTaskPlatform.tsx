'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { withBasePath } from '@/lib/assetPath';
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
  TASK1_DESIGN_STEPS,
  TASK2_DIAGNOSIS_STEPS,
  analyzePolarWaveform,
  buildStage1SelectionFromSteps,
  computeBearingFaultFrequencies,
  computeOverallCurriculumSummary,
  evaluateBearingDiagnosisAttempt,
  evaluateStage1Design,
  evaluateStage2Progress,
  mapTask2ToolChoiceToInstrument,
  sampleDialIndicatorReadingMm,
  PRESET_WORKPIECES,
  useMetrologyStore,
  type ActiveModuleKind,
  type BearingAccuracyClass,
  type BearingStructureKind,
  type EngineSpindleKind,
  type Task2FaultKind,
  type TorqueKeyKind,
  type TransmissionGearKind,
} from '@/core/metrology';
import { AssemblyBlueprintSvg } from './AssemblyBlueprintSvg';
import {
  DecisionConsolePanel,
  DualTaskTopBar,
  TaskHallView,
} from './DualTaskShell';
import { EngineeringDrawingLightbox } from './EngineeringDrawingLightbox';
import { HANDBOOK_DRAWINGS, MetrologyWorkbench } from './MetrologyWorkbench';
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

export function DualTaskPlatform() {
  const [activeModule, setActiveModule] = useState<ActiveModuleKind>(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('sandbox') === '1') return 'free_sandbox';
    }
    return 'task1_design';
  });

  // Onboarding modal & arrow tour
  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('sandbox') === '1' || sp.get('notour') === '1') return false;
    }
    return true;
  });
  const [isTourActive, setIsTourActive] = useState<boolean>(false);

  // Handbook & Drawing Lightbox
  const [handbookOpen, setHandbookOpen] = useState<boolean>(false);
  const [lightboxDoc, setLightboxDoc] = useState<{
    title: string;
    caption?: string;
    src?: string;
    isBlueprint?: boolean;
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
  const [step5ViewMode, setStep5ViewMode] = useState<'3d' | 'blueprint'>('3d');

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

  const activeStepDrawingSvg =
    (currentSelectedOption &&
      currentStepSpec.optionDrawingSvgMap?.[currentSelectedOption]) ||
    currentStepSpec.defaultDrawingSvg;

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
          text: `斜齿轮啮合产生附加轴向力 Fa = Ft·tan18°，当前搭配「${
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
                        onClick={() => setStep5ViewMode('3d')}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          step5ViewMode === '3d'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        3D 动态总成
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
                                'GB/T 4458.1 半剖视总装工程图 · 支持 60%–250% 无损矢量缩放',
                              isBlueprint: true,
                            }
                          : {
                              title: `${currentStepSpec.shortNavTitleZh} — 配套国标工程规范图`,
                              caption: currentStepSpec.standardCodeZh,
                              src: activeStepDrawingSvg,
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
                {t1StepIdx === 5 && step5ViewMode === 'blueprint' ? (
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
                  <div
                    onClick={() =>
                      setLightboxDoc({
                        title: `航空主轴支承总成参数化国标装配图 (Ø30 ${t1Options[2]} / Ø62 ${housingSymbol})`,
                        caption: '支持 60%–250% 无损矢量缩放审图',
                        isBlueprint: true,
                      })
                    }
                    className="group relative cursor-zoom-in overflow-hidden rounded-xl border bg-white p-1.5"
                  >
                    <AssemblyBlueprintSvg evaluation={stage1Eval} />
                    <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-slate-900/80 px-2 py-0.5 text-[10px] text-white group-hover:bg-blue-600">
                      <ZoomIn className="size-3" />
                      全屏放大总装图
                    </span>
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
                        onClick={() =>
                          setLightboxDoc({
                            title: `${currentStepSpec.shortNavTitleZh} — 配套工程规范图`,
                            caption: currentStepSpec.standardCodeZh,
                            src: activeStepDrawingSvg,
                          })
                        }
                      >
                        <FileImage className="size-3.5" />
                        配套图纸放大
                      </Button>
                    </div>
                  </div>

                  <div className="relative flex-1 bg-slate-100">
                    <DesignStageCanvas
                      stepIndex={1}
                      evaluation={stage1Eval}
                      isExploded={isExploded}
                      isCutaway={isCutaway}
                      isSpinning={isSpinning}
                      showLabels={showLabels}
                    />

                    {/* Step 5 (idx 4) Live Characteristic Fault Frequency Preview HUD */}
                    {t2StepIdx === 4 && (
                      <div className="absolute top-4 right-4 w-72 rounded-xl border border-slate-200 bg-white/95 p-3.5 text-xs shadow-lg backdrop-blur">
                        <div className="flex items-center justify-between font-bold text-slate-900">
                          <span>主轴转速</span>
                          <span className="font-mono text-orange-600">
                            {rigFreq.rpm} rpm
                          </span>
                        </div>
                        <input
                          type="range"
                          min={300}
                          max={2400}
                          step={60}
                          value={testRigRpm}
                          onChange={(e) => setTestRigRpm(Number(e.target.value))}
                          className="mt-2 h-1.5 w-full cursor-pointer accent-orange-600"
                        />
                        <div className="mt-2.5 space-y-1 border-t pt-2 font-mono text-[11px]">
                          <div className="text-[10px] text-slate-500">
                            特征频率 (fr = {rigFreq.shaftFreqHz} Hz)
                          </div>
                          <div className="flex justify-between">
                            <span>FTF (保持架)</span>
                            <span>{rigFreq.ftfHz.toFixed(1)} Hz</span>
                          </div>
                          <div className="flex justify-between rounded bg-orange-50 px-1.5 py-0.5 font-bold text-orange-700">
                            <span>BPFO (外圈) ← 本故障</span>
                            <span>{rigFreq.bpfoHz.toFixed(1)} Hz</span>
                          </div>
                          <div className="flex justify-between">
                            <span>BPFI (内圈)</span>
                            <span>{rigFreq.bpfiHz.toFixed(1)} Hz</span>
                          </div>
                          <div className="flex justify-between">
                            <span>2×BSF (滚动体)</span>
                            <span>{rigFreq.twoBsfHz.toFixed(1)} Hz</span>
                          </div>
                        </div>
                      </div>
                    )}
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
                  if (t2StepIdx === 0) next[0] = val as Task2FaultKind;
                  else if (t2StepIdx === 1) next[1] = val;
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
              航空机械互换性与测量技术参考图纸库（点击任意图无损放大）
            </DialogTitle>
            <DialogDescription>
              全部采用 GB/T 1800.1 / GB/T 275 / GB/T 307.1 学术级矢量工程图。
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {HANDBOOK_DRAWINGS.map((doc) => (
              <button
                key={doc.src}
                type="button"
                onClick={() => {
                  setHandbookOpen(false);
                  setLightboxDoc({
                    title: doc.title,
                    caption: doc.caption,
                    src: doc.src,
                  });
                }}
                className="group overflow-hidden rounded-lg border bg-white text-left shadow-xs transition hover:border-blue-500"
              >
                <div className="relative flex h-44 items-center justify-center bg-slate-50 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={withBasePath(doc.src)}
                    alt={doc.title}
                    className="max-h-full max-w-full object-contain"
                  />
                  <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-slate-900/80 px-2 py-0.5 text-[10px] text-white group-hover:bg-blue-600">
                    <ZoomIn className="size-3" />
                    点击放大
                  </span>
                </div>
                <div className="border-t p-2.5">
                  <p className="text-xs font-semibold text-slate-900">
                    {doc.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {doc.caption}
                  </p>
                </div>
              </button>
            ))}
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
          ) : undefined
        }
      />
    </div>
  );
}
