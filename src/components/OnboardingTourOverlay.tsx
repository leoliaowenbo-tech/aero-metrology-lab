'use client';

import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Compass,
  FileCheck2,
  MousePointerClick,
  Play,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface TourStep {
  readonly id: string;
  readonly targetTestId: string;
  readonly titleZh: string;
  readonly descriptionZh: string;
  readonly arrowDirection: 'up' | 'left' | 'right' | 'up-right';
  readonly badgeZh: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'step-stepper',
    targetTestId: 'guided-mission-header',
    titleZh: '① 顶部四阶段实训主线导航',
    descriptionZh:
      '系统按真实航空制造流程分为「01 选型设计 → 02 进厂验收 → 03 故障溯源 → 04 成果报告」四步。可随时查看各阶段得分与完成度，右上角也可一键切换「自由探究沙盒」。',
    arrowDirection: 'up',
    badgeZh: '导览 1 / 4',
  },
  {
    id: 'step-canvas',
    targetTestId: 'workbench-3d-viewport',
    titleZh: '② 左侧沉浸式 3D 虚仿实验台',
    descriptionZh:
      '这里是 00 级花岗岩 3D 精密工作台：支持左键旋转、右键平移、滚轮缩放。Stage 1 可用 BVH 探针在 3D 模型表面两点测距；Stage 2–3 可实时观察千分尺微分筒、百分表表盘与故障轴承剥落脉冲。',
    arrowDirection: 'left',
    badgeZh: '导览 2 / 4',
  },
  {
    id: 'step-unified-panel',
    targetTestId: 'unified-right-panel',
    titleZh: '③ 右侧一体化任务与操作控制台',
    descriptionZh:
      '所有工单任务、零件装夹、量具校准、读数判研与故障诊断已全部整合至本侧栏！从上到下依次操作即可，无需左右来回找按钮，完全符合工程实操直觉。',
    arrowDirection: 'right',
    badgeZh: '导览 3 / 4',
  },
  {
    id: 'step-deliverable',
    targetTestId: 'nav-stage4_deliverable',
    titleZh: '④ 自动沉淀《实训成果报告书》',
    descriptionZh:
      '完成前三个阶段后点击此处，即可自动汇总总装图纸、三维测量台账、极坐标圆度谱与百人级加权评分，支持一键导出 Markdown 报告与打印/另存 PDF 归档。',
    arrowDirection: 'up-right',
    badgeZh: '导览 4 / 4',
  },
];

