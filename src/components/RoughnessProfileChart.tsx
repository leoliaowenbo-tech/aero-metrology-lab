'use client';

/**
 * Interactive Stylus Surface Roughness Profile Visualizer (GB/T 1031 & GB/T 10610).
 *
 * Plots filtered micro-topography z(x) over evaluation length ln = 5 * lr,
 * lets the student pick cutoff filter λc (0.25 / 0.8 / 2.5 mm), and displays Ra, Rz, Rmax.
 */

import type { RoughnessCutoffMm, RoughnessTraceResult } from '@/core/metrology';
import { Button } from '@/components/ui/button';

interface RoughnessProfileChartProps {
  readonly trace: RoughnessTraceResult;
  readonly isExamMode: boolean;
  readonly onSelectCutoff: (cutoff: RoughnessCutoffMm) => void;
}

export function RoughnessProfileChart({
  trace,
  isExamMode,
  onSelectCutoff,
}: RoughnessProfileChartProps) {
  const w = 310;
  const h = 116;
  const padX = 10;
  const padY = 14;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;

  const maxAbsZ = Math.max(1.5, ...trace.profile.map((p) => Math.abs(p.zUm)));
  const polyPoints = trace.profile
    .map((pt, idx) => {
      const x = padX + (idx / Math.max(1, trace.profile.length - 1)) * plotW;
      const y = padY + plotH * 0.5 - (pt.zUm / maxAbsZ) * (plotH * 0.44);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"
      data-testid="roughness-profile-card"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-800">
          触针轮廓曲线 z(x) · 评定长度 ln={trace.evaluationLengthMm} mm
        </span>
      </div>

      {/* Cutoff Wavelength Filter Selector (GB/T 10610) */}
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] text-slate-600">取样长度 λc:</span>
        <div className="flex gap-1">
          {([0.25, 0.8, 2.5] as const).map((lc) => (
            <Button
              key={lc}
              size="sm"
              variant={trace.cutoffMm === lc ? 'default' : 'outline'}
              className="h-6 px-2 font-mono text-[10px]"
              onClick={() => onSelectCutoff(lc)}
              data-testid={`cutoff-${lc}`}
            >
              {lc} mm
            </Button>
          ))}
        </div>
      </div>

      {/* Oscilloscope Trace */}
      <div className="rounded bg-slate-950 p-1.5">
        <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
          {/* 5 Sampling Length Sub-Divisions (lr) */}
          {[1, 2, 3, 4].map((seg) => {
            const x = padX + (seg / 5) * plotW;
            return (
              <line
                key={seg}
                x1={x}
                y1={padY}
                x2={x}
                y2={h - padY}
                stroke="#1e293b"
                strokeDasharray="2 2"
                strokeWidth={1}
              />
            );
          })}
          {/* Center Mean Line z = 0 */}
          <line
            x1={padX}
            y1={h / 2}
            x2={w - padX}
            y2={h / 2}
            stroke="#475569"
            strokeWidth={1}
          />
          {/* Filtered Roughness Waveform */}
          <polyline
            fill="none"
            stroke="#38bdf8"
            strokeWidth={1.5}
            points={polyPoints}
          />
        </svg>
      </div>

      {/* Ra / Rz / Rmax Parameters */}
      <div className="grid grid-cols-3 gap-1.5 rounded bg-slate-50 p-2 font-mono text-[11px]">
        <div>
          <span className="text-slate-500">Ra: </span>
          <span className="font-bold text-sky-700" data-testid="roughness-ra-value">
            {trace.raUm.toFixed(2)} μm
          </span>
        </div>
        <div>
          <span className="text-slate-500">Rz: </span>
          <span className="font-semibold text-slate-800">{trace.rzUm.toFixed(2)} μm</span>
        </div>
        <div>
          <span className="text-slate-500">Rmax: </span>
          <span className="font-semibold text-slate-800">{trace.rmaxUm.toFixed(2)} μm</span>
        </div>
      </div>

      {!isExamMode && (
        <p
          className={`rounded px-2 py-1.5 text-[11px] leading-snug ${
            trace.isCutoffCorrect
              ? 'bg-emerald-50 text-emerald-900'
              : 'bg-amber-50 text-amber-900'
          }`}
          data-testid="roughness-cutoff-feedback"
        >
          {trace.summaryZh}
        </p>
      )}
    </div>
  );
}
