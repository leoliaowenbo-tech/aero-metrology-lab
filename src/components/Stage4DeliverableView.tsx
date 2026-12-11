'use client';

import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  FileJson,
  FileText,
  Printer,
  RotateCcw,
  ShieldAlert,
  ZoomIn,
} from 'lucide-react';
import {
  ENGINE_CONDITIONS,
  INSTRUMENT_SPECS,
  PRESET_WORKPIECES,
  type BearingAccuracyClass,
  type BearingDiagnosisEvalResult,
  type BearingFaultFrequencyResult,
  type DefectPinEvalResult,
  type MeasurementAttemptRecord,
  type OverallCurriculumSummary,
  type PolarAnalysisResult,
  type PolarSamplePoint,
  type SpectrumCursorDiagnosisResult,
  type Stage1DesignEvaluation,
  type Stage2SubtaskStatus,
  type StudentFaultDiagnosisChoice,
  type TestBenchRunResult,
  type TrainingStageId,
} from '@/core/metrology';
import { AssemblyBlueprintSvg } from './AssemblyBlueprintSvg';
import { EngineeringDrawingLightbox } from './EngineeringDrawingLightbox';
import { PolarRoundnessChart } from './PolarRoundnessChart';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export interface Stage4DeliverableViewProps {
  readonly stage1Eval: Stage1DesignEvaluation;
  readonly isStage1ExplicitlyLocked: boolean;
  readonly stage2Tasks: readonly Stage2SubtaskStatus[];
  readonly attempts: readonly MeasurementAttemptRecord[];
  readonly polarSamples: readonly PolarSamplePoint[];
  readonly polarAnalysis: PolarAnalysisResult;
  readonly stage3Eval: BearingDiagnosisEvalResult | null;
  readonly faultChoice: StudentFaultDiagnosisChoice;
  readonly recShaftSymbol: string;
  readonly recBearingClass: BearingAccuracyClass;
  readonly summary: OverallCurriculumSummary;
  readonly rigFreq?: BearingFaultFrequencyResult;
  readonly testRunResult?: TestBenchRunResult | null;
  readonly cursorDiagResult?: SpectrumCursorDiagnosisResult | null;
  readonly defectPinResult?: DefectPinEvalResult | null;
  readonly onJumpToStage: (stage: TrainingStageId) => void;
}

const FAULT_CHOICE_LABEL: Record<StudentFaultDiagnosisChoice, string> = {
  fatigue_spalling: '滚道局部亚表层接触疲劳剥落凹坑 (Spalling Pit)',
  fretting_wear: '配合过松引发内圈微动磨损与打滑蠕动 (Fretting Creep)',
  chuck_distortion_or_eccentricity: '三爪卡盘夹紧力过大引发弹性三棱圆变形或偏心 (3-Jaw Clamping)',
  healthy_nominal: '无显著失效特征 · 正常合格轴承',
};

