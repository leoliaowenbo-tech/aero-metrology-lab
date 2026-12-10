'use client';

import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cog,
  Info,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  ZoomIn,
} from 'lucide-react';
import {
  ENGINE_CONDITIONS,
  type BearingAccuracyClass,
  type BearingStructureKind,
  type EngineSpindleKind,
  type Stage1DesignEvaluation,
  type Stage1DesignSelection,
  type TorqueKeyKind,
  type TransmissionGearKind,
} from '@/core/metrology';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { withBasePath } from '@/lib/assetPath';
import { AssemblyBlueprintSvg } from './AssemblyBlueprintSvg';
import { EngineeringDrawingLightbox } from './EngineeringDrawingLightbox';

const BEARING_OPTIONS: {
  id: BearingStructureKind;
  nameZh: string;
  tagZh: string;
  imageUrl: string;
  descZh: string;
}[] = [
  {
    id: 'angular_contact',
    nameZh: '角接触球轴承 (7000AC/B)',
    tagZh: '高速轴向+径向联合载荷',
    imageUrl: '/angular-contact-bearing.svg',
    descZh: '点接触摩擦发热小、极限转速极高，接触角 α 可同时承受高径向力与大单/双向轴向推力。',
  },
  {
    id: 'deep_groove',
    nameZh: '深沟球轴承 (6200 系列)',
    tagZh: '纯径向载荷为主 / 通用',
    imageUrl: '/deep-groove-bearing.svg',
    descZh: '结构简单、摩擦系数低，适合中高速径向载荷及少量轴向力，重载大推力下易发生接触椭圆截断。',
  },
  {
    id: 'tapered_roller',
    nameZh: '圆锥滚子轴承 (30200 系列)',
    tagZh: '中低速重载抗冲击',
    imageUrl: '/bearing-tapered.svg',
    descZh: '线接触刚度与承载力极大，但滚子大端与挡边滑动发热大，极限转速显著低于球轴承。',
  },
];

const SHAFT_TOL_OPTIONS = [
  { symbol: 'k6', label: 'k6（小过盈配合 · 旋转内圈重载推荐）' },
  { symbol: 'm6', label: 'm6（中等过盈 · 特重冲击载荷）' },
  { symbol: 'js6', label: 'js6（对称过渡 · 轻载定心易拆装）' },
  { symbol: 'h6', label: 'h6（基轴临界间隙 · 静止内圈）' },
  { symbol: 'g6', label: 'g6（明显间隙 · 易致旋转内圈蠕动打滑）' },
  { symbol: 'n6', label: 'n6（大过盈 · 易致轴承游隙归零抱死）' },
];

const HOUSING_TOL_OPTIONS = [
  { symbol: 'H7', label: 'H7（基孔微间隙 · 游动端热膨胀自由补偿）' },
  { symbol: 'JS7', label: 'JS7（对称过渡 · 外圈精密定位）' },
  { symbol: 'K7', label: 'K7（偏紧过渡 · 壳体旋转/冲击场合）' },
  { symbol: 'N7', label: 'N7（过盈配合 · 外圈无法轴向游动）' },
];

export interface Stage1UnifiedPanelProps {
  readonly selection: Stage1DesignSelection;
  readonly onChange: (next: Stage1DesignSelection) => void;
  readonly evaluation: Stage1DesignEvaluation;
  readonly isLocked: boolean;
  readonly onLockAndAdvance: () => void;
}

