'use client';

/**
 * Phase 0 Full-Screen Interactive 3D Metrology & Interchangeability Workbench.
 *
 * Connects:
 * - Dynamic Three.js / R3F WorkbenchCanvas (`cad_bvh` and `defect_instrument` modes)
 * - Free-Trial Action Controls (no hard locks; causal physics consequences + diagnostics)
 * - GB/T 1800.1 Tolerance & Fit Evaluation Calculator
 * - Action Telemetry Bus Log & Aerospace Reference Drawings Modal
 */

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Crosshair,
  Download,
  Gauge,
  HelpCircle,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  ShieldAlert,
  Sparkles,
  Unlock,
  Wrench,
  ZoomIn,
} from 'lucide-react';
import { CAD_PART_CATALOG } from '@/core/assets/partCatalog';
import { withBasePath } from '@/lib/assetPath';
import {
  INSTRUMENT_SPECS,
  PRESET_WORKPIECES,
  analyzePolarWaveform,
  calculateToleranceBand,
  checkInstrumentCapability,
  computeOverallCurriculumSummary,
  computeRoundnessSummary,
  evaluateBearingDiagnosisAttempt,
  evaluateFit,
  evaluateStage1Design,
  evaluateStage2Progress,
  getBearingBoreTolerance,
  sampleRoughnessProfile,
  simulateBearingFitAssembly,
  simulateLimitGaugeCheck,
  useMetrologyStore,
  type BearingAccuracyClass,
  type BearingDiagnosisEvalResult,
  type InstrumentKind,
  type MeasurementAttemptRecord,
  type MeasurementPhysicsOutput,
  type PolarSamplePoint,
  type Stage1DesignEvaluation,
  type Stage1DesignSelection,
  type StudentFaultDiagnosisChoice,
  type TrainingStageId,
} from '@/core/metrology';
import type { ProbeMeasurementState } from '@/engine3d/WorkbenchCanvas';
import {
  GuidedMissionHeader,
  Stage2WorkOrderBanner,
  Stage3FaultOrderBanner,
  type WorkbenchFlowMode,
} from './GuidedMissionHeader';
import { EngineeringDrawingLightbox } from './EngineeringDrawingLightbox';
import { OnboardingTourOverlay } from './OnboardingTourOverlay';
import { PolarRoundnessChart } from './PolarRoundnessChart';
import { RoughnessProfileChart } from './RoughnessProfileChart';
import { Stage1UnifiedPanel } from './Stage1DesignStudio';
import { Stage4DeliverableView } from './Stage4DeliverableView';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const WorkbenchCanvas = dynamic(
  () => import('@/engine3d/WorkbenchCanvas').then((m) => m.WorkbenchCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-sm font-medium text-slate-600">
        正在初始化 Three.js 虚仿计量工作台与 BVH 空间引擎...
      </div>
    ),
  },
);

export const HANDBOOK_DRAWINGS = [
  {
    title: '公差带与配合制原理图 (GB/T 1800.1)',
    src: '/fit-tolerance-zone.svg',
    caption: '基孔制 / 基轴制基本偏差与 IT6–IT7 公差带分布图。',
  },
  {
    title: '过盈配合 (k6) 压紧装配剖面',
    src: '/fit-interference-k6.svg',
    caption: '重载旋转内圈采用 k6 正偏差配合防止内圈蠕动打滑。',
  },
  {
    title: '过渡配合 (js6) 精密定心示意',
    src: '/fit-transition-js6.svg',
    caption: '兼顾高精度同轴定心与可拆装性的对称过渡公差带。',
  },
  {
    title: '间隙配合 (h7/g6) 游动端支撑示意',
    src: '/fit-clearance-h7.svg',
    caption: '允许受热膨胀轴向自由游动的静载荷支撑配合。',
  },
  {
    title: '涡扇航空发动机主轴转子总成 (CFM56)',
    src: '/engine-turbofan.svg',
    caption: '高低压转子双同轴多支点轴承分布与热-力耦合工况工程简图。',
  },
  {
    title: '滚动轴承典型配合工程图 (GB/T 275)',
    src: '/bearing-fit.svg',
    caption: '航空发动机转子支撑轴承装配及轴肩/座孔公差基准纵剖面图。',
  },
  {
    title: '角接触球轴承与深沟球轴承结构',
    src: '/angular-contact-bearing.svg',
    caption: '承受双向轴向-径向联合载荷的高速主轴角接触轴承构型。',
  },
  {
    title: '圆锥滚子轴承结构与游隙调节',
    src: '/bearing-tapered.svg',
    caption: '重载减速器/辅机支承圆锥滚子轴承内外圈分离装配特征。',
  },
  {
    title: '外径千分尺结构与读数分解',
    src: '/micrometer.svg',
    caption: '固定套筒 0.5 mm 螺距与微分筒 50 等分（分度值 0.01 mm）。',
  },
  {
    title: '机械式百分表齿轮放大传动原理',
    src: '/dial-indicator.svg',
    caption: '测杆齿条驱动大小指针读取 0.01 mm 径向跳动与轴向端跳。',
  },
  {
    title: '表面粗糙度触针式轮廓仪原理',
    src: '/roughness-meter.svg',
    caption: '金刚石触针沿取样长度 lr 扫描中线评定 Ra 与 Rz。',
  },
  {
    title: '圆度与径向圆跳动检测示意',
    src: '/measure-roundness.svg',
    caption: 'V 型块或定心转台配合百分表检测棱圆度、偏心及 TIR。',
  },
  {
    title: '轴承滚道疲劳剥落 (Spalling) 图谱',
    src: '/diagnosis-pitting.svg',
    caption: '过盈过大或交变接触应力导致的次表面起源剥落坑。',
  },
  {
    title: '轴承内圈微动磨损 (Fretting Wear) 图谱',
    src: '/diagnosis-wear.svg',
    caption: '配合过松引发内圈与轴颈相对滑移蠕动及表面擦伤。',
  },
] as const;

const EMPTY_PROBE: ProbeMeasurementState = {
  hoverPointMm: null,
  hoverMeshName: null,
  pointA: null,
  pointB: null,
  measuredSpanMm: null,
};

export interface MetrologyWorkbenchProps {
  readonly embeddedSandbox?: boolean;
}