export interface OnboardingTourOverlayProps {
  readonly openWelcome: boolean;
  readonly tourActive: boolean;
  readonly onStartTour: () => void;
  readonly onSkipAll: () => void;
  readonly onFinishTour: () => void;
}

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function OnboardingTourOverlay({
  openWelcome,
  tourActive,
  onStartTour,
  onSkipAll,
  onFinishTour,
}: OnboardingTourOverlayProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<HighlightRect | null>(null);

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];

  useEffect(() => {
    if (!tourActive) return;

    const updateRect = () => {
      const el = document.querySelector(
        `[data-testid="${currentStep.targetTestId}"]`,
      );
      if (el) {
        const r = el.getBoundingClientRect();
        setTargetRect({
          top: Math.max(4, r.top),
          left: Math.max(4, r.left),
          width: Math.max(40, r.width),
          height: Math.max(32, r.height),
        });
      } else {
        setTargetRect(null);
      }
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    return () => window.removeEventListener('resize', updateRect);
  }, [tourActive, currentStep.targetTestId]);

  if (!openWelcome && !tourActive) return null;

  // 1. Independent Welcome Modal
  if (openWelcome && !tourActive) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        data-testid="onboarding-welcome-modal"
      >
        <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 px-6 py-5 text-white">
            <div className="flex items-center justify-between">
              <Badge className="bg-sky-500/20 text-sky-300 hover:bg-sky-500/20">
                <Compass className="mr-1 size-3.5" />
                《互换性与测量技术》虚拟仿真实训系统
              </Badge>
              <button
                type="button"
                onClick={onSkipAll}
                className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="关闭导览"
              >
                <X className="size-4" />
              </button>
            </div>
            <h2 className="mt-3 text-xl font-bold tracking-tight">
              欢迎进入航空发动机主轴支承选型与精密测量故障诊断实训台
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              本系统面向《互换性与测量技术》课程实训，围绕“选型设计 → 进厂验收 → 故障溯源 → 报告输出”工程闭环展开。支持自由试错探究，所有错误操作的物理后果均会被真实记录并纳入诊断反馈。
            </p>
          </div>

          {/* 4-Stage Overview Cards */}
          <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-950">
                <span className="flex size-5 items-center justify-center rounded-full bg-sky-600 text-[10px] text-white">
                  1
                </span>
                阶段 01：航空主轴选型与公差设计
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                选定涡扇/涡喷工况、滚动轴承构型与精度等级、齿轮/花键及 `k6/H7` 配合公差带，实时预览 3D 零件与装配总图。
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                <span className="flex size-5 items-center justify-center rounded-full bg-emerald-600 text-[10px] text-white">
                  2
                </span>
                阶段 02：进厂零件三维测量验收
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                依次完成轴颈外径（千分尺）、座孔极限量规（通止塞规）与表面粗糙度（触针轮廓仪）三项验收工单，拦截超差件。
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                <span className="flex size-5 items-center justify-center rounded-full bg-amber-600 text-[10px] text-white">
                  3
                </span>
                阶段 03：服役轴承三维故障溯源
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                利用三爪精密回转台与百分表完成 360° 极坐标扫查，分离偏心、棱圆与疲劳剥落脉冲，并重设计修复公差。
              </p>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                <span className="flex size-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] text-white">
                  4
                </span>
                阶段 04：自动生成实训成果报告书
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                汇总加权成绩、装配图、三维台账与圆度波形谱，一键导出 Markdown 或打印为 PDF 实验成果报告。
              </p>
            </div>
          </div>

          {/* Footer CTAs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-slate-50 px-6 py-4">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <MousePointerClick className="size-3.5 text-sky-600" />
              建议首次进入先花 20 秒过一遍箭头功能导览
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                data-testid="btn-skip-tour"
                onClick={onSkipAll}
              >
                跳过导览，直接开始实训
              </Button>
              <Button
                size="sm"
                className="gap-1.5 bg-sky-600 text-xs text-white hover:bg-sky-700"
                data-testid="btn-start-tour"
                onClick={() => {
                  setStepIndex(0);
                  onStartTour();
                }}
              >
                <Play className="size-3.5" />
                开启交互箭头指引（共 4 步）
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Interactive Spotlight + Directional Arrow Walkthrough
  // Compute clean popover coordinates near targetRect without clipping off-screen
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const cardW = 380;

  let cardTop = Math.round(vh * 0.28);
  let cardLeft = Math.round((vw - cardW) / 2);

  if (targetRect) {
    if (currentStep.arrowDirection === 'up') {
      cardTop = Math.min(vh - 230, targetRect.top + targetRect.height + 24);
      cardLeft = Math.max(20, Math.min(vw - cardW - 20, targetRect.left + 20));
    } else if (currentStep.arrowDirection === 'up-right') {
      cardTop = Math.min(vh - 230, targetRect.top + targetRect.height + 24);
      cardLeft = Math.max(
        20,
        Math.min(vw - cardW - 20, targetRect.left + targetRect.width / 2 - cardW / 2),
      );
    } else if (currentStep.arrowDirection === 'left') {
      cardTop = Math.max(110, Math.min(vh - 250, targetRect.top + 80));
      cardLeft = Math.max(
        24,
        Math.min(vw - cardW - 24, targetRect.left + targetRect.width * 0.5 - cardW / 2),
      );
    } else if (currentStep.arrowDirection === 'right') {
      cardTop = Math.max(110, Math.min(vh - 250, targetRect.top + 80));
      cardLeft = Math.max(20, targetRect.left - cardW - 28);
    }
  }

  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto"
      data-testid="guided-tour-overlay"
    >
      {/* Dimmed backdrop */}
      <div className="absolute inset-0 bg-slate-950/55 transition-opacity" />

      {/* Highlighted Target Ring */}
      {targetRect && (
        <div
          className="pointer-events-none absolute rounded-xl border-2 border-amber-400 bg-sky-400/10 shadow-[0_0_0_9999px_rgba(2,6,23,0.18)] ring-4 ring-amber-400/35 transition-all duration-300"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
          }}
        />
      )}

      {/* Floating Tour Guide Card with Directional SVG Arrow */}
      <div
        className="absolute z-10 w-[380px] rounded-2xl border border-amber-300 bg-white p-4 shadow-2xl transition-all duration-300"
        style={{ top: cardTop, left: cardLeft }}
        data-testid="guided-tour-card"
      >
        {/* Directional Pointer Badge */}
        {currentStep.arrowDirection === 'up' ||
        currentStep.arrowDirection === 'up-right' ? (
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-amber-600">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 19V5M12 5L6 11M12 5L18 11"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>请看上方高亮区域</span>
          </div>
        ) : currentStep.arrowDirection === 'right' ? (
          <div className="mb-2 flex items-center justify-end gap-1.5 text-[11px] font-bold text-amber-600">
            <span>请看右侧一体化控制台</span>
            <svg width="22" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 12H20M20 12L14 6M20 12L14 18"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ) : (
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-amber-600">
            <SlidersHorizontal className="size-3.5" />
            <span>下方/背景即为 3D 虚仿实验视窗</span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <Badge className="bg-amber-500 text-slate-950 hover:bg-amber-500">
            <Sparkles className="mr-1 size-3" />
            {currentStep.badgeZh}
          </Badge>
          <button
            type="button"
            onClick={onSkipAll}
            className="text-[11px] text-slate-400 hover:text-slate-700"
          >
            跳过导览
          </button>
        </div>

        <h3 className="mt-2 text-sm font-bold text-slate-900">
          {currentStep.titleZh}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          {currentStep.descriptionZh}
        </p>

        <div className="mt-4 flex items-center justify-between border-t pt-3">
          <div className="flex gap-1">
            {TOUR_STEPS.map((s, idx) => (
              <span
                key={s.id}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex ? 'w-5 bg-sky-600' : 'w-1.5 bg-slate-300'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              >
                上一步
              </Button>
            )}
            {!isLast ? (
              <Button
                size="sm"
                className="h-7 gap-1 bg-sky-600 text-xs text-white hover:bg-sky-700"
                data-testid="btn-tour-next"
                onClick={() =>
                  setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
                }
              >
                下一步
                <ArrowRight className="size-3.5" />
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-7 gap-1 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                data-testid="btn-tour-finish"
                onClick={onFinishTour}
              >
                <FileCheck2 className="size-3.5" />
                完成导览，正式开始实训
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