export function Stage1UnifiedPanel({
  selection,
  onChange,
  evaluation,
  isLocked,
  onLockAndAdvance,
}: Stage1UnifiedPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const blueprintRef = useRef<HTMLDivElement>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    caption?: string;
    src?: string;
    isBlueprint?: boolean;
  } | null>(null);
  const activeCond = ENGINE_CONDITIONS[selection.engineKind];
  const { bearingFitSim, findingsZh, scoreOutOf100 } = evaluation;

  return (
    <aside
      className="flex w-[490px] shrink-0 flex-col overflow-hidden border-l bg-white text-xs"
      data-testid="unified-right-panel"
    >
      {/* Unified Header */}
      <div className="flex shrink-0 items-center justify-between border-b bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-1.5 font-bold text-slate-900">
          <Sparkles className="size-4 text-sky-600" />
          <span>阶段 01 · 航空主轴互换性选型与公差设计</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              blueprintRef.current?.scrollIntoView({ behavior: 'smooth' })
            }
            className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
          >
            直达图纸校核 ↓
          </button>
          <Badge
            data-testid="stage1-live-score"
            className={
              scoreOutOf100 >= 85
                ? 'bg-emerald-600 text-white'
                : scoreOutOf100 >= 65
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-rose-600 text-white'
            }
          >
            方案契合度 {scoreOutOf100} / 100
          </Badge>
        </div>
      </div>

      {/* Unified Scrollable Body: Step 1 -> 4 + Live Blueprint + Fit Diagnostics */}
      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto p-4"
        data-testid="stage1-unified-body"
      >
        <p className="rounded-lg border border-sky-200 bg-sky-50/80 px-3 py-2 text-[11px] leading-relaxed text-sky-950">
          所有选型设定、装配图纸预览与公差校核均集中在本面板：请从上到下依次完成 4 步设计，左侧 3D 视窗实时联动展示零件模型，确认无误后点击底部按钮锁定并进入阶段 02 进厂测量。
        </p>

        {/* Step 1-1 Engine Working Condition */}
        <section className="space-y-2">
          <h3 className="flex items-center gap-1.5 font-bold text-slate-900">
            <span className="flex size-4 items-center justify-center rounded-full bg-slate-900 text-[10px] text-white">
              1
            </span>
            选择航空发动机服役主轴工况
          </h3>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(ENGINE_CONDITIONS) as EngineSpindleKind[]).map((ek) => {
              const item = ENGINE_CONDITIONS[ek];
              const active = selection.engineKind === ek;
              return (
                <button
                  key={ek}
                  type="button"
                  data-testid={`s1-engine-${ek}`}
                  onClick={() => onChange({ ...selection, engineKind: ek })}
                  className={`rounded-lg border p-2 text-left transition ${
                    active
                      ? 'border-sky-500 bg-sky-50 ring-1 ring-sky-200'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="line-clamp-1 font-semibold text-slate-900">
                    {item.nameZh.replace('发动机', '')}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-sky-700">
                    {item.rpmRangeText}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    Fr {item.radialLoadKn}kN · Fa {item.axialThrustKn}kN · {item.operatingTempC}°C
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2.5 rounded-lg border bg-slate-50 p-2">
            <button
              type="button"
              onClick={() =>
                setPreviewDoc({
                  title: `${activeCond.nameZh} — 主轴承支承布局工程图`,
                  caption: `${activeCond.rpmRangeText} · Fr ${activeCond.radialLoadKn}kN · Fa ${activeCond.axialThrustKn}kN · ${activeCond.operatingTempC}°C`,
                  src: activeCond.imageUrl,
                })
              }
              data-testid="btn-zoom-engine-diagram"
              className="group relative h-16 w-24 shrink-0 overflow-hidden rounded border bg-white p-0.5 transition hover:border-sky-500"
              title="点击放大查看发动机布局工程图"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={withBasePath(activeCond.imageUrl)}
                alt={activeCond.nameZh}
                className="h-full w-full object-contain"
              />
              <span className="absolute right-0.5 bottom-0.5 flex items-center gap-0.5 rounded bg-slate-900/80 px-1 py-0.5 text-[9px] text-white opacity-90 group-hover:bg-sky-600">
                <ZoomIn className="size-2.5" />
                放大
              </span>
            </button>
            <div className="min-w-0 text-[11px]">
              <div className="font-semibold text-slate-900">{activeCond.nameZh}</div>
              <p className="mt-0.5 leading-snug text-slate-600">
                {activeCond.missionBriefZh}
              </p>
            </div>
          </div>
        </section>

        {/* Step 1-2 Bearing Type & Precision Class */}
        <section className="space-y-2 border-t pt-3">
          <h3 className="flex items-center gap-1.5 font-bold text-slate-900">
            <span className="flex size-4 items-center justify-center rounded-full bg-slate-900 text-[10px] text-white">
              2
            </span>
            选定滚动轴承构型与公差等级 (GB/T 307.1)
          </h3>
          <div className="space-y-1.5">
            {BEARING_OPTIONS.map((b) => {
              const active = selection.bearingKind === b.id;
              return (
                <div
                  key={b.id}
                  className={`flex w-full items-center gap-2 rounded-lg border p-2 transition ${
                    active
                      ? 'border-sky-500 bg-sky-50 ring-1 ring-sky-200'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: `${b.nameZh} — 结构与受力剖面图`,
                        caption: b.descZh,
                        src: b.imageUrl,
                      })
                    }
                    data-testid={`btn-zoom-bearing-${b.id}`}
                    className="group relative h-12 w-16 shrink-0 overflow-hidden rounded border bg-white p-0.5 transition hover:border-sky-500"
                    title="点击放大查看轴承剖面图"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={withBasePath(b.imageUrl)}
                      alt={b.nameZh}
                      className="h-full w-full object-contain"
                    />
                    <span className="absolute right-0.5 bottom-0.5 rounded bg-slate-900/75 p-0.5 text-white group-hover:bg-sky-600">
                      <ZoomIn className="size-2.5" />
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid={`s1-bearing-${b.id}`}
                    onClick={() => onChange({ ...selection, bearingKind: b.id })}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="font-semibold text-slate-900">{b.nameZh}</div>
                    <div className="text-[10px] font-medium text-sky-700">{b.tagZh}</div>
                    <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">
                      {b.descZh}
                    </p>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {(['P5', 'P6', 'P0'] as BearingAccuracyClass[]).map((cls) => (
              <button
                key={cls}
                type="button"
                data-testid={`s1-class-${cls}`}
                onClick={() => onChange({ ...selection, bearingClass: cls })}
                className={`rounded-md border py-1.5 text-center font-mono text-[11px] font-semibold transition ${
                  selection.bearingClass === cls
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {cls === 'P5' ? 'P5 精密级' : cls === 'P6' ? 'P6 较高精度' : 'P0 普通级'}
              </button>
            ))}
          </div>
        </section>

        {/* Step 1-3 Gear & Key/Spline */}
        <section className="space-y-2 border-t pt-3">
          <h3 className="flex items-center gap-1.5 font-bold text-slate-900">
            <span className="flex size-4 items-center justify-center rounded-full bg-slate-900 text-[10px] text-white">
              3
            </span>
            选定传动齿轮与轴毂连接互换性形式
          </h3>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                {
                  id: 'helical_gear',
                  label: '斜齿圆柱齿轮',
                  sub: '重合度高·平稳·伴轴向力Fa',
                },
                {
                  id: 'spur_gear',
                  label: '直齿圆柱齿轮',
                  sub: '无附加轴向力·高速冲击较大',
                },
              ] as { id: TransmissionGearKind; label: string; sub: string }[]
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                data-testid={`s1-gear-${g.id}`}
                onClick={() => onChange({ ...selection, gearKind: g.id })}
                className={`rounded-lg border p-2 text-left transition ${
                  selection.gearKind === g.id
                    ? 'border-sky-500 bg-sky-50 ring-1 ring-sky-200'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold text-slate-900">{g.label}</div>
                <div className="mt-0.5 text-[10px] text-slate-500">{g.sub}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                {
                  id: 'involute_spline',
                  label: '渐开线花键 (GB/T 3478)',
                  sub: '自动定心·多齿均载抗疲劳',
                },
                {
                  id: 'flat_key',
                  label: '普通平键 (GB/T 1096)',
                  sub: '经济简便·单侧受压有应力集中',
                },
              ] as { id: TorqueKeyKind; label: string; sub: string }[]
            ).map((k) => (
              <button
                key={k.id}
                type="button"
                data-testid={`s1-key-${k.id}`}
                onClick={() => onChange({ ...selection, keyKind: k.id })}
                className={`rounded-lg border p-2 text-left transition ${
                  selection.keyKind === k.id
                    ? 'border-sky-500 bg-sky-50 ring-1 ring-sky-200'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold text-slate-900">{k.label}</div>
                <div className="mt-0.5 text-[10px] text-slate-500">{k.sub}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Step 1-4 Shaft & Housing Tolerance Selection */}
        <section className="space-y-2 border-t pt-3">
          <h3 className="flex items-center gap-1.5 font-bold text-slate-900">
            <span className="flex size-4 items-center justify-center rounded-full bg-slate-900 text-[10px] text-white">
              4
            </span>
            设定配合公差带与工程选型依据 (GB/T 275)
          </h3>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-700">
                轴颈公差带 (Ø{selection.nominalShaftMm})
              </span>
              <select
                data-testid="s1-shaft-tol-select"
                value={selection.shaftToleranceSymbol}
                onChange={(e) =>
                  onChange({ ...selection, shaftToleranceSymbol: e.target.value })
                }
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 font-mono text-[11px]"
              >
                {SHAFT_TOL_OPTIONS.map((opt) => (
                  <option key={opt.symbol} value={opt.symbol}>
                    Ø{selection.nominalShaftMm} {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-700">
                座孔公差带 (Ø62)
              </span>
              <select
                data-testid="s1-housing-tol-select"
                value={selection.housingToleranceSymbol}
                onChange={(e) =>
                  onChange({ ...selection, housingToleranceSymbol: e.target.value })
                }
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 font-mono text-[11px]"
              >
                {HOUSING_TOL_OPTIONS.map((opt) => (
                  <option key={opt.symbol} value={opt.symbol}>
                    Ø62 {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-700">
              学生设计理由阐述（将载入最终实训报告书）：
            </span>
            <textarea
              rows={2}
              data-testid="s1-rationale-input"
              value={selection.rationaleNote}
              onChange={(e) =>
                onChange({ ...selection, rationaleNote: e.target.value })
              }
              placeholder="简述为何针对该转速/轴向载荷选择上述轴承、配合公差带与键连接..."
              className="w-full rounded-md border border-slate-300 p-2 text-[11px] leading-relaxed"
            />
          </label>
        </section>

        {/* Step 1-5 Live Assembly Blueprint & GB/T Verification */}
        <section ref={blueprintRef} className="space-y-3 border-t pt-3">
          <div className="flex items-center gap-1.5 font-bold text-slate-900">
            <Layers className="size-4 text-sky-600" />
            实时总装图纸与 GB/T 互换性力学仿真校核
          </div>

          <div className="rounded-xl border bg-slate-50 p-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-700">
              <span>参数化国标支承总成纵剖面装配图 (GB/T 4458.1)</span>
              <button
                type="button"
                data-testid="btn-zoom-stage1-blueprint"
                onClick={() =>
                  setPreviewDoc({
                    title: `航空发动机主轴支承装配纵剖面总图 (Ø${selection.nominalShaftMm} ${selection.shaftToleranceSymbol} / Ø62 ${selection.housingToleranceSymbol})`,
                    caption:
                      '依据 GB/T 4458.1、GB/T 275 与 GB/T 1800.1 实时参数化绘制，支持 60%–250% 无损缩放审图。',
                    isBlueprint: true,
                  })
                }
                className="inline-flex items-center gap-1 rounded border border-sky-300 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-800 hover:bg-sky-100"
              >
                <ZoomIn className="size-3" />
                全屏放大审图
              </button>
            </div>
            <div
              onClick={() =>
                setPreviewDoc({
                  title: `航空发动机主轴支承装配纵剖面总图 (Ø${selection.nominalShaftMm} ${selection.shaftToleranceSymbol} / Ø62 ${selection.housingToleranceSymbol})`,
                  caption:
                    '依据 GB/T 4458.1、GB/T 275 与 GB/T 1800.1 实时参数化绘制，支持 60%–250% 无损缩放审图。',
                  isBlueprint: true,
                })
              }
              className="group relative mt-2 cursor-zoom-in overflow-hidden rounded-lg border bg-white p-1 transition hover:border-sky-400 hover:shadow-xs"
              title="点击放大查看全尺寸国标装配总图"
            >
              <AssemblyBlueprintSvg evaluation={evaluation} />
            </div>
          </div>

          <div className="rounded-xl border bg-slate-900 p-3 text-slate-100">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
              <Cog className="size-3.5" />
              GB/T 275 轴-轴承内圈配合力学仿真值
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="rounded bg-slate-800 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">轴颈偏差 (es / ei)</div>
                <div className="font-bold text-white">
                  {bearingFitSim.shaft.upperUm >= 0 ? '+' : ''}
                  {bearingFitSim.shaft.upperUm} /{' '}
                  {bearingFitSim.shaft.lowerUm >= 0 ? '+' : ''}
                  {bearingFitSim.shaft.lowerUm} μm
                </div>
              </div>
              <div className="rounded bg-slate-800 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">
                  轴承内孔 Δdmp ({selection.bearingClass})
                </div>
                <div className="font-bold text-white">
                  0 / {bearingFitSim.bearing.lowerUm} μm
                </div>
              </div>
              <div className="rounded bg-slate-800 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">有效过盈量区间</div>
                <div className="font-bold text-amber-300">
                  [{bearingFitSim.minInterferenceUm.toFixed(1)},{' '}
                  {bearingFitSim.maxInterferenceUm.toFixed(1)}] μm
                </div>
              </div>
              <div className="rounded bg-slate-800 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">装配径向游隙损失</div>
                <div className="font-bold text-sky-300">
                  ΔGr ≈ {bearingFitSim.estimatedClearanceLossUm.toFixed(1)} μm
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            {findingsZh.map((f) => (
              <div
                key={f.aspect}
                className={`rounded-lg border p-2 text-[11px] leading-relaxed ${
                  f.status === 'pass'
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                    : f.status === 'warn'
                      ? 'border-amber-300 bg-amber-50/80 text-amber-950'
                      : 'border-rose-300 bg-rose-50/80 text-rose-950'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {f.status === 'pass' ? (
                    <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" />
                  ) : f.status === 'warn' ? (
                    <Info className="size-3.5 shrink-0 text-amber-600" />
                  ) : (
                    <AlertTriangle className="size-3.5 shrink-0 text-rose-600" />
                  )}
                  <span>{f.aspect}</span>
                </div>
                <p className="mt-0.5 text-[11px] opacity-90">{f.detailZh}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Sticky Bottom Lock CTA */}
      <div className="shrink-0 border-t bg-slate-50 p-3">
        <Button
          className="h-9 w-full gap-1.5 bg-sky-600 text-xs font-semibold text-white hover:bg-sky-700"
          data-testid="btn-lock-stage1-and-next"
          onClick={onLockAndAdvance}
        >
          {isLocked ? (
            <ShieldCheck className="size-4" />
          ) : (
            <Lock className="size-4" />
          )}
          {isLocked
            ? '更新设计任务书 → 进入阶段 02 进厂三维测量验收'
            : '锁定互换性设计任务书 → 进入阶段 02 进厂三维测量'}
          <ArrowRight className="size-4" />
        </Button>
      </div>

      {/* High-Res Vector Lightbox for Engine / Bearing / Parametric Assembly Blueprint */}
      <EngineeringDrawingLightbox
        open={previewDoc !== null}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title ?? ''}
        caption={previewDoc?.caption}
        src={previewDoc?.src}
        customContent={
          previewDoc?.isBlueprint ? (
            <AssemblyBlueprintSvg evaluation={evaluation} />
          ) : undefined
        }
      />
    </aside>
  );
}