export function MetrologyWorkbench({
  embeddedSandbox = false,
}: MetrologyWorkbenchProps = {}) {
  // Guided university training mission state vs free sandbox mode
  const [flowMode, setFlowMode] = useState<WorkbenchFlowMode>(() => {
    if (embeddedSandbox) return 'sandbox';
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('sandbox') === '1') return 'sandbox';
    }
    return 'guided';
  });
  const [activeStage, setActiveStage] = useState<TrainingStageId>('stage1_design');
  const [rightTab, setRightTab] = useState<string>('measure');
  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(() => {
    if (embeddedSandbox) return false;
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('sandbox') === '1' || sp.get('notour') === '1') return false;
    }
    return true;
  });
  const [isTourActive, setIsTourActive] = useState<boolean>(false);
  const [handbookOpen, setHandbookOpen] = useState<boolean>(false);
  const [handbookLightboxIdx, setHandbookLightboxIdx] = useState<number | null>(null);

  const [stage1Selection, setStage1Selection] = useState<Stage1DesignSelection>({
    engineKind: 'turbofan',
    bearingKind: 'angular_contact',
    bearingClass: 'P5',
    nominalShaftMm: 30,
    shaftToleranceSymbol: 'k6',
    housingToleranceSymbol: 'H7',
    keyKind: 'involute_spline',
    gearKind: 'helical_gear',
    rationaleNote:
      '民航大涵道比涡扇高压主轴承受 12000+ rpm 高转速与 24kN 轴向推力，选用 P5 级角接触球轴承配 Ø30 k6 过盈防内圈蠕动，座孔 Ø62 H7 留热膨胀游动间隙，渐开线花键自动定心传扭。',
  });
  const [stage1LockedEval, setStage1LockedEval] =
    useState<Stage1DesignEvaluation | null>(null);

  const [labMode, setLabMode] = useState<'defect_instrument' | 'cad_bvh'>('defect_instrument');
  const [selectedPartId, setSelectedPartId] = useState<string>(CAD_PART_CATALOG[1]?.id ?? CAD_PART_CATALOG[0].id);
  const [isSpinning, setIsSpinning] = useState<boolean>(true);
  const [showLiveHint, setShowLiveHint] = useState<boolean>(true);
  const [studentInputStr, setStudentInputStr] = useState<string>('');
  const [studentVerdict, setStudentVerdict] = useState<'pass' | 'reject' | null>(null);
  const [lastAttempt, setLastAttempt] = useState<MeasurementAttemptRecord | null>(null);

  const [probeState, setProbeState] = useState<ProbeMeasurementState>(EMPTY_PROBE);

  const [livePhysics, setLivePhysics] = useState<MeasurementPhysicsOutput | null>(null);
  const [liveStrokeMm, setLiveStrokeMm] = useState<number | null>(null);
  const [liveDisplayedJawMm, setLiveDisplayedJawMm] = useState<number | null>(null);
  const [liveAngleRad, setLiveAngleRad] = useState<number>(0);
  const [spinSpeedMultiplier, setSpinSpeedMultiplier] = useState<number>(1);
  const [polarSamples, setPolarSamples] = useState<PolarSamplePoint[]>([]);

  // Phase 2 root-cause diagnosis & corrective bearing fit state
  const [studentFaultChoice, setStudentFaultChoice] =
    useState<StudentFaultDiagnosisChoice>('fatigue_spalling');
  const [recShaftSymbol, setRecShaftSymbol] = useState<string>('k6');
  const [recBearingClass, setRecBearingClass] = useState<BearingAccuracyClass>('P5');
  const [diagnosisResult, setDiagnosisResult] =
    useState<BearingDiagnosisEvalResult | null>(null);

  // GB/T calculator inputs
  const [fitNominalMm, setFitNominalMm] = useState<number>(30);
  const [fitHoleSymbol, setFitHoleSymbol] = useState<string>('H7');
  const [fitShaftSymbol, setFitShaftSymbol] = useState<string>('k6');

  // Zustand store selectors
  const activeTool = useMetrologyStore((s) => s.activeTool);
  const activeWorkpieceId = useMetrologyStore((s) => s.activeWorkpieceId);
  const zeroErrorMm = useMetrologyStore((s) => s.zeroErrorMm);
  const isZeroCalibrated = useMetrologyStore((s) => s.isZeroCalibrated);
  const isSurfaceCleaned = useMetrologyStore((s) => s.isSurfaceCleaned);
  const isLockScrewTightened = useMetrologyStore((s) => s.isLockScrewTightened);
  const axialTiltDeg = useMetrologyStore((s) => s.axialTiltDeg);
  const lateralOffsetMm = useMetrologyStore((s) => s.lateralOffsetMm);
  const axialFrac01 = useMetrologyStore((s) => s.axialFrac01);
  const manualJawOpeningMm = useMetrologyStore((s) => s.manualJawOpeningMm);
  const chuckEccentricityUm = useMetrologyStore((s) => s.chuckEccentricityUm);
  const threeJawOverclampUm = useMetrologyStore((s) => s.threeJawOverclampUm);
  const manualAngleDeg = useMetrologyStore((s) => s.manualAngleDeg);
  const isSettingRodInserted = useMetrologyStore((s) => s.isSettingRodInserted);
  const activeGaugeEnd = useMetrologyStore((s) => s.activeGaugeEnd);
  const gaugeForceMode = useMetrologyStore((s) => s.gaugeForceMode);
  const roughnessCutoffMm = useMetrologyStore((s) => s.roughnessCutoffMm);
  const isExamMode = useMetrologyStore((s) => s.isExamMode);
  const defectVisualGain = useMetrologyStore((s) => s.defectVisualGain);
  const cameraPreset = useMetrologyStore((s) => s.cameraPreset);
  const events = useMetrologyStore((s) => s.events);
  const attempts = useMetrologyStore((s) => s.attempts);

  const setActiveTool = useMetrologyStore((s) => s.setActiveTool);
  const setActiveWorkpiece = useMetrologyStore((s) => s.setActiveWorkpiece);
  const calibrateZero = useMetrologyStore((s) => s.calibrateZero);
  const injectRandomZeroError = useMetrologyStore((s) => s.injectRandomZeroError);
  const toggleSurfaceCleaned = useMetrologyStore((s) => s.toggleSurfaceCleaned);
  const toggleLockScrew = useMetrologyStore((s) => s.toggleLockScrew);
  const setAlignment = useMetrologyStore((s) => s.setAlignment);
  const setAxialFrac = useMetrologyStore((s) => s.setAxialFrac);
  const setManualJawOpening = useMetrologyStore((s) => s.setManualJawOpening);
  const setChuckClamping = useMetrologyStore((s) => s.setChuckClamping);
  const setManualAngleDeg = useMetrologyStore((s) => s.setManualAngleDeg);
  const toggleSettingRod = useMetrologyStore((s) => s.toggleSettingRod);
  const setLimitGaugeControls = useMetrologyStore((s) => s.setLimitGaugeControls);
  const setRoughnessCutoff = useMetrologyStore((s) => s.setRoughnessCutoff);
  const toggleExamMode = useMetrologyStore((s) => s.toggleExamMode);
  const setDefectVisualGain = useMetrologyStore((s) => s.setDefectVisualGain);
  const setCameraPreset = useMetrologyStore((s) => s.setCameraPreset);
  const logEvent = useMetrologyStore((s) => s.logEvent);
  const recordAttempt = useMetrologyStore((s) => s.recordAttempt);
  const resetWorkbench = useMetrologyStore((s) => s.resetWorkbench);

  const handleLivePhysicsChange = useCallback(
    (
      physics: MeasurementPhysicsOutput | null,
      plungerStrokeMm: number | null,
      displayedJawMm: number | null,
      angleRad?: number | null,
    ) => {
      setLivePhysics(physics);
      setLiveStrokeMm(plungerStrokeMm);
      setLiveDisplayedJawMm(displayedJawMm);
      if (typeof angleRad === 'number') {
        setLiveAngleRad(angleRad);
      }
    },
    [],
  );

  const handlePolarSample = useCallback((incoming: PolarSamplePoint | PolarSamplePoint[]) => {
    const batch = Array.isArray(incoming) ? incoming : [incoming];
    const twoPi = Math.PI * 2;
    const binSize = twoPi / 72;

    setPolarSamples((prev) => {
      let next: PolarSamplePoint[] | null = null;
      for (const sample of batch) {
        const normAng = ((sample.angleRad % twoPi) + twoPi) % twoPi;
        const snappedAng = Math.round(normAng / binSize) % 72;
        const canonicalAng = snappedAng * binSize;
        const arr = next ?? prev;
        const idx = arr.findIndex((p) => Math.abs(p.angleRad - canonicalAng) < 0.02);
        if (idx >= 0) {
          if (Math.abs(arr[idx].readingMm - sample.readingMm) < 1e-5) continue;
          next = next ?? [...prev];
          next[idx] = { angleRad: canonicalAng, readingMm: sample.readingMm };
        } else {
          next = next ?? [...prev];
          next.push({ angleRad: canonicalAng, readingMm: sample.readingMm });
        }
      }
      return next ?? prev;
    });
  }, []);

  const currentWorkpiece =
    PRESET_WORKPIECES[activeWorkpieceId] ?? PRESET_WORKPIECES.shaft_30_k6_journal;

  const polarAnalysis = useMemo(
    () => analyzePolarWaveform(polarSamples),
    [polarSamples],
  );

  const roundnessSummary = useMemo(
    () => computeRoundnessSummary(currentWorkpiece, 0.5, 180),
    [currentWorkpiece],
  );

  const activeWorkpieceTolerance = useMemo(() => {
    if (currentWorkpiece.id === 'bearing_50_faulty_inner') {
      return getBearingBoreTolerance(currentWorkpiece.nominalDiameterMm, 'P0');
    }
    if (currentWorkpiece.id === 'bearing_50_healthy_inner') {
      return getBearingBoreTolerance(currentWorkpiece.nominalDiameterMm, 'P5');
    }
    try {
      return calculateToleranceBand(
        currentWorkpiece.toleranceSymbol ?? 'k6',
        currentWorkpiece.nominalDiameterMm,
      );
    } catch {
      return null;
    }
  }, [currentWorkpiece]);

  const gbtFitEvaluation = useMemo(() => {
    try {
      const fit = evaluateFit(fitNominalMm, fitHoleSymbol, fitShaftSymbol);
      const spec = INSTRUMENT_SPECS[activeTool];
      const capability = checkInstrumentCapability(
        spec.maxPermissibleErrorMm,
        fit.shaft.toleranceUm,
      );
      return { fit, capability, error: null as string | null };
    } catch (err) {
      return {
        fit: null,
        capability: null,
        error: err instanceof Error ? err.message : '公差带代号超出标准范围',
      };
    }
  }, [fitNominalMm, fitHoleSymbol, fitShaftSymbol, activeTool]);

  const liveLimitGaugeCheck = useMemo(() => {
    if (activeTool !== 'limit_gauge' || !activeWorkpieceTolerance) return null;
    return simulateLimitGaugeCheck(
      currentWorkpiece,
      activeWorkpieceTolerance,
      gaugeForceMode,
    );
  }, [activeTool, currentWorkpiece, activeWorkpieceTolerance, gaugeForceMode]);

  const liveRoughnessTrace = useMemo(() => {
    if (activeTool !== 'roughness_profilometer') return null;
    return sampleRoughnessProfile(currentWorkpiece, roughnessCutoffMm, liveAngleRad);
  }, [activeTool, currentWorkpiece, roughnessCutoffMm, liveAngleRad]);

  const handleExportMarkdownReport = () => {
    const nowStr = new Date().toLocaleString('zh-CN');
    const lines: string[] = [
      '# 《互换性与测量技术》3D 虚拟仿真实验报告',
      '',
      `- 导出时间：${nowStr}`,
      `- 当前模式：${isExamMode ? '盲测考核模式' : '自由探究模式'}`,
      `- 当前试件：${currentWorkpiece.nameZh} (${currentWorkpiece.toleranceSymbol ?? '--'})`,
      '',
      '## 一、尺寸与形位测量评定记录',
      '',
    ];
    if (attempts.length === 0) {
      lines.push('> 暂无提交的尺寸/量规测量评定记录。', '');
    } else {
      attempts.forEach((a, idx) => {
        lines.push(
          `### 记录 ${idx + 1}：${a.workpieceId} · ${INSTRUMENT_SPECS[a.toolKind].nameZh}`,
          `- 填报读数：${a.studentReadingMm !== null ? `${a.studentReadingMm.toFixed(3)} mm` : '属性量规免读数'}`,
          `- 合格判定：${a.studentVerdict === 'pass' ? '合格 (Pass)' : a.studentVerdict === 'reject' ? '超差报废 (Reject)' : '未选择'}`,
          `- 综合得分：**${a.scoreOutOf100 ?? '--'} / 100**`,
          ...a.diagnosticsZh.map((d) => `  - ${d}`),
          '',
        );
      });
    }

    lines.push(
      '## 二、极坐标圆度 (RONt) 与轴承配合故障诊断',
      `- 周向扫查覆盖率：${(polarAnalysis.coverageRatio * 100).toFixed(0)}%`,
      `- TIR 总跳动：${(polarAnalysis.tirMm * 1000).toFixed(1)} μm · 去偏心圆度 RONt：${(polarAnalysis.estimatedFormRontMm * 1000).toFixed(1)} μm`,
      `- 谐波谱：C1=${polarAnalysis.harmonicsUm.c1EccentricityUm} μm, C2=${polarAnalysis.harmonicsUm.c2OvalityUm} μm, C3=${polarAnalysis.harmonicsUm.c3TrilobeUm} μm`,
      `- 特征摘要：${polarAnalysis.signatureSummaryZh}`,
      '',
    );
    if (diagnosisResult) {
      lines.push(
        `- 故障诊断与选配得分：**${diagnosisResult.scoreOutOf100} / 100** (${recShaftSymbol} + ${recBearingClass})`,
        ...diagnosisResult.diagnosticsZh.map((d) => `  - ${d}`),
        '',
      );
    }

    const mdContent = lines.join('\n');
    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `互换性与测量技术_实验报告_${Date.now()}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    logEvent({
      category: 'decision',
      severity: 'success',
      summaryZh: `已生成并导出实验报告（含 ${attempts.length} 条测量评定记录）`,
    });
  };

  const handleSubmitAttempt = () => {
    const spec = INSTRUMENT_SPECS[activeTool];
    const parsed = studentInputStr.trim() === '' ? null : Number(studentInputStr);
    let readingNum = parsed !== null && !Number.isNaN(parsed) ? parsed : null;

    let trueDim = livePhysics?.trueDimensionMm ?? currentWorkpiece.nominalDiameterMm;
    if (activeTool === 'roughness_profilometer' && liveRoughnessTrace) {
      trueDim = liveRoughnessTrace.raUm;
    } else if (activeTool === 'limit_gauge' && liveLimitGaugeCheck) {
      trueDim = liveLimitGaugeCheck.matingVirtualSizeMm;
      if (readingNum === null) {
        readingNum = liveLimitGaugeCheck.matingVirtualSizeMm;
      }
    }

    const mode =
      activeTool === 'dial_indicator_001' || activeTool === 'roughness_profilometer'
        ? 'length_step'
        : currentWorkpiece.surfaceType === 'internal'
          ? 'inside_bore'
          : 'outside_diameter';

    const isSelfLockingTool =
      activeTool === 'outside_micrometer_001' ||
      activeTool === 'inside_micrometer_001' ||
      activeTool === 'dial_indicator_001' ||
      activeTool === 'bore_gauge_001' ||
      activeTool === 'limit_gauge' ||
      activeTool === 'roughness_profilometer';

    const record = recordAttempt({
      workpieceId: currentWorkpiece.id,
      featureId:
        currentWorkpiece.surfaceType === 'internal'
          ? 'inner_bore_feature'
          : 'external_shaft_feature',
      toolKind: activeTool,
      mode,
      trueDimensionMm: trueDim,
      zeroErrorMm:
        activeTool === 'limit_gauge' || activeTool === 'roughness_profilometer'
          ? 0
          : zeroErrorMm,
      isZeroCalibrated:
        activeTool === 'limit_gauge' || activeTool === 'roughness_profilometer'
          ? true
          : isZeroCalibrated,
      isSurfaceCleaned,
      axialTiltDeg,
      lateralOffsetMm,
      abbeTiltDeg:
        activeTool === 'vernier_caliper_002' || activeTool === 'vernier_caliper_005'
          ? axialTiltDeg * 0.15
          : 0,
      isLockedBeforeRead: isSelfLockingTool ? true : isLockScrewTightened,
      unlockedSlipMm: isLockScrewTightened ? 0 : 0.04,
      studentReadingMm: readingNum,
      studentVerdict,
      toleranceMinMm:
        activeTool === 'roughness_profilometer'
          ? 0
          : mode !== 'length_step'
            ? activeWorkpieceTolerance?.minMm
            : undefined,
      toleranceMaxMm:
        activeTool === 'roughness_profilometer'
          ? currentWorkpiece.roughnessRaUm
          : mode !== 'length_step'
            ? activeWorkpieceTolerance?.maxMm
            : undefined,
      toleranceUm:
        activeTool === 'roughness_profilometer'
          ? Math.round(currentWorkpiece.roughnessRaUm * 1000)
          : activeWorkpieceTolerance?.toleranceUm ?? spec.leastCountMm * 1000,
    });
    setLastAttempt(record);
  };

  const stage1LiveEval = useMemo(
    () => evaluateStage1Design(stage1Selection),
    [stage1Selection],
  );

  const stage2Tasks = useMemo(
    () => evaluateStage2Progress(attempts),
    [attempts],
  );

  const curriculumSummary = useMemo(
    () =>
      computeOverallCurriculumSummary(
        stage1LockedEval ?? stage1LiveEval,
        stage2Tasks,
        diagnosisResult,
      ),
    [stage1LockedEval, stage1LiveEval, stage2Tasks, diagnosisResult],
  );

  const handleMountStage2Subtask = useCallback(
    (workpieceId: string, toolId: InstrumentKind) => {
      setLabMode('defect_instrument');
      setIsSpinning(false);
      setActiveWorkpiece(workpieceId);
      setActiveTool(toolId);
      setStudentInputStr('');
      setStudentVerdict(null);
      setLastAttempt(null);
      setRightTab('measure');
    },
    [setActiveWorkpiece, setActiveTool],
  );

  const handleEnterStage3FaultSetup = useCallback(() => {
    setLabMode('defect_instrument');
    if (activeWorkpieceId !== 'bearing_50_faulty_inner') {
      setPolarSamples([]);
      setActiveWorkpiece('bearing_50_faulty_inner');
    }
    setActiveTool('dial_indicator_001');
    setIsSpinning(true);
    setSpinSpeedMultiplier(3);
    setRightTab('diagnosis');
  }, [activeWorkpieceId, setActiveWorkpiece, setActiveTool]);

  const handleSelectStage = useCallback(
    (nextStage: TrainingStageId) => {
      setActiveStage(nextStage);
      if (nextStage === 'stage2_incoming_qa') {
        setLabMode('defect_instrument');
        setRightTab('measure');
      } else if (nextStage === 'stage3_fault_diag') {
        handleEnterStage3FaultSetup();
      }
    },
    [handleEnterStage3FaultSetup],
  );

  const handleLockStage1AndAdvance = useCallback(() => {
    setStage1LockedEval(stage1LiveEval);
    setFitNominalMm(stage1Selection.nominalShaftMm);
    setFitShaftSymbol(stage1Selection.shaftToleranceSymbol);
    setFitHoleSymbol(stage1Selection.housingToleranceSymbol);
    logEvent({
      category: 'decision',
      severity: 'success',
      summaryZh: `已锁定阶段 01 航空主轴互换性设计方案（${stage1LiveEval.scoreOutOf100}分），进入阶段 02 进厂验收`,
    });
    handleMountStage2Subtask('shaft_30_k6_journal', 'outside_micrometer_001');
    setActiveStage('stage2_incoming_qa');
  }, [
    stage1LiveEval,
    stage1Selection,
    logEvent,
    handleMountStage2Subtask,
  ]);

  const effectiveLabMode: 'defect_instrument' | 'cad_bvh' =
    flowMode === 'guided' && activeStage === 'stage1_design'
      ? 'cad_bvh'
      : labMode;

  const effectiveSelectedPartId =
    flowMode === 'guided' && activeStage === 'stage1_design'
      ? stage1LiveEval.cadPreviewPartId
      : selectedPartId;

  const selectedCadPart =
    CAD_PART_CATALOG.find((p) => p.id === effectiveSelectedPartId) ?? CAD_PART_CATALOG[0];

  return (
    <div
      className={
        embeddedSandbox
          ? 'flex flex-1 flex-col overflow-hidden bg-slate-50 text-slate-900'
          : 'flex h-screen w-screen flex-col overflow-hidden bg-slate-50 text-slate-900 print:h-auto print:overflow-visible'
      }
    >
      {/* Top Toolbar */}
      <header className="flex min-h-11 shrink-0 items-center justify-between gap-3 border-b bg-white px-4 py-1 shadow-xs print:hidden">
        {!embeddedSandbox ? (
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sky-400">
            <Compass className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-bold tracking-tight text-slate-900">
                互换性与测量技术 · 航空轴承选型与三维故障诊断实训平台
              </h1>
              <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
                任务驱动实训闭环
              </Badge>
            </div>
            <p className="hidden truncate text-[11px] text-slate-500 2xl:block">
              阶段1 支承公差设计 → 阶段2 进厂零件三维验收 → 阶段3 异响轴承圆度溯源 → 阶段4 综合实训成果报告
            </p>
          </div>
        </div>
        ) : (
          <div className="text-xs font-semibold text-slate-700">
            00 级花岗岩三维精密计量实验台 · 视角与运转控制：
          </div>
        )}

        {/* Sandbox Raw Engine Switcher (shown in Free Sandbox Mode) */}
        {flowMode === 'sandbox' && (
          <div className="flex items-center gap-1.5 rounded-lg border bg-slate-100 p-1">
            <Button
              size="sm"
              variant={labMode === 'defect_instrument' ? 'default' : 'ghost'}
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => {
                setProbeState(EMPTY_PROBE);
                setLabMode('defect_instrument');
              }}
              data-testid="mode-defect-instrument"
            >
              <Gauge className="size-3.5" />
              微米误差工件 + 量具联调
            </Button>
            <Button
              size="sm"
              variant={labMode === 'cad_bvh' ? 'default' : 'ghost'}
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => {
                setProbeState(EMPTY_PROBE);
                setLivePhysics(null);
                setLiveStrokeMm(null);
                setLabMode('cad_bvh');
              }}
              data-testid="mode-cad-bvh"
            >
              <Crosshair className="size-3.5" />
              开源 CAD 零件库 + BVH 探针
            </Button>
          </div>
        )}

        {/* Camera & Utility Actions */}
        <div className="flex items-center gap-1.5">
          {(
            [
              ['bench', '全局工位'],
              ['workpiece', '工件近景'],
              ['scale_closeup', '刻度微距'],
              ['top', '俯视'],
            ] as const
          ).map(([preset, label]) => (
            <Button
              key={preset}
              size="sm"
              variant={cameraPreset === preset ? 'secondary' : 'outline'}
              className="h-7 px-2.5 text-xs"
              onClick={() => setCameraPreset(preset)}
              data-testid={`cam-${preset}`}
            >
              {label}
            </Button>
          ))}

          {labMode === 'defect_instrument' && (
            <>
              <Button
                size="sm"
                variant="outline"
                className="h-7 gap-1 px-2.5 text-xs"
                onClick={() => setIsSpinning((v) => !v)}
                data-testid="toggle-spin"
              >
                {isSpinning ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                {isSpinning ? '暂停旋转' : '继续旋转'}
              </Button>
              <Button
                size="sm"
                variant={spinSpeedMultiplier > 1 ? 'secondary' : 'outline'}
                className="h-7 px-2 font-mono text-[11px]"
                onClick={() => setSpinSpeedMultiplier((v) => (v === 1 ? 3 : 1))}
                data-testid="toggle-spin-speed"
              >
                {spinSpeedMultiplier}×扫查
              </Button>
            </>
          )}

          <Button
            size="sm"
            variant={isExamMode ? 'destructive' : 'outline'}
            className="h-7 gap-1 px-2 text-xs"
            onClick={toggleExamMode}
            data-testid="btn-exam-mode"
          >
            {isExamMode ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
            {isExamMode ? '考核锁定中' : '考核模式'}
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 px-2 text-xs"
            onClick={handleExportMarkdownReport}
            data-testid="btn-export-report"
          >
            <Download className="size-3.5" />
            导出报告
          </Button>

          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1 px-2 text-xs text-slate-600"
            onClick={() => {
              resetWorkbench();
              setPolarSamples([]);
              setDiagnosisResult(null);
              setStudentVerdict(null);
              setLastAttempt(null);
            }}
            data-testid="reset-workbench"
          >
            <RotateCcw className="size-3.5" />
            重置
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 border-amber-300 bg-amber-50 px-2.5 text-xs text-amber-900 hover:bg-amber-100"
            onClick={() => {
              setIsTourActive(false);
              setShowWelcomeModal(true);
            }}
            data-testid="btn-replay-tour"
          >
            <HelpCircle className="size-3.5" />
            操作导览
          </Button>

          {/* Reference Drawings Modal */}
          <Dialog open={handbookOpen} onOpenChange={setHandbookOpen}>
            <DialogTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className="h-7 gap-1.5 border-sky-200 bg-sky-50 px-2.5 text-xs text-sky-800 hover:bg-sky-100"
                data-testid="open-handbook"
              >
                <BookOpen className="size-3.5" />
                航空参考图纸与手册
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] max-w-4xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>航空机械互换性与测量技术参考图纸库（点击任意图放大）</DialogTitle>
                <DialogDescription>
                  全部为矢量国标工程图（GB/T 1800.1 / GB/T 275 / GB/T 307.1），点击任意卡片即可进入无损缩放审图灯箱。
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {HANDBOOK_DRAWINGS.map((doc, idx) => (
                  <button
                    key={doc.src}
                    type="button"
                    data-testid={`handbook-card-${idx}`}
                    onClick={() => {
                      setHandbookOpen(false);
                      setHandbookLightboxIdx(idx);
                    }}
                    className="group overflow-hidden rounded-lg border bg-white text-left shadow-xs transition hover:border-sky-400 hover:shadow-md"
                  >
                    <div className="relative flex h-44 items-center justify-center bg-slate-50 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={withBasePath(doc.src)}
                        alt={doc.title}
                        className="max-h-full max-w-full object-contain transition group-hover:scale-[1.02]"
                      />
                      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-slate-900/80 px-2 py-0.5 text-[10px] font-medium text-white group-hover:bg-sky-600">
                        <ZoomIn className="size-3" />
                        点击放大
                      </span>
                    </div>
                    <div className="border-t p-2.5">
                      <p className="text-xs font-semibold text-slate-900">{doc.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{doc.caption}</p>
                    </div>
                  </button>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Handbook High-Res Vector Lightbox */}
      <EngineeringDrawingLightbox
        open={handbookLightboxIdx !== null}
        onClose={() => setHandbookLightboxIdx(null)}
        title={
          handbookLightboxIdx !== null
            ? HANDBOOK_DRAWINGS[handbookLightboxIdx].title
            : ''
        }
        caption={
          handbookLightboxIdx !== null
            ? HANDBOOK_DRAWINGS[handbookLightboxIdx].caption
            : undefined
        }
        src={
          handbookLightboxIdx !== null
            ? HANDBOOK_DRAWINGS[handbookLightboxIdx].src
            : undefined
        }
        indexLabel={
          handbookLightboxIdx !== null
            ? `${handbookLightboxIdx + 1} / ${HANDBOOK_DRAWINGS.length}`
            : undefined
        }
        onPrev={() =>
          setHandbookLightboxIdx((idx) =>
            idx === null
              ? 0
              : (idx - 1 + HANDBOOK_DRAWINGS.length) % HANDBOOK_DRAWINGS.length,
          )
        }
        onNext={() =>
          setHandbookLightboxIdx((idx) =>
            idx === null ? 0 : (idx + 1) % HANDBOOK_DRAWINGS.length,
          )
        }
      />

      {/* Persistent 4-Stage Curriculum Stepper & Mode Bar */}
      {!embeddedSandbox && (
        <GuidedMissionHeader
          flowMode={flowMode}
          onFlowModeChange={setFlowMode}
          activeStage={activeStage}
          onSelectStage={handleSelectStage}
          stage1LockedEval={stage1LockedEval}
          stage2Tasks={stage2Tasks}
          stage3Eval={diagnosisResult}
          summary={curriculumSummary}
        />
      )}

      {/* Independent Welcome Modal & Arrow-Guided Interactive Tour */}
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

      {/* Stage 4 Final Engineering Deliverable View */}
      {flowMode === 'guided' && activeStage === 'stage4_deliverable' && (
        <Stage4DeliverableView
          stage1Eval={stage1LockedEval ?? stage1LiveEval}
          isStage1ExplicitlyLocked={stage1LockedEval !== null}
          stage2Tasks={stage2Tasks}
          attempts={attempts}
          polarSamples={polarSamples}
          polarAnalysis={polarAnalysis}
          stage3Eval={diagnosisResult}
          faultChoice={studentFaultChoice}
          recShaftSymbol={recShaftSymbol}
          recBearingClass={recBearingClass}
          summary={curriculumSummary}
          onJumpToStage={handleSelectStage}
        />
      )}

      {/* Main 2-Column Unified Workbench: Expansive 3D Viewport (Left) + Unified Task/Operation/Eval Console (Right) */}
      <div
        className={
          flowMode === 'guided' && activeStage === 'stage4_deliverable'
            ? 'hidden'
            : 'flex flex-1 overflow-hidden print:hidden'
        }
      >
        {/* Left/Main 3D Viewport */}
        <main
          className="relative flex-1 min-w-0 bg-slate-100"
          data-testid="workbench-3d-viewport"
        >
          <WorkbenchCanvas
            labMode={effectiveLabMode}
            selectedPartId={effectiveSelectedPartId}
            isSpinning={isSpinning}
            spinSpeedMultiplier={spinSpeedMultiplier}
            probeState={probeState}
            onLivePhysicsChange={handleLivePhysicsChange}
            onPolarSample={handlePolarSample}
            onProbeChange={setProbeState}
          />

          {/* Compact Corner Status Pills */}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-slate-300/80 bg-white/90 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-800 shadow-xs backdrop-blur">
              00 级花岗岩平板基准 Y = 0.000 mm
            </span>
            {effectiveLabMode === 'defect_instrument' ? (
              <span className="rounded-md border border-sky-200 bg-sky-50/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-900 shadow-xs backdrop-blur">
                {currentWorkpiece.nameZh} · RONt {(roundnessSummary.rontMm * 1000).toFixed(1)} μm
              </span>
            ) : (
              <span className="rounded-md border border-sky-200 bg-sky-50/95 px-2.5 py-1 text-[11px] font-semibold text-sky-900 shadow-xs backdrop-blur">
                三维预览：{selectedCadPart.nameZh}
                {probeState.measuredSpanMm !== null
                  ? ` · BVH 实测跨距 ${probeState.measuredSpanMm.toFixed(2)} mm`
                  : ' · 点击模型任意两点可实测三维尺寸'}
              </span>
            )}
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-slate-200/80 bg-white/85 px-2.5 py-1 text-[11px] text-slate-600 shadow-xs backdrop-blur">
            左键旋转 · 右键平移 · 滚轮缩放
            {effectiveLabMode === 'cad_bvh'
              ? ' · 点击零件表面任意两点进行 BVH 空间测距'
              : ' · 切换「刻度微距」直接读取 3D 刻度线'}
          </div>
        </main>

        {/* Right Unified Panel: Stage 1 Design Studio OR Unified Task + Operation + Readout/Diagnosis Console */}
        {flowMode === 'guided' && activeStage === 'stage1_design' ? (
          <Stage1UnifiedPanel
            selection={stage1Selection}
            onChange={(next) => {
              setProbeState(EMPTY_PROBE);
              setStage1Selection(next);
            }}
            evaluation={stage1LiveEval}
            isLocked={stage1LockedEval !== null}
            onLockAndAdvance={handleLockStage1AndAdvance}
          />
        ) : (
        <aside
          className="flex w-[490px] shrink-0 flex-col overflow-hidden border-l bg-white"
          data-testid="unified-right-panel"
        >
          {flowMode === 'guided' && activeStage === 'stage2_incoming_qa' && (
            <Stage2WorkOrderBanner
              tasks={stage2Tasks}
              activeWorkpieceId={activeWorkpieceId}
              activeToolId={activeTool}
              onMountSubtask={handleMountStage2Subtask}
              onProceedStage3={() => handleSelectStage('stage3_fault_diag')}
            />
          )}

          {flowMode === 'guided' && activeStage === 'stage3_fault_diag' && (
            <Stage3FaultOrderBanner
              activeWorkpieceId={activeWorkpieceId}
              activeToolId={activeTool}
              polarCoveragePct={Math.round(polarAnalysis.coverageRatio * 100)}
              stage3Eval={diagnosisResult}
              onMountFaultBearingSetup={handleEnterStage3FaultSetup}
              onStartSpinScan={() => {
                setIsSpinning(true);
                setSpinSpeedMultiplier(3);
              }}
              isSpinning={isSpinning}
              onProceedStage4={() => handleSelectStage('stage4_deliverable')}
            />
          )}

          <Tabs
            value={rightTab}
            onValueChange={(nextTab) => {
              setRightTab(nextTab);
              if (nextTab === 'cad_bvh') {
                setLabMode('cad_bvh');
              } else if (nextTab === 'measure' || nextTab === 'diagnosis') {
                setLabMode('defect_instrument');
              }
            }}
            className="flex flex-1 flex-col gap-0 overflow-hidden"
          >
            <TabsList className="mx-3 mt-2.5 grid w-auto shrink-0 grid-cols-5">
              <TabsTrigger value="measure" className="px-1 text-[11px]" data-testid="tab-measure">
                测量与判研
              </TabsTrigger>
              <TabsTrigger value="diagnosis" className="px-1 text-[11px]" data-testid="tab-diagnosis">
                <Activity className="mr-0.5 size-3" />
                故障诊断
              </TabsTrigger>
              <TabsTrigger value="cad_bvh" className="px-1 text-[11px]" data-testid="tab-cad-bvh">
                CAD探针
              </TabsTrigger>
              <TabsTrigger value="gbt" className="px-1 text-[11px]" data-testid="tab-gbt">
                GB/T公差
              </TabsTrigger>
              <TabsTrigger value="telemetry" className="px-1 text-[11px]" data-testid="tab-telemetry">
                日志({events.length})
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Unified Workpiece + Tool + Physical Calibration + Live Readout + Verdict */}
            <TabsContent value="measure" className="flex-1 space-y-3 overflow-y-auto p-3.5">
              {/* Compact Workpiece & Instrument Selectors */}
              <div className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-[10px] font-semibold text-slate-600">
                    1. 当前装夹误差试件
                  </span>
                  <select
                    value={currentWorkpiece.id}
                    onChange={(e) => {
                      setActiveWorkpiece(e.target.value);
                      setPolarSamples([]);
                      setDiagnosisResult(null);
                      setManualJawOpening(null);
                      setStudentVerdict(null);
                      setLastAttempt(null);
                    }}
                    data-testid="select-workpiece"
                    className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-[11px] font-medium"
                  >
                    {Object.values(PRESET_WORKPIECES).map((wp) => (
                      <option key={wp.id} value={wp.id}>
                        {wp.nameZh} ({wp.toleranceSymbol ?? `Ø${wp.nominalDiameterMm}`})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[10px] font-semibold text-slate-600">
                    2. 选用物理量具（可自由试错）
                  </span>
                  <select
                    value={activeTool}
                    onChange={(e) => setActiveTool(e.target.value as InstrumentKind)}
                    data-testid="select-instrument"
                    className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-[11px] font-medium"
                  >
                    <option value="outside_micrometer_001">外径千分尺 (25-50mm, 0.01)</option>
                    <option value="inside_micrometer_001">内径千分尺 (25-75mm, 0.01)</option>
                    <option value="vernier_caliper_002">游标卡尺 (0-150mm, 0.02)</option>
                    <option value="vernier_caliper_005">游标卡尺 (0-150mm, 0.05)</option>
                    <option value="bore_gauge_001">自定心内径百分表 (0.01)</option>
                    <option value="dial_indicator_001">杠杆/垂直百分表 (0.01)</option>
                    <option value="limit_gauge">光滑极限量规 (通止塞规/卡规)</option>
                    <option value="roughness_profilometer">触针式表面粗糙度仪 (Ra/Rz)</option>
                  </select>
                </label>
              </div>

              {/* Free-Trial Physical Operation & Calibration Panel */}
              <section className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/80 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    3. 物理校准与实操控制面板
                  </span>
                  <Badge
                    variant={isZeroCalibrated ? 'secondary' : 'destructive'}
                    className="text-[10px]"
                  >
                    {isZeroCalibrated ? '已校零' : '未校零'}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    size="sm"
                    variant={isZeroCalibrated ? 'secondary' : 'outline'}
                    className="h-7 text-[11px]"
                    onClick={calibrateZero}
                    data-testid="btn-calibrate-zero"
                  >
                    一键零位校准
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px]"
                    onClick={() => injectRandomZeroError(zeroErrorMm === 0.02 ? -0.015 : 0.02)}
                    data-testid="btn-inject-zero-err"
                  >
                    注入零点偏差
                  </Button>
                  <Button
                    size="sm"
                    variant={isSurfaceCleaned ? 'secondary' : 'outline'}
                    className="h-7 text-[11px]"
                    onClick={toggleSurfaceCleaned}
                    data-testid="btn-clean-surface"
                  >
                    {isSurfaceCleaned ? '✓ 已清洁测面' : '擦拭被测基准面'}
                  </Button>
                  <Button
                    size="sm"
                    variant={isLockScrewTightened ? 'secondary' : 'outline'}
                    className="h-7 text-[11px]"
                    onClick={toggleLockScrew}
                    data-testid="btn-lock-screw"
                  >
                    {isLockScrewTightened ? '✓ 锁紧螺钉已锁' : '拧紧锁紧螺钉'}
                  </Button>
                </div>

                {activeTool === 'outside_micrometer_001' && (
                  <Button
                    size="sm"
                    variant={isSettingRodInserted ? 'default' : 'outline'}
                    className="h-7 w-full text-[11px]"
                    onClick={toggleSettingRod}
                    data-testid="btn-setting-rod"
                  >
                    {isSettingRodInserted
                      ? '✓ 25mm 校对杆已装入测砧（可点一键校零）'
                      : '装入 25.000 mm 标准校对杆校零'}
                  </Button>
                )}

                {activeTool === 'limit_gauge' && (
                  <div className="space-y-1.5 rounded border border-slate-200 bg-white p-2">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-700">
                      <span>光滑极限量规操作端</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {activeGaugeEnd === 'go' ? '通端 (T)' : '止端 (Z)'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <Button
                        size="sm"
                        variant={activeGaugeEnd === 'go' ? 'default' : 'outline'}
                        className="h-6 text-[10px]"
                        onClick={() => setLimitGaugeControls('go', gaugeForceMode)}
                        data-testid="btn-gauge-go"
                      >
                        试通端 (T)
                      </Button>
                      <Button
                        size="sm"
                        variant={activeGaugeEnd === 'nogo' ? 'default' : 'outline'}
                        className="h-6 text-[10px]"
                        onClick={() => setLimitGaugeControls('nogo', gaugeForceMode)}
                        data-testid="btn-gauge-nogo"
                      >
                        试止端 (Z)
                      </Button>
                      <Button
                        size="sm"
                        variant={gaugeForceMode === 'gentle' ? 'secondary' : 'outline'}
                        className="h-6 text-[10px]"
                        onClick={() => setLimitGaugeControls(activeGaugeEnd, 'gentle')}
                        data-testid="btn-gauge-gentle"
                      >
                        自重轻推
                      </Button>
                      <Button
                        size="sm"
                        variant={gaugeForceMode === 'forced' ? 'destructive' : 'outline'}
                        className="h-6 text-[10px]"
                        onClick={() => setLimitGaugeControls(activeGaugeEnd, 'forced')}
                        data-testid="btn-gauge-forced"
                      >
                        违规蛮力硬塞
                      </Button>
                    </div>
                  </div>
                )}

                {activeTool !== 'dial_indicator_001' && (
                  <div className="space-y-1.5 rounded border border-slate-200 bg-white p-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-700">量爪 / 测微螺杆行程</span>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant={manualJawOpeningMm === null ? 'secondary' : 'outline'}
                          className="h-5 px-1.5 text-[10px]"
                          onClick={() => setManualJawOpening(null)}
                          data-testid="btn-jaw-auto"
                        >
                          自动贴合
                        </Button>
                        <Button
                          size="sm"
                          variant={manualJawOpeningMm !== null ? 'default' : 'outline'}
                          className="h-5 px-1.5 text-[10px]"
                          onClick={() =>
                            setManualJawOpening(
                              currentWorkpiece.surfaceType === 'external'
                                ? Number((currentWorkpiece.nominalDiameterMm + 10).toFixed(2))
                                : Number((currentWorkpiece.nominalDiameterMm - 10).toFixed(2)),
                            )
                          }
                          data-testid="btn-jaw-manual"
                        >
                          手动推拉
                        </Button>
                      </div>
                    </div>

                    {manualJawOpeningMm !== null && (
                      <>
                        <div className="flex justify-between font-mono text-[10px] text-slate-600">
                          <span>目标设定: {manualJawOpeningMm.toFixed(2)} mm</span>
                          <span
                            className={
                              livePhysics &&
                              liveDisplayedJawMm !== null &&
                              Math.abs(liveDisplayedJawMm - livePhysics.rawIndicatedMm) < 0.025
                                ? 'font-bold text-emerald-600'
                                : 'font-semibold text-amber-600'
                            }
                          >
                            {livePhysics &&
                            liveDisplayedJawMm !== null &&
                            Math.abs(liveDisplayedJawMm - livePhysics.rawIndicatedMm) < 0.025
                              ? '✓ 测面已接触'
                              : '未接触试件 (存在间隙)'}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={Math.max(10, currentWorkpiece.nominalDiameterMm - 15)}
                          max={currentWorkpiece.nominalDiameterMm + 15}
                          step={0.02}
                          value={manualJawOpeningMm}
                          onChange={(e) => setManualJawOpening(Number(e.target.value))}
                          className="h-1.5 w-full cursor-pointer accent-sky-600"
                          data-testid="slider-manual-jaw"
                        />
                      </>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <div>
                    <div className="flex justify-between text-slate-600">
                      <span>截面</span>
                      <span className="font-mono font-semibold">{(axialFrac01 * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.24}
                      max={0.76}
                      step={0.02}
                      value={axialFrac01}
                      onChange={(e) => setAxialFrac(Number(e.target.value))}
                      className="h-1.5 w-full cursor-pointer accent-sky-600"
                      data-testid="slider-axial-frac"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-600">
                      <span>偏斜角</span>
                      <span className="font-mono font-semibold">{axialTiltDeg.toFixed(1)}°</span>
                    </div>
                    <input
                      type="range"
                      min={-8}
                      max={8}
                      step={0.5}
                      value={axialTiltDeg}
                      onChange={(e) => setAlignment(Number(e.target.value), lateralOffsetMm)}
                      className="h-1.5 w-full cursor-pointer accent-sky-600"
                      data-testid="slider-axial-tilt"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-600">
                      <span>放大</span>
                      <span className="font-mono font-semibold text-sky-700">{defectVisualGain}×</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={60}
                      step={1}
                      value={defectVisualGain}
                      onChange={(e) => setDefectVisualGain(Number(e.target.value))}
                      className="h-1.5 w-full cursor-pointer accent-sky-600"
                      data-testid="slider-visual-gain"
                    />
                  </div>
                </div>
              </section>

              <div className="flex items-center justify-between rounded-lg border bg-slate-50 px-3 py-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <Sparkles className="size-3.5 text-amber-500" />
                  {isExamMode ? '考核模式已锁定透视' : '辅助数字透视（盲测可关）'}
                </div>
                <Button
                  size="sm"
                  disabled={isExamMode}
                  variant={!isExamMode && showLiveHint ? 'secondary' : 'outline'}
                  className="h-6 px-2 text-[11px]"
                  onClick={() => setShowLiveHint((v) => !v)}
                  data-testid="toggle-live-hint"
                >
                  {!isExamMode && showLiveHint ? '开启' : '关闭'}
                </Button>
              </div>

              {activeTool === 'roughness_profilometer' && liveRoughnessTrace && (
                <RoughnessProfileChart
                  trace={liveRoughnessTrace}
                  isExamMode={isExamMode}
                  onSelectCutoff={setRoughnessCutoff}
                />
              )}

              {activeTool === 'limit_gauge' && liveLimitGaugeCheck && (
                <div
                  className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-3 text-xs"
                  data-testid="limit-gauge-card"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-800">
                    <span>
                      GB/T 1957 {liveLimitGaugeCheck.gauge.gaugeType === 'plug' ? '光滑塞规' : '光滑卡规'}
                    </span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      T={liveLimitGaugeCheck.gauge.goNominalMm.toFixed(3)} / Z=
                      {liveLimitGaugeCheck.gauge.noGoNominalMm.toFixed(3)}
                    </Badge>
                  </div>
                  {!isExamMode ? (
                    <>
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        {liveLimitGaugeCheck.summaryZh}
                      </p>
                      {liveLimitGaugeCheck.forceWarningZh && (
                        <p className="rounded bg-rose-50 p-1.5 text-[11px] font-medium text-rose-700">
                          {liveLimitGaugeCheck.forceWarningZh}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      考核模式下请直接切换「通端 T」与「止端 Z」观察 3D 量规能否通过工件，再自主勾选下方合格/报废判定！
                    </p>
                  )}
                </div>
              )}

              {livePhysics &&
              labMode === 'defect_instrument' &&
              activeTool !== 'limit_gauge' &&
              activeTool !== 'roughness_profilometer' ? (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">
                      {INSTRUMENT_SPECS[activeTool].nameZh} 实时物理采样
                    </span>
                    {livePhysics.outOfRange && (
                      <Badge variant="destructive" className="text-[10px]">
                        超出量程
                      </Badge>
                    )}
                  </div>

                  {!isExamMode && showLiveHint ? (
                    <div className="space-y-1.5 font-mono text-xs">
                      <div className="flex justify-between rounded bg-slate-900 px-2.5 py-1.5 text-sky-300">
                        <span>量具当前示值:</span>
                        <span className="font-bold" data-testid="live-indicated-mm">
                          {(liveDisplayedJawMm ?? livePhysics.rawIndicatedMm).toFixed(3)} mm
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>被测真值（瞬时轮廓）:</span>
                        <span>{livePhysics.trueDimensionMm.toFixed(3)} mm</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>刻度分解:</span>
                        <span>
                          主刻度 {livePhysics.decomposition.mainScaleMm.toFixed(1)} + 游标/微分{' '}
                          {livePhysics.decomposition.fractionalMm.toFixed(3)}
                        </span>
                      </div>
                      {liveStrokeMm !== null && (
                        <div className="flex justify-between text-[11px] text-slate-600">
                          <span>测头位移行程:</span>
                          <span>{liveStrokeMm.toFixed(3)} mm</span>
                        </div>
                      )}
                      <div className="border-t pt-1.5 text-[11px] text-amber-700">
                        总系统偏差:{' '}
                        {livePhysics.errorBreakdownMm.totalSystematicErrorMm >= 0 ? '+' : ''}
                        {livePhysics.errorBreakdownMm.totalSystematicErrorMm.toFixed(3)} mm（零偏{' '}
                        {livePhysics.errorBreakdownMm.zeroOffsetBiasMm.toFixed(3)} / 余弦{' '}
                        {livePhysics.errorBreakdownMm.cosineTiltErrorMm.toFixed(3)}）
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      已开启盲测模式：请点击顶部「刻度微距」直接在 3D 模型套筒/微分筒或百分表表盘上读数。
                    </p>
                  )}
                </div>
              ) : labMode !== 'defect_instrument' ? (
                <div className="rounded-lg border border-dashed p-3 text-xs text-slate-500">
                  当前处于开源 CAD 零件 BVH 探针模式；切回「微米误差工件 + 量具联调」即可演练千分尺与百分表真实读数。
                </div>
              ) : null}

              {/* Student Submission Box */}
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-800">
                    填报测量读数与零件合格性判定
                  </label>
                  {activeTool === 'roughness_profilometer' ? (
                    <span className="font-mono text-[10px] font-semibold text-sky-700">
                      图纸要求: Ra ≤ {currentWorkpiece.roughnessRaUm.toFixed(1)} μm
                    </span>
                  ) : (
                    activeWorkpieceTolerance && (
                      <span className="font-mono text-[10px] text-slate-500">
                        {activeWorkpieceTolerance.minMm.toFixed(3)}~
                        {activeWorkpieceTolerance.maxMm.toFixed(3)} mm
                      </span>
                    )
                  )}
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    step="0.001"
                    placeholder={
                      activeTool === 'limit_gauge'
                        ? '通止规免填读数，直接选下方合格/报废'
                        : activeTool === 'roughness_profilometer'
                          ? '填报实测 Ra (μm)，例如 3.12'
                          : '例如 30.009 或 40.040'
                    }
                    value={studentInputStr}
                    onChange={(e) => setStudentInputStr(e.target.value)}
                    className="h-8 bg-white font-mono text-xs"
                    data-testid="input-student-reading"
                  />
                  <Button
                    size="sm"
                    className="h-8 shrink-0 text-xs"
                    onClick={handleSubmitAttempt}
                    data-testid="btn-submit-reading"
                  >
                    提交评定
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    size="sm"
                    variant={studentVerdict === 'pass' ? 'default' : 'outline'}
                    className="h-7 text-[11px]"
                    onClick={() => setStudentVerdict(studentVerdict === 'pass' ? null : 'pass')}
                    data-testid="verdict-pass"
                  >
                    ✓ 判定合格 (Pass)
                  </Button>
                  <Button
                    size="sm"
                    variant={studentVerdict === 'reject' ? 'destructive' : 'outline'}
                    className="h-7 text-[11px]"
                    onClick={() => setStudentVerdict(studentVerdict === 'reject' ? null : 'reject')}
                    data-testid="verdict-reject"
                  >
                    ✕ 判定超差报废 (Reject)
                  </Button>
                </div>

                {lastAttempt && (
                  <div
                    className="mt-2 space-y-1.5 rounded-md border bg-white p-2.5 text-xs"
                    data-testid="attempt-feedback-card"
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="flex items-center gap-1 text-slate-800">
                        <ShieldAlert className="size-3.5 text-sky-600" />
                        因果操作诊断报告
                      </span>
                      <Badge
                        variant={
                          (lastAttempt.scoreOutOf100 ?? 0) >= 85 ? 'secondary' : 'destructive'
                        }
                      >
                        得分 {lastAttempt.scoreOutOf100 ?? '--'} / 100
                      </Badge>
                    </div>
                    <ul className="list-disc space-y-1 pl-4 text-[11px] text-slate-600">
                      {lastAttempt.diagnosticsZh.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Roundness / TIR Diagnostics */}
              <div className="rounded-lg border p-3 text-[11px]">
                <div className="font-semibold text-slate-800">
                  试件轮廓基准指标 ({currentWorkpiece.toleranceSymbol})
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 font-mono text-slate-600">
                  <div>RONt 圆度: {(roundnessSummary.rontMm * 1000).toFixed(1)} μm</div>
                  <div>TIR 跳动: {(roundnessSummary.tirMm * 1000).toFixed(1)} μm</div>
                  <div>最小两点径: {roundnessSummary.minDiameterMm.toFixed(3)} mm</div>
                  <div>最大两点径: {roundnessSummary.maxDiameterMm.toFixed(3)} mm</div>
                </div>
              </div>
            </TabsContent>

            {/* Tab 2: Phase 2 Polar Roundness & Bearing Fit Fault Root-Cause Diagnosis */}
            <TabsContent value="diagnosis" className="flex-1 space-y-3 overflow-y-auto p-3.5">
              <PolarRoundnessChart
                samples={polarSamples}
                currentAngleRad={liveAngleRad}
                analysis={polarAnalysis}
              />

              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 flex-1 text-[11px]"
                  onClick={() => {
                    setPolarSamples([]);
                    setDiagnosisResult(null);
                    setIsSpinning(true);
                    setSpinSpeedMultiplier(3);
                  }}
                  data-testid="btn-rescan-polar"
                >
                  高速重扫整周 (360°)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px]"
                  onClick={() => setChuckClamping(0, 0)}
                >
                  卡盘归零调正
                </Button>
              </div>

              {/* Integrated 3-Jaw Chuck Clamping & Manual Indexing Controls */}
              <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">三爪定心转台 & 装夹干扰模拟</span>
                  <Button
                    size="sm"
                    variant={manualAngleDeg !== null ? 'default' : 'outline'}
                    className="h-5 px-1.5 text-[10px]"
                    onClick={() =>
                      setManualAngleDeg(
                        manualAngleDeg === null
                          ? Math.round((liveAngleRad * 180) / Math.PI)
                          : null,
                      )
                    }
                    data-testid="btn-manual-angle-mode"
                  >
                    {manualAngleDeg !== null ? '切回电机旋转' : '手动分度手轮'}
                  </Button>
                </div>

                {manualAngleDeg !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10px] text-slate-600">
                      <span>转台角度:</span>
                      <span>{manualAngleDeg}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={manualAngleDeg}
                      onChange={(e) => setManualAngleDeg(Number(e.target.value))}
                      className="h-1.5 w-full cursor-pointer accent-sky-600"
                      data-testid="slider-manual-angle"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div>
                    <div className="flex justify-between text-slate-600">
                      <span>装夹偏心 (C1)</span>
                      <span className="font-mono font-semibold">{chuckEccentricityUm} μm</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      step={2}
                      value={chuckEccentricityUm}
                      onChange={(e) => {
                        setChuckClamping(Number(e.target.value), threeJawOverclampUm);
                        setPolarSamples([]);
                      }}
                      className="h-1.5 w-full cursor-pointer accent-amber-600"
                      data-testid="slider-chuck-eccentricity"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-600">
                      <span>三爪夹扁 (C3)</span>
                      <span className="font-mono font-semibold">{threeJawOverclampUm} μm</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={18}
                      step={2}
                      value={threeJawOverclampUm}
                      onChange={(e) => {
                        setChuckClamping(chuckEccentricityUm, Number(e.target.value));
                        setPolarSamples([]);
                      }}
                      className="h-1.5 w-full cursor-pointer accent-amber-600"
                      data-testid="slider-threejaw-overclamp"
                    />
                  </div>
                </div>
              </div>

              {/* Aerospace Rotor Bearing Fault Root-Cause & Fit Re-Selection */}
              <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-xs font-semibold text-slate-800">
                  航发轴承失效溯源与轴孔配合再设计
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-slate-600">
                    1. 判定主导缺陷与成因
                  </label>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ['fatigue_spalling', '疲劳剥落坑 (Spalling)'],
                        ['fretting_wear', '滑动微动磨损 / 超差'],
                        ['chuck_distortion_or_eccentricity', '三爪偏心 / 夹紧变形'],
                        ['healthy_nominal', '轮廓合格正常件'],
                      ] as const
                    ).map(([choice, label]) => (
                      <Button
                        key={choice}
                        size="sm"
                        variant={studentFaultChoice === choice ? 'default' : 'outline'}
                        className="h-7 justify-start px-2 text-[10px]"
                        onClick={() => setStudentFaultChoice(choice)}
                        data-testid={`fault-choice-${choice}`}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-600">2. 改进轴颈配合</label>
                    <select
                      value={recShaftSymbol}
                      onChange={(e) => setRecShaftSymbol(e.target.value)}
                      className="mt-0.5 h-8 w-full rounded-md border bg-white px-2 font-mono text-xs"
                      data-testid="select-rec-shaft"
                    >
                      {['g6', 'h6', 'js6', 'k6', 'm6', 'n6'].map((sym) => (
                        <option key={sym} value={sym}>
                          {sym}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-600">3. 轴承精度等级</label>
                    <select
                      value={recBearingClass}
                      onChange={(e) => setRecBearingClass(e.target.value as BearingAccuracyClass)}
                      className="mt-0.5 h-8 w-full rounded-md border bg-white px-2 font-mono text-xs"
                      data-testid="select-rec-bearing"
                    >
                      {(['P0', 'P6', 'P5'] as const).map((cls) => (
                        <option key={cls} value={cls}>
                          {cls} 级
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Live Fit Consequence Preview */}
                {(() => {
                  const preview = simulateBearingFitAssembly({
                    nominalBoreMm:
                      currentWorkpiece.id === 'flange_bore_40_H7_stepped' ? 40 : 50,
                    accuracyClass: recBearingClass,
                    shaftSymbol: recShaftSymbol,
                    loadCase: 'rotating_inner_heavy',
                  });
                  return (
                    <div className="rounded border bg-white p-2 text-[10px] text-slate-600">
                      <span className="font-mono font-semibold text-slate-800">
                        过盈预览: {preview.minInterferenceUm} ~ +{preview.maxInterferenceUm} μm
                      </span>{' '}
                      (游隙损耗 {preview.estimatedClearanceLossUm} μm)
                    </div>
                  );
                })()}

                <Button
                  size="sm"
                  className="h-8 w-full text-xs"
                  onClick={() => {
                    const res = evaluateBearingDiagnosisAttempt({
                      workpieceId: currentWorkpiece.id,
                      polarAnalysis,
                      studentFaultChoice,
                      recommendedShaftSymbol: recShaftSymbol,
                      recommendedBearingClass: recBearingClass,
                      chuckEccentricityUm,
                      threeJawOverclampUm,
                    });
                    setDiagnosisResult(res);
                    logEvent({
                      category: 'decision',
                      severity: res.scoreOutOf100 >= 80 ? 'success' : 'warning',
                      summaryZh: `提交轴承故障溯源与配合选型 (${recShaftSymbol}+${recBearingClass}, 得分 ${res.scoreOutOf100})`,
                      detailZh: res.diagnosticsZh[0],
                    });
                  }}
                  data-testid="btn-submit-diagnosis"
                >
                  提交故障溯源与装配改进方案
                </Button>

                {diagnosisResult && (
                  <div
                    className="space-y-1.5 rounded-md border bg-white p-2.5 text-xs"
                    data-testid="diagnosis-feedback-card"
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-slate-800">Phase 2 综合评估</span>
                      <Badge
                        variant={
                          diagnosisResult.scoreOutOf100 >= 80 ? 'secondary' : 'destructive'
                        }
                      >
                        得分 {diagnosisResult.scoreOutOf100} / 100
                      </Badge>
                    </div>
                    <ul className="list-disc space-y-1 pl-4 text-[11px] text-slate-600">
                      {diagnosisResult.diagnosticsZh.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Tab 3: Open-Source CAD Part Library & MeshBVH 2-Point Probe */}
            <TabsContent value="cad_bvh" className="flex-1 space-y-3 overflow-y-auto p-3.5">
              <div>
                <h3 className="text-xs font-semibold text-slate-800">
                  开源 3D 机械零件库（10 件）与 BVH 空间探针
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  点击零件加载至左侧 3D 工作台，再在模型表面点击任意两点（A 红 / B 绿）测算三维欧氏距离。
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Ruler className="size-3.5 text-sky-600" />
                  MeshBVH 表面两点测距
                </div>
                <div className="mt-2 space-y-1 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">悬停坐标:</span>
                    <span>
                      {probeState.hoverPointMm
                        ? `${probeState.hoverPointMm[0].toFixed(2)}, ${probeState.hoverPointMm[1].toFixed(2)}, ${probeState.hoverPointMm[2].toFixed(2)}`
                        : '--'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-rose-600">测点 A:</span>
                    <span>
                      {probeState.pointA
                        ? `${probeState.pointA[0].toFixed(2)}, ${probeState.pointA[1].toFixed(2)}, ${probeState.pointA[2].toFixed(2)}`
                        : '未拾取'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-600">测点 B:</span>
                    <span>
                      {probeState.pointB
                        ? `${probeState.pointB[0].toFixed(2)}, ${probeState.pointB[1].toFixed(2)}, ${probeState.pointB[2].toFixed(2)}`
                        : '未拾取'}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between border-t pt-1.5 text-xs font-bold">
                    <span className="text-slate-700">三维欧氏跨距 D:</span>
                    <span className="text-sky-700" data-testid="bvh-measured-span">
                      {probeState.measuredSpanMm !== null
                        ? `${probeState.measuredSpanMm.toFixed(3)} mm`
                        : '-- mm'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {CAD_PART_CATALOG.map((part) => {
                  const active = part.id === selectedPartId;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => {
                        setProbeState(EMPTY_PROBE);
                        setSelectedPartId(part.id);
                      }}
                      data-testid={`part-${part.id}`}
                      className={`w-full rounded-lg border p-2 text-left transition ${
                        active
                          ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-slate-900">
                          {part.nameZh}
                        </span>
                        <Badge variant="outline" className="shrink-0 font-mono text-[10px]">
                          {part.category}
                        </Badge>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-slate-500">
                        <span>
                          {part.dimensionsMm[0].toFixed(1)}×{part.dimensionsMm[1].toFixed(1)}×
                          {part.dimensionsMm[2].toFixed(1)} mm
                        </span>
                        <span>{part.license}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </TabsContent>

            {/* Tab 4: GB/T 1800.1 Fit & Instrument Capability */}
            <TabsContent value="gbt" className="flex-1 space-y-3 overflow-y-auto p-3.5">
              <div className="space-y-2.5 rounded-lg border p-3">
                <h3 className="text-xs font-semibold text-slate-800">
                  GB/T 1800.1-2009 极限与配合实时验算
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500">公称 D (mm)</label>
                    <Input
                      type="number"
                      min={1}
                      max={500}
                      value={fitNominalMm}
                      onChange={(e) => setFitNominalMm(Number(e.target.value) || 30)}
                      className="mt-0.5 h-8 font-mono text-xs"
                      data-testid="gbt-nominal-input"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">基准孔</label>
                    <Input
                      value={fitHoleSymbol}
                      onChange={(e) => setFitHoleSymbol(e.target.value.trim())}
                      className="mt-0.5 h-8 font-mono text-xs"
                      data-testid="gbt-hole-input"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">配合轴</label>
                    <Input
                      value={fitShaftSymbol}
                      onChange={(e) => setFitShaftSymbol(e.target.value.trim())}
                      className="mt-0.5 h-8 font-mono text-xs"
                      data-testid="gbt-shaft-input"
                    />
                  </div>
                </div>

                {gbtFitEvaluation.error ? (
                  <p className="text-xs text-rose-600">{gbtFitEvaluation.error}</p>
                ) : (
                  gbtFitEvaluation.fit && (
                    <div className="space-y-2 border-t pt-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">
                          Ø{fitNominalMm} {fitHoleSymbol}/{fitShaftSymbol}
                        </span>
                        <Badge variant="secondary">
                          {gbtFitEvaluation.fit.fitCategoryZh}
                        </Badge>
                      </div>
                      <div className="space-y-1 font-mono text-[11px] text-slate-600">
                        <div>
                          孔 {gbtFitEvaluation.fit.hole.symbol}: ES=
                          {gbtFitEvaluation.fit.hole.upperUm >= 0 ? '+' : ''}
                          {gbtFitEvaluation.fit.hole.upperUm} μm, EI=
                          {gbtFitEvaluation.fit.hole.lowerUm >= 0 ? '+' : ''}
                          {gbtFitEvaluation.fit.hole.lowerUm} μm (公差{' '}
                          {gbtFitEvaluation.fit.hole.toleranceUm} μm)
                        </div>
                        <div>
                          轴 {gbtFitEvaluation.fit.shaft.symbol}: es=
                          {gbtFitEvaluation.fit.shaft.upperUm >= 0 ? '+' : ''}
                          {gbtFitEvaluation.fit.shaft.upperUm} μm, ei=
                          {gbtFitEvaluation.fit.shaft.lowerUm >= 0 ? '+' : ''}
                          {gbtFitEvaluation.fit.shaft.lowerUm} μm (公差{' '}
                          {gbtFitEvaluation.fit.shaft.toleranceUm} μm)
                        </div>
                        <div>
                          极限间隙: Xmax={gbtFitEvaluation.fit.xMaxUm} μm, Xmin=
                          {gbtFitEvaluation.fit.xMinUm} μm · 极限过盈: Ymax=
                          {gbtFitEvaluation.fit.yMaxUm} μm
                        </div>
                      </div>
                      {gbtFitEvaluation.capability && (
                        <div
                          className={`rounded p-2 text-[11px] ${
                            gbtFitEvaluation.capability.compatible
                              ? 'bg-emerald-50 text-emerald-900'
                              : 'bg-amber-50 text-amber-900'
                          }`}
                        >
                          {gbtFitEvaluation.capability.recommendationZh}
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            </TabsContent>

            {/* Tab 3: Telemetry Event Log */}
            <TabsContent value="telemetry" className="flex-1 space-y-2 overflow-y-auto p-3.5">
              <div className="text-xs font-semibold text-slate-700">
                实时操作遥测总线（已记录 {attempts.length} 次测量提交）
              </div>
              <div className="space-y-1.5">
                {events.map((evt) => (
                  <div
                    key={evt.id}
                    className={`rounded-md border p-2 text-[11px] ${
                      evt.severity === 'warning'
                        ? 'border-amber-200 bg-amber-50/70'
                        : evt.severity === 'error'
                          ? 'border-rose-200 bg-rose-50/70'
                          : evt.severity === 'success'
                            ? 'border-emerald-200 bg-emerald-50/70'
                            : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-medium text-slate-900">
                      <span>{evt.summaryZh}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {evt.category}
                      </span>
                    </div>
                    {evt.detailZh && (
                      <p className="mt-0.5 text-slate-600">{evt.detailZh}</p>
                    )}
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </aside>
        )}
      </div>
    </div>
  );
}