export function Stage4DeliverableView({
  stage1Eval,
  isStage1ExplicitlyLocked,
  stage2Tasks,
  attempts,
  polarSamples,
  polarAnalysis,
  stage3Eval,
  faultChoice,
  recShaftSymbol,
  recBearingClass,
  summary,
  rigFreq,
  testRunResult,
  cursorDiagResult,
  defectPinResult,
  onJumpToStage,
}: Stage4DeliverableViewProps) {
  const [studentName, setStudentName] = useState('航空制造工程实训生');
  const [studentId, setStudentId] = useState('2026080101');
  const [classNameStr, setClassNameStr] = useState('飞行器动力工程 2301 班');
  const [exportedBannerText, setExportedBannerText] = useState<string | null>(null);
  const [showBlueprintLightbox, setShowBlueprintLightbox] = useState(false);

  const cond = ENGINE_CONDITIONS[stage1Eval.selection.engineKind];
  const bearingLabel =
    stage1Eval.selection.bearingKind === 'angular_contact'
      ? '角接触球轴承 (7206AC · Ø30×Ø62×16)'
      : stage1Eval.selection.bearingKind === 'tapered_roller'
        ? '圆锥滚子轴承 (30206 · Ø30×Ø62×17.25)'
        : '深沟球轴承 (6206 · Ø30×Ø62×16)';
  const gearLabel =
    stage1Eval.selection.gearKind === 'helical_gear'
      ? '斜齿圆柱齿轮'
      : '直齿圆柱齿轮';
  const keyLabel =
    stage1Eval.selection.keyKind === 'involute_spline'
      ? '渐开线花键 (GB/T 3478)'
      : '普通平键 (GB/T 1096)';

  const buildFullMarkdown = () => {
    const nowStr = new Date().toLocaleString('zh-CN');
    const lines: string[] = [
      '# 《互换性与测量技术》航空发动机主轴支承选型与故障诊断实训成果报告书',
      '',
      `- **学生姓名**：${studentName}  |  **学号**：${studentId}  |  **班级**：${classNameStr}`,
      `- **报告生成时间**：${nowStr}`,
      `- **综合加权总评**：**${summary.totalWeightedScore} / 100 分（${summary.gradeLabelZh}）**`,
      `  - 阶段 01 互换性选型设计（权重 25%）：${summary.stage1Score} 分`,
      `  - 阶段 02 进厂三维精密验收（权重 40%）：${summary.stage2Score} 分（完成 ${summary.completedSubtasksCount}/3 项工单）`,
      `  - 阶段 03 服役轴承故障溯源（权重 35%）：${summary.stage3Score} 分`,
      '',
      '---',
      '',
      '## 一、航空发动机主轴支承互换性设计任务书（阶段 01）',
      '',
      `- **目标主机工况**：${cond.nameZh}（转速 ${cond.rpmRangeText}，径向载荷 ${cond.radialLoadKn} kN，轴向推力 ${cond.axialThrustKn} kN，工作温度 ${cond.operatingTempC} °C）`,
      `- **选定支承轴承**：${bearingLabel} · 公差等级 **${stage1Eval.selection.bearingClass}**`,
      `- **传动与轴毂连接**：${gearLabel} + ${keyLabel}`,
      `- **配合公差带标注**：主轴轴颈 **Ø${stage1Eval.selection.nominalShaftMm} ${stage1Eval.selection.shaftToleranceSymbol}** / 轴承座孔 **Ø62 ${stage1Eval.selection.housingToleranceSymbol}**`,
      `- **轴-轴承有效过盈区间**：[${stage1Eval.bearingFitSim.minInterferenceUm.toFixed(1)}, ${stage1Eval.bearingFitSim.maxInterferenceUm.toFixed(1)}] μm（径向游隙损失 ΔGr ≈ ${stage1Eval.bearingFitSim.estimatedClearanceLossUm.toFixed(1)} μm）`,
      `- **设计依据说明**：${stage1Eval.selection.rationaleNote || '（未填写文字备注）'}`,
      '',
      '### 互换性校核意见：',
      ...stage1Eval.findingsZh.map(
        (f) =>
          `- [${f.status === 'pass' ? '通过' : f.status === 'warn' ? '预警' : '失配'}] **${f.aspect}**：${f.detailZh}`,
      ),
      '',
      '---',
      '',
      '## 二、待装零件进厂三维精密测量验收台账（阶段 02）',
      '',
      '| 工单编号 | 检验任务 | 完成状态 | 最高得分 | 最新合格判研 |',
      '| :--- | :--- | :---: | :---: | :---: |',
      ...stage2Tasks.map(
        (t) =>
          `| ${t.id} | ${t.titleZh} | ${t.completed ? '已完成' : '未检'} | ${t.bestScore ?? '--'} | ${
            t.latestAttempt
              ? t.latestAttempt.studentVerdict === 'pass'
                ? '合格收货'
                : '超差退货'
              : '--'
          } |`,
      ),
      '',
      '### 原始三维测量提交明细：',
      ...(attempts.length === 0
        ? ['> 尚未记录 3D 量具提交明细。']
        : attempts.map(
            (a, idx) =>
              `${idx + 1}. **${PRESET_WORKPIECES[a.workpieceId]?.nameZh ?? a.workpieceId}** · 量具：${INSTRUMENT_SPECS[a.toolKind].nameZh} · 填报值：${
                a.studentReadingMm !== null ? a.studentReadingMm.toFixed(3) : '通止规属性检验'
              } · 判研：${
                a.studentVerdict === 'pass' ? '合格' : a.studentVerdict === 'reject' ? '超差报废' : '未判'
              } · 得分：**${a.scoreOutOf100 ?? '--'} 分**`,
          )),
      '',
      '---',
      '',
      '## 三、服役返修轴承三维极坐标跳动检测与失效溯源报告（阶段 03）',
      '',
      `- **360° 极坐标采样覆盖率**：${Math.round(polarAnalysis.coverageRatio * 100)}%`,
      `- **总指示跳动 (TIR)**：${(polarAnalysis.tirMm * 1000).toFixed(1)} μm  |  **最小二乘去偏心圆度误差 (RONt)**：${(polarAnalysis.estimatedFormRontMm * 1000).toFixed(1)} μm`,
      `- **傅里叶谐波分量**：C1 偏心 = ${polarAnalysis.harmonicsUm.c1EccentricityUm} μm，C2 椭圆 = ${polarAnalysis.harmonicsUm.c2OvalityUm} μm，C3 三棱圆 = ${polarAnalysis.harmonicsUm.c3TrilobeUm} μm，最大负向剥落凹坑脉冲 = ${(polarAnalysis.maxNegativeSpikeMm * 1000).toFixed(1)} μm`,
      `- **学生失效机理结论**：${FAULT_CHOICE_LABEL[faultChoice]}`,
      ...(rigFreq
        ? [
            `- **6205 轴承故障试验台特征频率验证（${rigFreq.rpm} rpm · fr=${rigFreq.shaftFreqHz} Hz）**：FTF = ${rigFreq.ftfHz.toFixed(1)} Hz，**BPFO = ${rigFreq.bpfoHz.toFixed(1)} Hz**，BPFI = ${rigFreq.bpfiHz.toFixed(1)} Hz，2×BSF = ${rigFreq.twoBsfHz.toFixed(1)} Hz`,
          ]
        : []),
      `- **拟定修复轴颈配合方案**：**Ø50 ${recShaftSymbol}** 配 **${recBearingClass}** 级精密轴承`,
      ...(stage3Eval
        ? [
            `- **故障溯源评分**：**${stage3Eval.scoreOutOf100} / 100 分**`,
            ...stage3Eval.diagnosticsZh.map((d) => `  - ${d}`),
          ]
        : ['> 尚未在阶段 03 提交正式故障溯源结论。']),
      '',
    ];
    return lines.join('\n');
  };

  const handleDownloadMarkdown = () => {
    const md = buildFullMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `航空轴承互换性实训成果报告书_${studentId}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportedBannerText(
      `已导出《航空轴承互换性实训成果报告书_${studentId}.md》（共 ${md.length} 字符）`,
    );
  };

  const handleDownloadJson = () => {
    const payload = {
      exportedAtIso: new Date().toISOString(),
      student: { studentName, studentId, classNameStr },
      summary,
      stage1Eval,
      stage2Tasks,
      attempts,
      polarAnalysis,
      stage3Eval,
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `航空轴承实训原始数据_${studentId}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportedBannerText(`已导出原始实验数据包 JSON（含 ${attempts.length} 条三维测量记录）`);
  };

  return (
    <div
      className="flex-1 overflow-y-auto bg-slate-100 p-4 md:p-6 print:bg-white print:p-0"
      data-testid="stage4-deliverable-view"
    >
      <div className="mx-auto max-w-5xl space-y-5 rounded-2xl border bg-white p-6 shadow-sm print:border-none print:shadow-none">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 print:hidden">
          <div>
            <Badge className="bg-slate-900 text-sky-300 hover:bg-slate-900">
              阶段 04 · 最终实训成果产出
            </Badge>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              《航空发动机主轴支承互换性设计与精密测量故障诊断实训成果报告书》
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs"
              onClick={() => onJumpToStage('stage1_design')}
            >
              <RotateCcw className="size-3.5" />
              返回工作台修订
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs"
              data-testid="btn-deliverable-export-json"
              onClick={handleDownloadJson}
            >
              <FileJson className="size-3.5" />
              导出原始数据 (.json)
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 border-sky-300 bg-sky-50 text-xs text-sky-900 hover:bg-sky-100"
              data-testid="btn-deliverable-print"
              onClick={() => window.print()}
            >
              <Printer className="size-3.5" />
              打印 / 另存 PDF 报告
            </Button>
            <Button
              size="sm"
              className="gap-1.5 bg-sky-600 text-xs text-white hover:bg-sky-700"
              data-testid="btn-deliverable-export-md"
              onClick={handleDownloadMarkdown}
            >
              <Download className="size-3.5" />
              导出实训成果报告 (.md)
            </Button>
          </div>
        </div>

        {exportedBannerText && (
          <div
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900 print:hidden"
            data-testid="deliverable-export-toast"
          >
            ✓ {exportedBannerText}
          </div>
        )}

        {/* Student Header & Weighted Score Rubric */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border bg-slate-50 p-4 lg:grid-cols-3">
          <div className="space-y-2 lg:col-span-2">
            <div className="text-xs font-bold text-slate-700">
              实训学生档案信息（可直接编辑并打印归档）
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div>
                <label className="text-[11px] text-slate-500">学生姓名</label>
                <Input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="mt-0.5 h-8 bg-white text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">学号</label>
                <Input
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="mt-0.5 h-8 bg-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">专业班级</label>
                <Input
                  value={classNameStr}
                  onChange={(e) => setClassNameStr(e.target.value)}
                  className="mt-0.5 h-8 bg-white text-xs"
                />
              </div>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2 pt-1 text-xs">
              <div className="rounded-lg border bg-white p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>阶段01 选型公差(25%)</span>
                  <button
                    type="button"
                    onClick={() => onJumpToStage('stage1_design')}
                    className="text-sky-600 hover:underline print:hidden"
                  >
                    修订
                  </button>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-slate-900">
                  {isStage1ExplicitlyLocked ? `${summary.stage1Score} 分` : `${stage1Eval.scoreOutOf100} 分(草稿)`}
                </div>
              </div>
              <div className="rounded-lg border bg-white p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>阶段02 进厂验收(40%)</span>
                  <button
                    type="button"
                    onClick={() => onJumpToStage('stage2_incoming_qa')}
                    className="text-sky-600 hover:underline print:hidden"
                  >
                    去检验
                  </button>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-slate-900">
                  {summary.stage2Score} 分 ({summary.completedSubtasksCount}/3)
                </div>
              </div>
              <div className="rounded-lg border bg-white p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>阶段03 故障溯源(35%)</span>
                  <button
                    type="button"
                    onClick={() => onJumpToStage('stage3_fault_diag')}
                    className="text-sky-600 hover:underline print:hidden"
                  >
                    去诊断
                  </button>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-slate-900">
                  {summary.stage3Score} 分
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl bg-slate-900 p-4 text-center text-white">
            <Award className="size-7 text-amber-400" />
            <div className="mt-1 text-xs text-slate-300">课程综合实训加权总成绩</div>
            <div
              className="mt-1 font-mono text-4xl font-extrabold text-sky-400"
              data-testid="deliverable-total-score"
            >
              {summary.totalWeightedScore}
              <span className="text-base font-normal text-slate-400"> / 100</span>
            </div>
            <Badge className="mt-2 bg-amber-400 text-slate-950 hover:bg-amber-400">
              等级评定：{summary.gradeLabelZh}
            </Badge>
          </div>
        </div>

        {/* Section 1: Stage 1 Interchangeability & Spindle Design Deliverable */}
        <section className="space-y-3 border-t pt-4">
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-sky-600" />
            <h3 className="text-sm font-bold text-slate-900">
              一、航空发动机主轴支承互换性选型与公差设计方案（阶段 01 成果）
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
            <div className="rounded-xl border bg-slate-50 p-3 md:col-span-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>参数化国标主轴支承装配总图 (GB/T 4458.1)</span>
                <button
                  type="button"
                  onClick={() => setShowBlueprintLightbox(true)}
                  className="inline-flex items-center gap-1 rounded border border-sky-300 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-800 hover:bg-sky-100 print:hidden"
                >
                  <ZoomIn className="size-3" />
                  放大审图
                </button>
              </div>
              <div
                onClick={() => setShowBlueprintLightbox(true)}
                className="mt-2 cursor-zoom-in overflow-hidden rounded border bg-white p-1 transition hover:border-sky-400"
                title="点击放大查看全尺寸国标装配总图"
              >
                <AssemblyBlueprintSvg evaluation={stage1Eval} />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                公差配合标注：轴颈 Ø{stage1Eval.selection.nominalShaftMm}{' '}
                {stage1Eval.selection.shaftToleranceSymbol} · 座孔 Ø62{' '}
                {stage1Eval.selection.housingToleranceSymbol}
              </p>
            </div>

            <div className="space-y-2.5 text-xs md:col-span-3">
              <div className="grid grid-cols-2 gap-2 rounded-xl border p-3">
                <div>
                  <span className="text-slate-500">服役主机工况：</span>
                  <div className="font-semibold text-slate-900">{cond.nameZh}</div>
                  <div className="font-mono text-[11px] text-slate-600">
                    {cond.rpmRangeText} · Fr={cond.radialLoadKn}kN / Fa={cond.axialThrustKn}kN
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">选定轴承与精度：</span>
                  <div className="font-semibold text-slate-900">
                    {bearingLabel} · {stage1Eval.selection.bearingClass} 级
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {gearLabel} + {keyLabel}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">有效过盈量区间：</span>
                  <div className="font-mono font-semibold text-slate-900">
                    [{stage1Eval.bearingFitSim.minInterferenceUm.toFixed(1)},{' '}
                    {stage1Eval.bearingFitSim.maxInterferenceUm.toFixed(1)}] μm
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">装配后径向游隙损失：</span>
                  <div className="font-mono font-semibold text-slate-900">
                    ΔGr ≈ {stage1Eval.bearingFitSim.estimatedClearanceLossUm.toFixed(1)} μm
                  </div>
                </div>
              </div>

              <div className="rounded-xl border bg-slate-50 p-3">
                <div className="font-semibold text-slate-800">学生设计依据阐述：</div>
                <p className="mt-1 text-slate-700">
                  {stage1Eval.selection.rationaleNote ||
                    '（未填写补充文字说明，系统已根据公差带参数自动完成力学耦合校核）'}
                </p>
              </div>

              <div className="space-y-1">
                {stage1Eval.findingsZh.map((f) => (
                  <div
                    key={f.aspect}
                    className="flex items-start gap-1.5 text-[11px] text-slate-700"
                  >
                    <CheckCircle2
                      className={`mt-0.5 size-3.5 shrink-0 ${
                        f.status === 'pass'
                          ? 'text-emerald-600'
                          : f.status === 'warn'
                            ? 'text-amber-500'
                            : 'text-rose-600'
                      }`}
                    />
                    <span>
                      <strong>{f.aspect}：</strong>
                      {f.detailZh}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Stage 2 Incoming QA 3D Metrology Ledger */}
        <section className="space-y-3 border-t pt-4">
          <h3 className="text-sm font-bold text-slate-900">
            二、待装零件进厂三维几何量与表面粗糙度检验台账（阶段 02 成果）
          </h3>

          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-3 py-2">检验试件</th>
                  <th className="px-3 py-2">选用三维量具</th>
                  <th className="px-3 py-2">特征真值</th>
                  <th className="px-3 py-2">学生填报读数</th>
                  <th className="px-3 py-2">系统误差 Δsys</th>
                  <th className="px-3 py-2">合格性结论</th>
                  <th className="px-3 py-2">工单得分</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {attempts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-4 text-center text-slate-500">
                      尚未提交三维测量检验数据，请点击上方「阶段 02」完成三项进厂检验工单。
                    </td>
                  </tr>
                ) : (
                  attempts.map((a) => {
                    const unit = a.toolKind === 'roughness_profilometer' ? 'μm' : 'mm';
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {PRESET_WORKPIECES[a.workpieceId]?.nameZh ?? a.workpieceId}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {INSTRUMENT_SPECS[a.toolKind].nameZh}
                        </td>
                        <td className="px-3 py-2 font-mono">
                          {a.physics.trueDimensionMm.toFixed(3)} {unit}
                        </td>
                        <td className="px-3 py-2 font-mono font-semibold text-sky-700">
                          {a.studentReadingMm !== null
                            ? `${a.studentReadingMm.toFixed(3)} ${unit}`
                            : '通止规免读数'}
                        </td>
                        <td className="px-3 py-2 font-mono">
                          {a.physics.errorBreakdownMm.totalSystematicErrorMm >= 0 ? '+' : ''}
                          {a.physics.errorBreakdownMm.totalSystematicErrorMm.toFixed(3)} mm
                        </td>
                        <td className="px-3 py-2">
                          {a.studentVerdict === 'pass' ? (
                            <Badge className="bg-emerald-600 text-[10px] text-white">
                              合格收货
                            </Badge>
                          ) : a.studentVerdict === 'reject' ? (
                            <Badge variant="destructive" className="text-[10px]">
                              超差退货
                            </Badge>
                          ) : (
                            <span className="text-slate-400">未判研</span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold">
                          {a.scoreOutOf100 ?? '--'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Stage 3 Bearing Fault Diagnosis & Fit Redesign */}
        <section className="space-y-3 border-t pt-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-4 text-rose-600" />
            <h3 className="text-sm font-bold text-slate-900">
              三、服役航发异响轴承三维圆度谐波谱与公差重设计报告（阶段 03 成果）
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <PolarRoundnessChart
              samples={polarSamples}
              analysis={polarAnalysis}
              currentAngleRad={0}
            />

            <div className="space-y-3 rounded-xl border bg-slate-50 p-4 text-xs">
              <div>
                <span className="text-slate-500">学生提交的失效根因判别：</span>
                <div className="mt-0.5 font-bold text-slate-900">
                  {FAULT_CHOICE_LABEL[faultChoice]}
                </div>
              </div>
              <div>
                <span className="text-slate-500">拟定大修轴颈修复公差带与轴承升级方案：</span>
                <div className="mt-0.5 font-mono text-sm font-bold text-sky-800">
                  Ø50 {recShaftSymbol} + {recBearingClass} 级航空轴承
                </div>
              </div>
              {rigFreq && (
                <div className="rounded-lg border border-orange-200 bg-orange-50/70 p-3">
                  <div className="flex items-center justify-between font-bold text-orange-950">
                    <span>6205 轴承故障试验台频谱验证</span>
                    <span className="font-mono text-orange-700">{rigFreq.rpm} rpm (fr={rigFreq.shaftFreqHz} Hz)</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5 font-mono text-[11px] text-slate-800">
                    <div>FTF 保持架: {rigFreq.ftfHz.toFixed(1)} Hz</div>
                    <div className="font-bold text-orange-700">BPFO 外圈: {rigFreq.bpfoHz.toFixed(1)} Hz</div>
                    <div>BPFI 内圈: {rigFreq.bpfiHz.toFixed(1)} Hz</div>
                    <div>2×BSF 滚珠: {rigFreq.twoBsfHz.toFixed(1)} Hz</div>
                  </div>
                </div>
              )}
              {(testRunResult || defectPinResult || cursorDiagResult) && (
                <div className="space-y-1 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-[11px] text-slate-800">
                  <div className="font-bold text-sky-950">三维动手实操验收记录</div>
                  <div>
                    • 任务一 3D 拖拽装配与 12,000 rpm 试车：
                    <strong>{testRunResult ? testRunResult.headlineZh : '待试车'}</strong>
                  </div>
                  <div>
                    • 任务二 3D 激光缺陷标点定位：
                    <strong>{defectPinResult ? `${defectPinResult.headlineZh} (${defectPinResult.scoreOutOf100} 分)` : '待标点'}</strong>
                  </div>
                  <div>
                    • 任务二 IEPE 传感器与 FFT 抓峰诊断：
                    <strong>{cursorDiagResult ? cursorDiagResult.headlineZh : '待抓峰'}</strong>
                  </div>
                </div>
              )}
              {stage3Eval ? (
                <div className="space-y-1.5 rounded-lg border bg-white p-3">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>故障诊断与重设计评语</span>
                    <Badge className="bg-emerald-600 text-white">
                      {stage3Eval.scoreOutOf100} / 100 分
                    </Badge>
                  </div>
                  {stage3Eval.diagnosticsZh.map((d, i) => (
                    <p key={i} className="text-[11px] leading-relaxed text-slate-600">
                      • {d}
                    </p>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed bg-white p-3 text-slate-500">
                  尚未在阶段 03 点击「提交故障诊断与配合选型方案」，点击上方「去诊断」即可补齐本节结论。
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <EngineeringDrawingLightbox
        open={showBlueprintLightbox}
        onClose={() => setShowBlueprintLightbox(false)}
        title={`主轴支承装配纵剖面总图 (Ø${stage1Eval.selection.nominalShaftMm} ${stage1Eval.selection.shaftToleranceSymbol} / Ø62 ${stage1Eval.selection.housingToleranceSymbol})`}
        caption="阶段 04 实训成果报告书高清无损工程图，支持 60%–250% 缩放审阅。"
        customContent={<AssemblyBlueprintSvg evaluation={stage1Eval} />}
      />
    </div>
  );
}
