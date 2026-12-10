'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  FlaskConical,
  HelpCircle,
  LayoutGrid,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type {
  ActiveModuleKind,
  CurriculumStepSpec,
  OverallCurriculumSummary,
} from '@/core/metrology';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface DualTaskTopBarProps {
  readonly activeModule: ActiveModuleKind;
  readonly onChangeModule: (mod: ActiveModuleKind) => void;
  readonly steps: readonly CurriculumStepSpec[];
  readonly currentStepIndex: number;
  readonly completedFlags: readonly boolean[];
  readonly onSelectStep: (idx: number) => void;
  readonly summary: OverallCurriculumSummary;
  readonly onOpenTour: () => void;
  readonly onOpenHandbook: () => void;
}

export function DualTaskTopBar({
  activeModule,
  onChangeModule,
  steps,
  currentStepIndex,
  completedFlags,
  onSelectStep,
  summary,
  onOpenTour,
  onOpenHandbook,
}: DualTaskTopBarProps) {
  const isTask2 = activeModule === 'task2_diagnosis';
  const accentBg = isTask2 ? 'bg-orange-600' : 'bg-blue-600';

  return (
    <div className="shrink-0 print:hidden" data-testid="guided-mission-header">
      {/* Row 1: Brand + Module Switcher + Utilities */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-4 py-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-white ${accentBg}`}
          >
            <Compass className="size-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-slate-900">
                {isTask2
                  ? '航空轴承故障精密诊断与三维测量'
                  : activeModule === 'task1_design'
                    ? '航空发动机主轴支承互换性设计与选型'
                    : '互换性与测量技术 · 航空轴承虚仿实训平台'}
              </h1>
              <Badge variant="secondary" className="font-mono text-[10px]">
                GB/T 275 · ISO 15243
              </Badge>
            </div>
            {(activeModule === 'task1_design' ||
              activeModule === 'task2_diagnosis') && (
              <p className="text-[11px] text-slate-500">
                当前环节：第 {currentStepIndex + 1}/{steps.length} 步 ·{' '}
                {steps[currentStepIndex]?.shortNavTitleZh}
              </p>
            )}
          </div>
        </div>

        {/* Module Switcher Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="nav-hall"
            onClick={() => onChangeModule('hall')}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              activeModule === 'hall'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="size-3.5" />
            实训大厅
          </button>

          <button
            type="button"
            data-testid="nav-task1_design"
            onClick={() => onChangeModule('task1_design')}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              activeModule === 'task1_design'
                ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                : 'border-blue-200 bg-blue-50/70 text-blue-900 hover:bg-blue-100'
            }`}
          >
            <span>任务一：互换性选型设计 (6步)</span>
          </button>

          <button
            type="button"
            data-testid="nav-task2_diagnosis"
            onClick={() => onChangeModule('task2_diagnosis')}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              activeModule === 'task2_diagnosis'
                ? 'border-orange-600 bg-orange-600 text-white shadow-xs'
                : 'border-orange-200 bg-orange-50/70 text-orange-900 hover:bg-orange-100'
            }`}
          >
            <span>任务二：故障精密诊断 (5步)</span>
          </button>

          <button
            type="button"
            data-testid="nav-stage4_deliverable"
            onClick={() => onChangeModule('final_report')}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              activeModule === 'final_report'
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                : 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            <Award className="size-3.5" />
            <span>成果报告 ({summary.totalWeightedScore}分)</span>
          </button>

          <button
            type="button"
            data-testid="mode-sandbox"
            onClick={() => onChangeModule('free_sandbox')}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              activeModule === 'free_sandbox'
                ? 'border-amber-500 bg-amber-500 text-slate-950 font-semibold'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FlaskConical className="size-3.5" />
            自由沙盒
          </button>

          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 border-amber-300 bg-amber-50 px-2 text-xs text-amber-900 hover:bg-amber-100"
            onClick={onOpenTour}
            data-testid="btn-replay-tour"
          >
            <HelpCircle className="size-3.5" />
            操作导览
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 border-sky-200 bg-sky-50 px-2 text-xs text-sky-800 hover:bg-sky-100"
            onClick={onOpenHandbook}
            data-testid="open-handbook"
          >
            <BookOpen className="size-3.5" />
            参考图纸库
          </Button>
        </div>
      </header>

      {/* Row 2: Dark Context Strip */}
      {(activeModule === 'task1_design' || activeModule === 'task2_diagnosis') && (
        <div className="flex flex-wrap items-center gap-4 bg-slate-900 px-4 py-1.5 text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5">
            <span
              className={`inline-block h-2.5 w-1 rounded-full ${
                isTask2 ? 'bg-orange-500' : 'bg-blue-500'
              }`}
            />
            <strong className="text-white">对象：</strong>
            {isTask2
              ? 'CFM56-7B 涡扇发动机返修主轴轴承（教学试验台：6205 / Ø50 试件）'
              : '航空发动机主轴支承总成（主轴 + 滚动轴承 + 公差配合 + 键/花键 + 传动齿轮）'}
          </span>
          <span>
            <strong className="text-white">工况/现象：</strong>
            {isTask2
              ? '累计运行 3,200 小时 · 试验台运行出现周期性异常冲击振动'
              : '全自由试错多物理场 3D 联动 · 每步选项实时驱动三维几何与力学场景'}
          </span>
        </div>
      )}

      {/* Row 3: Strict 6-Step (Task 1) or 5-Step (Task 2) Progress Pill Bar */}
      {(activeModule === 'task1_design' || activeModule === 'task2_diagnosis') && (
        <div
          className="border-b bg-slate-50 px-4 py-2"
          data-testid="step-progress-strip"
        >
          <div
            className={`mx-auto grid max-w-7xl gap-2 ${
              steps.length === 6
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
                : 'grid-cols-2 sm:grid-cols-5'
            }`}
          >
            {steps.map((st, idx) => {
              const isCurrent = idx === currentStepIndex;
              const isDone = completedFlags[idx];
              return (
                <button
                  key={st.stepIndex}
                  type="button"
                  data-testid={`step-pill-${idx}`}
                  onClick={() => onSelectStep(idx)}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    isCurrent
                      ? isTask2
                        ? 'border-orange-600 bg-orange-600 text-white shadow-sm'
                        : 'border-blue-600 bg-blue-600 text-white shadow-sm'
                      : isDone
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                      isCurrent
                        ? 'bg-white text-slate-900'
                        : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isDone && !isCurrent ? <Check className="size-2.5" /> : idx + 1}
                  </span>
                  <span className="truncate">{st.shortNavTitleZh}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export interface DecisionConsolePanelProps {
  readonly moduleKind: 'task1_design' | 'task2_diagnosis';
  readonly stepSpec: CurriculumStepSpec;
  readonly totalSteps: number;
  readonly selectedOption: string | null;
  readonly onSelectOption: (val: string) => void;
  readonly selectedRationaleId: string | null;
  readonly onSelectRationale: (id: string) => void;
  readonly extraControls?: React.ReactNode;
  readonly causalHintZh?: string | null;
  readonly causalHintTone?: 'info' | 'warn' | 'pass';
  readonly onPrevStep: () => void;
  readonly onConfirmAndNext: () => void;
  readonly nextButtonLabelZh?: string;
}

export function DecisionConsolePanel({
  moduleKind,
  stepSpec,
  totalSteps,
  selectedOption,
  onSelectOption,
  selectedRationaleId,
  onSelectRationale,
  extraControls,
  causalHintZh,
  causalHintTone = 'info',
  onPrevStep,
  onConfirmAndNext,
  nextButtonLabelZh,
}: DecisionConsolePanelProps) {
  const [knowledgeExpanded, setKnowledgeExpanded] = useState(true);
  const isTask2 = moduleKind === 'task2_diagnosis';

  return (
    <aside
      className="flex w-[440px] shrink-0 flex-col gap-3 overflow-y-auto border-l bg-slate-50/80 p-3.5 text-xs"
      data-testid="unified-right-panel"
    >
      {/* Card 1: Engineering Decision Console */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between border-b pb-2.5">
          <div className="flex items-center gap-1.5 font-bold text-slate-900">
            <span
              className={`size-2 rounded-full ${
                isTask2 ? 'bg-orange-500' : 'bg-blue-600'
              }`}
            />
            <span>工程决策台</span>
            <span className="font-mono text-[10px] font-normal tracking-wider text-slate-400">
              DECISION CONSOLE
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500">
            {stepSpec.stepIndex + 1} / {totalSteps}
          </span>
        </div>

        <div className="mt-3 space-y-3">
          <div className="font-semibold text-slate-800">
            {stepSpec.promptQuestionZh}
          </div>

          {/* Primary Option Radio Cards */}
          {stepSpec.options.length > 0 && (
            <div className="space-y-2">
              {stepSpec.options.map((opt) => {
                const active = selectedOption === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    data-testid={`opt-${opt.value}`}
                    onClick={() => onSelectOption(opt.value)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? isTask2
                          ? 'border-orange-500 bg-orange-50/70 ring-1 ring-orange-300'
                          : 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-300'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? isTask2
                              ? 'border-orange-600 bg-orange-600'
                              : 'border-blue-600 bg-blue-600'
                            : 'border-slate-300'
                        }`}
                      >
                        {active && <span className="size-1.5 rounded-full bg-white" />}
                      </span>
                      <span className="font-medium text-slate-900">
                        {opt.labelZh}
                      </span>
                    </div>
                    {opt.tagZh && (
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                        {opt.tagZh}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Academic Rationale Selection */}
          {stepSpec.rationales.length > 0 && (
            <div className="space-y-2 border-t pt-3">
              <div className="font-semibold text-slate-800">
                2. 学术依据 / 选型理由 <span className="text-rose-500">*</span>
              </div>
              <div className="space-y-1.5">
                {stepSpec.rationales.map((rat) => {
                  const active = selectedRationaleId === rat.id;
                  return (
                    <button
                      key={rat.id}
                      type="button"
                      data-testid={`rat-${rat.id}`}
                      onClick={() => onSelectRationale(rat.id)}
                      className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-left text-[11px] leading-relaxed transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50/80 text-emerald-950 ring-1 ring-emerald-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300'
                        }`}
                      >
                        {active && <span className="size-1.5 rounded-full bg-white" />}
                      </span>
                      <span>{rat.textZh}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Step-Specific Sub-Controls (e.g. Precision Class P5/P6/P0, Blueprint Preview, Test-Rig Verdict) */}
          {extraControls}

          {/* Free-Trial Causal Engineering Hint */}
          {causalHintZh && (
            <div
              className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${
                causalHintTone === 'warn'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : causalHintTone === 'pass'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : 'border-sky-200 bg-sky-50 text-sky-950'
              }`}
              data-testid="step-causal-hint"
            >
              {causalHintZh}
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center gap-2 border-t pt-3">
            <Button
              variant="outline"
              size="sm"
              disabled={stepSpec.stepIndex === 0}
              onClick={onPrevStep}
              data-testid="btn-step-prev"
              className="h-9 px-3 text-xs"
            >
              <ArrowLeft className="mr-1 size-3.5" />
              上一步
            </Button>
            <Button
              size="sm"
              onClick={onConfirmAndNext}
              data-testid="btn-step-next"
              className={`h-9 flex-1 gap-1 text-xs font-semibold text-white ${
                isTask2
                  ? 'bg-orange-600 hover:bg-orange-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              <span>{nextButtonLabelZh ?? '确认并下一步'}</span>
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Card 2: Collapsible Discipline Exam Knowledge Points */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <button
          type="button"
          onClick={() => setKnowledgeExpanded((v) => !v)}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-1.5 font-bold text-slate-900">
            <BookOpen className="size-4 text-blue-600" />
            <span>本环节学科考点解析 ({stepSpec.knowledgeCards.length})</span>
          </div>
          <span className="flex items-center gap-0.5 text-[11px] text-slate-500">
            {knowledgeExpanded ? '收起' : '展开'}
            {knowledgeExpanded ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
          </span>
        </button>

        {knowledgeExpanded && (
          <div className="mt-3 space-y-2.5">
            {stepSpec.knowledgeCards.map((kc) => (
              <div
                key={kc.titleZh}
                className="rounded-xl border border-slate-100 bg-slate-50/90 p-3"
              >
                <div className="font-bold text-slate-900">{kc.titleZh}</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-slate-600">
                  {kc.bulletsZh.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
                <div className="mt-2 border-t border-slate-200/70 pt-1.5 text-[11px] text-slate-700">
                  <strong className="text-emerald-700">为什么适配：</strong>
                  {kc.fitReasonZh}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}

export interface TaskHallViewProps {
  readonly onStartTask1: () => void;
  readonly onStartTask2: () => void;
  readonly onOpenReport: () => void;
  readonly onOpenSandbox: () => void;
  readonly task1DoneCount: number;
  readonly task2DoneCount: number;
  readonly summary: OverallCurriculumSummary;
}

export function TaskHallView({
  onStartTask1,
  onStartTask2,
  onOpenReport,
  onOpenSandbox,
  task1DoneCount,
  task2DoneCount,
  summary,
}: TaskHallViewProps) {
  return (
    <div
      className="flex-1 overflow-y-auto bg-slate-100 p-6"
      data-testid="task-hall-view"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-md">
          <Badge className="bg-sky-500/20 text-sky-300 hover:bg-sky-500/20">
            <Sparkles className="mr-1 size-3.5" />
            《互换性与测量技术》航空发动机轴承全工序虚拟仿真实训平台
          </Badge>
          <h2 className="mt-3 text-2xl font-bold tracking-tight">
            实训任务大厅 · 11 步专属三维物理仿真闭环
          </h2>
          <p className="mt-2 max-w-3xl text-xs leading-relaxed text-slate-300">
            严格遵循高校机械类课程大纲：先在【任务一】逐级完成发动机工况、轴承构型、轴孔公差配合、键/花键与齿轮选型及三维总装拼装（6 步），再进入【任务二】完成返修故障轴承形貌勘验、指标定位、量具选型、花岗岩平台三维测量及故障模拟试验台振动互证（5 步），最终自动产出百人级实训报告书。
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Task 1 Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-white p-5 shadow-xs">
            <div>
              <div className="flex items-center justify-between">
                <Badge className="bg-blue-600 text-white hover:bg-blue-600">
                  任务一 · 6 步标准工序
                </Badge>
                <span className="font-mono text-xs font-semibold text-blue-700">
                  进度 {task1DoneCount} / 6
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900">
                航空发动机主轴支承互换性设计与选型
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                包含 6 个独立三维虚拟仿真场景：① 四型航发转子剖切与载荷谱 → ② 三类滚动轴承解剖爆炸图与接触角传力 → ③ 轴-内圈微米过盈压装与打滑蠕动仿真 → ④ 平键 vs 渐开线花键传扭 → ⑤ 直齿 vs 斜齿轮啮合与轴向力 Fa → ⑥ 三维主轴总成动态拼装与参数化国标工程图。
              </p>
            </div>
            <Button
              onClick={onStartTask1}
              data-testid="hall-start-task1"
              className="mt-5 h-10 w-full gap-1.5 bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Wrench className="size-4" />
              进入任务一：6 步互换性选型设计
              <ArrowRight className="size-4" />
            </Button>
          </div>

          {/* Task 2 Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-orange-200 bg-white p-5 shadow-xs">
            <div>
              <div className="flex items-center justify-between">
                <Badge className="bg-orange-600 text-white hover:bg-orange-600">
                  任务二 · 5 步标准工序
                </Badge>
                <span className="font-mono text-xs font-semibold text-orange-700">
                  进度 {task2DoneCount} / 5
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900">
                航空轴承故障精密诊断与三维试验台互证
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                包含 5 个独立三维仿真环节：① 返修轴承剥落/磨损/偏磨三维形貌勘验 → ② 尺寸/圆度/粗糙度测量靶标空间定位 → ③ 8 大精密量具三维结构与不确定度匹配 → ④ 00 级花岗岩平台微米误差实操测量 → ⑤ 轴承故障模拟试验台转速调节与 FTF/BPFO/BPFI/2×BSF 冲击脉冲运行验证。
              </p>
            </div>
            <Button
              onClick={onStartTask2}
              data-testid="hall-start-task2"
              className="mt-5 h-10 w-full gap-1.5 bg-orange-600 text-xs font-semibold text-white hover:bg-orange-700"
            >
              <Compass className="size-4" />
              进入任务二：5 步故障精密诊断
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={onOpenReport}
            className="flex items-center justify-between rounded-xl border bg-white p-4 text-left shadow-xs transition hover:border-emerald-400"
          >
            <div>
              <div className="text-sm font-bold text-slate-900">
                综合实训成果报告书（当前总评 {summary.totalWeightedScore} 分 · {summary.gradeLabelZh}）
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                查看参数化国标装配总图、三维测量原始台账、极坐标圆度波形并导出 Markdown / PDF
              </div>
            </div>
            <ArrowRight className="size-4 text-emerald-600" />
          </button>

          <button
            type="button"
            onClick={onOpenSandbox}
            className="flex items-center justify-between rounded-xl border bg-white p-4 text-left shadow-xs transition hover:border-amber-400"
          >
            <div>
              <div className="text-sm font-bold text-slate-900">
                开放式自由探究沙盒（8 大量具 + 10 件开源 CAD 零件 BVH 测距）
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                不限工序自由切换任意误差试件、物理量具与开源 STEP/GLB 机械零件库
              </div>
            </div>
            <ArrowRight className="size-4 text-amber-600" />
          </button>
        </div>
      </div>
    </div>
  );
}
