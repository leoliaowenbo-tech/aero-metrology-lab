'use client';

import {
  ArrowRight,
  ClipboardCheck,
  Compass,
  FileCheck2,
  FlaskConical,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type {
  BearingDiagnosisEvalResult,
  InstrumentKind,
  OverallCurriculumSummary,
  Stage1DesignEvaluation,
  Stage2SubtaskStatus,
  TrainingStageId,
} from '@/core/metrology';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export type WorkbenchFlowMode = 'guided' | 'sandbox';

export interface GuidedMissionHeaderProps {
  readonly flowMode: WorkbenchFlowMode;
  readonly onFlowModeChange: (mode: WorkbenchFlowMode) => void;
  readonly activeStage: TrainingStageId;
  readonly onSelectStage: (stage: TrainingStageId) => void;
  readonly stage1LockedEval: Stage1DesignEvaluation | null;
  readonly stage2Tasks: readonly Stage2SubtaskStatus[];
  readonly stage3Eval: BearingDiagnosisEvalResult | null;
  readonly summary: OverallCurriculumSummary;
}

export function GuidedMissionHeader({
  flowMode,
  onFlowModeChange,
  activeStage,
  onSelectStage,
  stage1LockedEval,
  stage2Tasks,
  stage3Eval,
  summary,
}: GuidedMissionHeaderProps) {
  const s2DoneCount = stage2Tasks.filter((t) => t.completed).length;

  const stages: {
    id: TrainingStageId;
    stepNum: string;
    title: string;
    subtitle: string;
    done: boolean;
  }[] = [
    {
      id: 'stage1_design',
      stepNum: '01',
      title: '航空主轴选型与公差设计',
      subtitle: stage1LockedEval
        ? `已锁方案 · ${stage1LockedEval.scoreOutOf100}分`
        : '待锁定设计任务书',
      done: stage1LockedEval !== null,
    },
    {
      id: 'stage2_incoming_qa',
      stepNum: '02',
      title: '进厂零件三维测量验收',
      subtitle: `已完成 ${s2DoneCount}/3 项工单`,
      done: s2DoneCount === 3,
    },
    {
      id: 'stage3_fault_diag',
      stepNum: '03',
      title: '服役轴承三维故障溯源',
      subtitle: stage3Eval
        ? `已溯源 · ${stage3Eval.scoreOutOf100}分`
        : '待整周扫查与判因',
      done: stage3Eval !== null,
    },
    {
      id: 'stage4_deliverable',
      stepNum: '04',
      title: '综合实训成果报告书',
      subtitle: `总评 ${summary.totalWeightedScore}分 · ${summary.gradeLabelZh}`,
      done: summary.isAllStagesCompleted,
    },
  ];

  return (
    <div
      className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b bg-slate-900 px-4 py-2 text-white print:hidden"
      data-testid="guided-mission-header"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 hidden items-center gap-1 rounded bg-sky-500/20 px-2 py-1 text-[11px] font-semibold text-sky-300 xl:inline-flex">
          <Compass className="size-3.5" />
          实训主线
        </span>
        {stages.map((st, idx) => {
          const isCurrent = flowMode === 'guided' && activeStage === st.id;
          return (
            <div key={st.id} className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid={`nav-${st.id}`}
                onClick={() => {
                  if (flowMode !== 'guided') onFlowModeChange('guided');
                  onSelectStage(st.id);
                }}
                className={`group flex items-center gap-2 rounded-lg border px-2.5 py-1 text-left transition ${
                  isCurrent
                    ? 'border-sky-400 bg-sky-500/25 text-white shadow-sm'
                    : st.done
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100 hover:bg-emerald-500/20'
                      : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    st.done
                      ? 'bg-emerald-500 text-slate-950'
                      : isCurrent
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {st.done ? '✓' : st.stepNum}
                </span>
                <div className="leading-tight">
                  <div className="text-[11px] font-semibold">{st.title}</div>
                  <div className="text-[10px] text-slate-300/90">{st.subtitle}</div>
                </div>
              </button>
              {idx < stages.length - 1 && (
                <ArrowRight className="hidden size-3.5 text-slate-600 lg:block" />
              )}
            </div>
          );
        })}
      </div>

      {/* Mode Switcher: Guided Mission vs Free Sandbox */}
      <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 p-0.5 text-[11px]">
        <button
          type="button"
          data-testid="mode-guided"
          onClick={() => onFlowModeChange('guided')}
          className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
            flowMode === 'guided'
              ? 'bg-sky-500 text-white shadow-xs'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <ClipboardCheck className="size-3.5" />
          任务驱动实训
        </button>
        <button
          type="button"
          data-testid="mode-sandbox"
          onClick={() => onFlowModeChange('sandbox')}
          className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
            flowMode === 'sandbox'
              ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <FlaskConical className="size-3.5" />
          自由探究沙盒
        </button>
      </div>
    </div>
  );
}

export interface Stage2WorkOrderBannerProps {
  readonly tasks: readonly Stage2SubtaskStatus[];
  readonly activeWorkpieceId: string;
  readonly activeToolId: InstrumentKind;
  readonly onMountSubtask: (
    workpieceId: string,
    toolId: InstrumentKind,
  ) => void;
  readonly onProceedStage3: () => void;
}

export function Stage2WorkOrderBanner({
  tasks,
  activeWorkpieceId,
  activeToolId,
  onMountSubtask,
  onProceedStage3,
}: Stage2WorkOrderBannerProps) {
  const doneCount = tasks.filter((t) => t.completed).length;

  return (
    <div
      className="shrink-0 border-b bg-gradient-to-b from-sky-50 to-white px-3.5 py-2.5 text-xs"
      data-testid="stage2-workorder-banner"
    >
      <div className="flex items-center justify-between gap-2">
        <Badge className="bg-sky-600 text-white hover:bg-sky-600">
          阶段 02 · 进厂三维验收 ({doneCount}/3)
        </Badge>
        <Button
          size="sm"
          variant={doneCount === 3 ? 'default' : 'outline'}
          className="h-6 gap-1 px-2 text-[11px]"
          data-testid="btn-goto-stage3"
          onClick={onProceedStage3}
        >
          进入阶段 03 故障诊断
          <ArrowRight className="size-3" />
        </Button>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {tasks.map((task, idx) => {
          const isMounted =
            activeWorkpieceId === task.targetWorkpieceId &&
            (task.id !== 'surface_roughness' ||
              activeToolId === 'roughness_profilometer');
          const shortTitle =
            idx === 0 ? '2-1 Ø30轴颈' : idx === 1 ? '2-2 Ø40座孔' : '2-3 粗糙度Ra';
          return (
            <button
              key={task.id}
              type="button"
              data-testid={`stage2-load-${task.id}`}
              onClick={() =>
                onMountSubtask(task.targetWorkpieceId, task.recommendedToolId)
              }
              className={`rounded-lg border p-2 text-left transition ${
                isMounted
                  ? 'border-sky-500 bg-sky-50 ring-1 ring-sky-300'
                  : task.completed
                    ? 'border-emerald-300 bg-emerald-50/70 hover:bg-emerald-50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-slate-900">{shortTitle}</span>
                {task.completed ? (
                  <span className="font-mono text-[10px] font-bold text-emerald-700">
                    ✓{task.bestScore}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">待检</span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-1 text-[10px] text-sky-700">
                <Wrench className="size-2.5 shrink-0" />
                <span className="truncate">
                  {isMounted ? '工位已就绪' : '点击装夹'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {(() => {
        const currentTask =
          tasks.find(
            (t) =>
              activeWorkpieceId === t.targetWorkpieceId &&
              (t.id !== 'surface_roughness' ||
                activeToolId === 'roughness_profilometer'),
          ) ?? tasks[0];
        return (
          <p className="mt-2 rounded border border-sky-100 bg-sky-50/60 px-2.5 py-1.5 text-[11px] leading-snug text-slate-700">
            <strong className="text-sky-900">当前工单指引：</strong>
            {currentTask.requirementZh}
          </p>
        );
      })()}
    </div>
  );
}

export interface Stage3FaultOrderBannerProps {
  readonly activeWorkpieceId: string;
  readonly activeToolId: InstrumentKind;
  readonly polarCoveragePct: number;
  readonly stage3Eval: BearingDiagnosisEvalResult | null;
  readonly onMountFaultBearingSetup: () => void;
  readonly onStartSpinScan: () => void;
  readonly isSpinning: boolean;
  readonly onProceedStage4: () => void;
}

export function Stage3FaultOrderBanner({
  activeWorkpieceId,
  activeToolId,
  polarCoveragePct,
  stage3Eval,
  onMountFaultBearingSetup,
  onStartSpinScan,
  isSpinning,
  onProceedStage4,
}: Stage3FaultOrderBannerProps) {
  const isMounted =
    activeWorkpieceId === 'bearing_50_faulty_inner' &&
    activeToolId === 'dial_indicator_001';
  const scanReady = polarCoveragePct >= 85;

  return (
    <div
      className="shrink-0 border-b bg-gradient-to-b from-rose-50/70 to-white px-3.5 py-2.5 text-xs"
      data-testid="stage3-fault-banner"
    >
      <div className="flex items-center justify-between gap-2">
        <Badge className="bg-rose-600 text-white hover:bg-rose-600">
          <ShieldAlert className="mr-1 size-3" />
          阶段 03 · 航发异响轴承故障溯源
        </Badge>
        <Button
          size="sm"
          variant={stage3Eval ? 'default' : 'outline'}
          className="h-6 gap-1 px-2 text-[11px]"
          data-testid="btn-goto-stage4"
          onClick={onProceedStage4}
        >
          <FileCheck2 className="size-3" />
          生成阶段 04 报告书
          <ArrowRight className="size-3" />
        </Button>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10px]">
        <button
          type="button"
          data-testid="stage3-mount-fault-bearing"
          onClick={onMountFaultBearingSetup}
          className={`rounded-lg border p-1.5 text-left transition ${
            isMounted
              ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="font-semibold">3-1 装夹+百分表</div>
          <div className="mt-0.5 text-slate-600">
            {isMounted ? '✓ 已就位' : '点击一键装夹'}
          </div>
        </button>

        <button
          type="button"
          data-testid="stage3-start-polar-scan"
          onClick={onStartSpinScan}
          className={`rounded-lg border p-1.5 text-left transition ${
            scanReady
              ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950'
              : 'border-sky-300 bg-sky-50 text-sky-950'
          }`}
        >
          <div className="font-semibold">3-2 360° 扫查</div>
          <div className="mt-0.5 font-mono">
            {scanReady
              ? `✓ 覆盖率 ${polarCoveragePct}%`
              : isSpinning
                ? `采集中 ${polarCoveragePct}%`
                : '点击启动扫查'}
          </div>
        </button>

        <div
          className={`rounded-lg border p-1.5 text-left ${
            stage3Eval
              ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="font-semibold">3-3 判因与重设计</div>
          <div className="mt-0.5">
            {stage3Eval ? `✓ ${stage3Eval.scoreOutOf100}分` : '下方选定后提交'}
          </div>
        </div>
      </div>
    </div>
  );
}
