'use client';

/**
 * Real-time Polar Roundness (RONt) & Unwrapped TIR Waveform Visualizer (Phase 2).
 *
 * Plots radial/bore deflections captured directly from the live 3D workpiece
 * rotation beneath the dial indicator stylus.
 */

import type {
  PolarAnalysisResult,
  PolarSamplePoint,
} from '@/core/metrology';

interface PolarRoundnessChartProps {
  readonly samples: readonly PolarSamplePoint[];
  readonly currentAngleRad: number;
  readonly analysis: PolarAnalysisResult;
}

export function PolarRoundnessChart({
  samples,
  currentAngleRad,
  analysis,
}: PolarRoundnessChartProps) {
  const size = 216;
  const cx = size / 2;
  const cy = size / 2;
  const baseRadius = 64;
  // Auto-scale radial magnification so both 5 μm healthy traces & 90 μm spall pits remain legible
  const maxAbsDevMm = Math.max(
    0.02,
    ...samples.map((s) => Math.abs(s.readingMm)),
  );
  const scalePxPerMm = 26 / maxAbsDevMm;

  // Sort samples cleanly by angle [0, 2*PI) to draw a coherent polar polyline
  const sorted = [...samples].sort((a, b) => a.angleRad - b.angleRad);
  const pointsAttr = sorted
    .map((pt) => {
      const r = Math.max(12, Math.min(96, baseRadius + pt.readingMm * scalePxPerMm));
      const x = cx + Math.cos(pt.angleRad) * r;
      const y = cy + Math.sin(pt.angleRad) * r;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const liveNeedleX = cx + Math.cos(currentAngleRad) * 92;
  const liveNeedleY = cy + Math.sin(currentAngleRad) * 92;

  return (
    <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-800">
          极坐标圆度 (RONt) & 径向跳动波形
        </span>
        <span className="font-mono text-[10px] text-sky-700">
          覆盖率 {(analysis.coverageRatio * 100).toFixed(0)}% ({samples.length} 点)
        </span>
      </div>

      <div className="flex items-center justify-center rounded-md bg-slate-950 p-2">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
          data-testid="polar-roundness-svg"
        >
          {/* Reference Concentric Rings */}
          <circle
            cx={cx}
            cy={cy}
            r={baseRadius - 26}
            fill="none"
            stroke="#334155"
            strokeDasharray="3 3"
            strokeWidth={1}
          />
          <circle
            cx={cx}
            cy={cy}
            r={baseRadius}
            fill="none"
            stroke="#64748b"
            strokeWidth={1.2}
          />
          <circle
            cx={cx}
            cy={cy}
            r={baseRadius + 26}
            fill="none"
            stroke="#334155"
            strokeDasharray="3 3"
            strokeWidth={1}
          />

          {/* Crosshair Axes */}
          <line x1={cx - 94} y1={cy} x2={cx + 94} y2={cy} stroke="#1e293b" strokeWidth={1} />
          <line x1={cx} y1={cy - 94} x2={cx} y2={cy + 94} stroke="#1e293b" strokeWidth={1} />

          {/* Angular Labels */}
          <text x={cx + 84} y={cy - 4} fill="#64748b" fontSize="9" fontFamily="monospace">
            0°
          </text>
          <text x={cx + 3} y={cy + 94} fill="#64748b" fontSize="9" fontFamily="monospace">
            90°
          </text>
          <text x={cx - 98} y={cy - 4} fill="#64748b" fontSize="9" fontFamily="monospace">
            180°
          </text>
          <text x={cx + 3} y={cy - 86} fill="#64748b" fontSize="9" fontFamily="monospace">
            270°
          </text>

          {/* Polar Trace */}
          {sorted.length >= 2 && (
            <polyline
              fill="none"
              stroke="#38bdf8"
              strokeWidth={1.8}
              points={pointsAttr}
            />
          )}

          {/* Highlight Sharp Negative Pit Spikes */}
          {sorted
            .filter((pt) => pt.readingMm <= -0.035)
            .map((pt, idx) => {
              const r = Math.max(12, Math.min(96, baseRadius + pt.readingMm * scalePxPerMm));
              return (
                <circle
                  key={idx}
                  cx={cx + Math.cos(pt.angleRad) * r}
                  cy={cy + Math.sin(pt.angleRad) * r}
                  r={2.4}
                  fill="#ef4444"
                />
              );
            })}

          {/* Live Probe Angle Sweep Arm */}
          <line
            x1={cx}
            y1={cy}
            x2={liveNeedleX}
            y2={liveNeedleY}
            stroke="#f59e0b"
            strokeWidth={1.2}
            strokeDasharray="2 2"
          />
        </svg>
      </div>

      {/* Live Harmonic & Runout Readouts */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] text-slate-700">
        <div>TIR 总跳动: {(analysis.tirMm * 1000).toFixed(1)} μm</div>
        <div>去偏心 RONt: {(analysis.estimatedFormRontMm * 1000).toFixed(1)} μm</div>
        <div>1阶偏心 C1: {analysis.harmonicsUm.c1EccentricityUm.toFixed(1)} μm</div>
        <div>3阶棱圆 C3: {analysis.harmonicsUm.c3TrilobeUm.toFixed(1)} μm</div>
      </div>

      <p
        className="rounded bg-slate-50 px-2 py-1.5 text-[11px] leading-snug text-slate-700"
        data-testid="polar-signature-summary"
      >
        {analysis.signatureSummaryZh}
      </p>
    </div>
  );
}
