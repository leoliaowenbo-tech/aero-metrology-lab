'use client';

/**
 * Phase D: Parametric GB/T & ISO Engineering Blueprints for Task 2
 * (航空轴承故障精密诊断 — Steps 0, 1, 2, 4).
 *
 * Replaces legacy static infographic SVGs with live-synced, GB/T 14689 framed
 * technical drawings matching the student's current fault, metric, tool, and RPM.
 */

import type { BearingFaultFrequencyResult, Task2FaultKind } from '@/core/metrology';

export interface Task2BlueprintSvgProps {
  readonly stepIndex: number; // 0, 1, 2, or 4
  readonly faultKind: Task2FaultKind;
  readonly metricKind: string;
  readonly toolKind: string;
  readonly rigFreq: BearingFaultFrequencyResult;
  readonly className?: string;
}

const FONT_ZH = "'PingFang SC','Microsoft YaHei',sans-serif";
const FONT_MONO = "'SF Mono','Menlo',monospace";

function Sheet({
  titleZh,
  drawingNo,
  stdZh,
  subtitleEn,
  children,
}: {
  titleZh: string;
  drawingNo: string;
  stdZh: string;
  subtitleEn: string;
  children: React.ReactNode;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 880 500"
      className="h-auto w-full bg-white"
      role="img"
      aria-label={titleZh}
      data-testid="task2-blueprint-svg"
    >
      <defs>
        <pattern id="t2-hatch" width="7" height="7" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#334155" strokeWidth="0.9" />
        </pattern>
        <marker id="t2-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#0f172a" />
        </marker>
        <marker id="t2-arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#dc2626" />
        </marker>
      </defs>

      <rect x="2" y="2" width="876" height="496" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
      <rect x="14" y="12" width="854" height="476" fill="none" stroke="#0f172a" strokeWidth="1.2" />

      <text x="26" y="34" fontSize="14.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
        {titleZh}
      </text>
      <text x="26" y="50" fontSize="10" fill="#475569" fontFamily={FONT_MONO}>
        {subtitleEn}
      </text>

      {children}

      {/* GB/T 10609.1 Bottom-Right Title Block */}
      <g transform="translate(558, 414)">
        <rect x="0" y="0" width="310" height="74" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.2" />
        <line x1="0" y1="25" x2="310" y2="25" stroke="#0f172a" strokeWidth="0.9" />
        <line x1="0" y1="50" x2="310" y2="50" stroke="#0f172a" strokeWidth="0.9" />
        <line x1="180" y1="0" x2="180" y2="74" stroke="#0f172a" strokeWidth="0.9" />
        <text x="8" y="17" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          {titleZh.slice(0, 15)}
        </text>
        <text x="188" y="17" fontSize="9.5" fontWeight="700" fill="#ea580c" fontFamily={FONT_MONO}>
          {drawingNo}
        </text>
        <text x="8" y="41" fontSize="9.5" fill="#334155" fontFamily={FONT_ZH}>
          试件：6205 / 6206 返修轴承
        </text>
        <text x="188" y="41" fontSize="9.5" fill="#334155" fontFamily={FONT_ZH}>
          任务二 · 精密诊断
        </text>
        <text x="8" y="66" fontSize="9" fill="#475569" fontFamily={FONT_MONO}>
          {stdZh}
        </text>
        <text x="188" y="66" fontSize="9" fill="#475569" fontFamily={FONT_ZH}>
          单位: mm / μm / Hz
        </text>
      </g>
    </svg>
  );
}

/* STEP 0: ISO 15243 Bearing Failure Atlas */
function Step0FaultBlueprint({ faultKind }: { faultKind: Task2FaultKind }) {
  const titleMap: Record<Task2FaultKind, string> = {
    pitting: 'ISO 15243 滚动轴承滚道接触疲劳剥落（Spalling）剖面图谱',
    wear: 'ISO 15243 滚动轴承内孔微动蠕动磨损（Fretting Wear）剖面图谱',
    misalignment: 'ISO 15243 薄壁套圈三爪过紧三棱圆与偏斜变形图谱',
  };

  return (
    <Sheet
      titleZh={titleMap[faultKind]}
      drawingNo={`DIAG-01-${faultKind.toUpperCase()}`}
      stdZh="ISO 15243:2017 / GB/T 24611"
      subtitleEn={`ACTIVE FAULT HYPOTHESIS: ${faultKind} | 3,200 h Service Aero Main Bearing`}
    >
      {/* Left: Magnified Raceway / Bore Section */}
      <g transform="translate(50, 96)">
        <rect x="0" y="0" width="465" height="310" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="16" y="24" fontSize="11.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          局部失效微观剖面示意图（放大 50×）
        </text>

        {faultKind === 'pitting' && (
          <g transform="translate(36, 74)">
            {/* Raceway steel substrate with steep spalling crater */}
            <path
              d="M 0 110 L 145 110 L 160 156 L 235 156 L 250 110 L 390 110 L 390 200 L 0 200 Z"
              fill="url(#t2-hatch)"
              stroke="#0f172a"
              strokeWidth="1.7"
            />
            {/* Subsurface fatigue crack propagation */}
            <polyline points="160,156 142,174 118,178" fill="none" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="4 2" />
            <polyline points="235,156 262,172 288,176" fill="none" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="4 2" />
            {/* Rolling ball passing over crater */}
            <circle cx="198" cy="48" r="56" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
            <line x1="198" y1="104" x2="198" y2="152" stroke="#dc2626" strokeWidth="2.2" markerEnd="url(#t2-arr-red)" />
            <text x="208" y="138" fontSize="10.5" fontWeight="700" fill="#dc2626" fontFamily={FONT_MONO}>
              Δh ≈ 45 μm (剥落深坑)
            </text>
            <text x="115" y="192" fontSize="10" fontWeight="700" fill="#dc2626" fontFamily={FONT_ZH}>
              次表面赫兹最大剪应力裂纹源
            </text>
          </g>
        )}

        {faultKind === 'wear' && (
          <g transform="translate(36, 74)">
            <rect x="0" y="96" width="390" height="96" fill="url(#t2-hatch)" stroke="#0f172a" strokeWidth="1.6" />
            {/* Abrasive / Fretting oxide wavy wear band */}
            <path
              d="M 0 96 Q 35 110, 70 100 T 140 104 T 210 108 T 280 102 T 350 106 L 390 96"
              fill="#fed7aa"
              stroke="#c2410c"
              strokeWidth="1.8"
            />
            <line x1="0" y1="86" x2="390" y2="86" stroke="#0369a1" strokeWidth="1.1" strokeDasharray="6 3" />
            <text x="12" y="78" fontSize="10" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
              原始公称基准面 Ø30.000
            </text>
            <text x="95" y="136" fontSize="11" fontWeight="700" fill="#c2410c" fontFamily={FONT_ZH}>
              红褐色 Fe₂O₃ 微动氧化磨痕 + 配合间隙扩大
            </text>
          </g>
        )}

        {faultKind === 'misalignment' && (
          <g transform="translate(230, 170)">
            <circle cx="0" cy="0" r="88" fill="none" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="6 3" />
            {/* 3-Lobe Trilobe Exaggerated Contour */}
            <path
              d="M 96 0 C 96 36, 52 72, 16 82 C -26 94, -76 92, -84 54 C -92 18, -76 -18, -84 -54 C -76 -92, -26 -94, 16 -82 C 52 -72, 96 -36, 96 0 Z"
              fill="#fef3c7"
              stroke="#d97706"
              strokeWidth="2"
            />
            {[0, 120, 240].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={Math.cos(rad) * 116}
                  y1={Math.sin(rad) * 116}
                  x2={Math.cos(rad) * 94}
                  y2={Math.sin(rad) * 94}
                  stroke="#dc2626"
                  strokeWidth="2.2"
                  markerEnd="url(#t2-arr-red)"
                />
              );
            })}
            <text x="-76" y="6" fontSize="11" fontWeight="700" fill="#b45309" fontFamily={FONT_ZH}>
              三阶棱圆变形 (C3 谐波主导)
            </text>
          </g>
        )}
      </g>

      {/* Right: ISO 15243 Diagnosis Rubric */}
      <g transform="translate(534, 96)">
        <rect x="0" y="0" width="320" height="302" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="14" y="24" fontSize="11.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          ISO 15243 失效特征判据与检定建议
        </text>
        <line x1="12" y1="34" x2="308" y2="34" stroke="#cbd5e1" strokeWidth="1" />
        {[
          ['典型视觉形貌', faultKind === 'pitting' ? '边缘陡峭剥落坑、金属片状脱落' : faultKind === 'wear' ? '表面发暗、周向磨痕、氧化粉末' : '120°周期压痕或滚道斜向偏磨'],
          ['几何量异常特征', faultKind === 'pitting' ? '极坐标圆度图孤立负向尖峰脉冲' : faultKind === 'wear' ? '两点直径 Δdmp 均匀超差' : 'DFT 三阶谐波 C3 显著抬升'],
          ['振动频谱特征', faultKind === 'pitting' ? 'BPFO/BPFI 及其倍频冲击谱线' : faultKind === 'wear' ? '宽频随机噪声底抬升' : '1×/2×/3× 转频谐波显著'],
          ['首选验证量具', faultKind === 'pitting' ? '0.01 mm 百分表 + 回转分度台' : faultKind === 'wear' ? '0.01 mm 外径千分尺 / 粗糙度仪' : '0.01 mm 百分表整周谐波分解'],
        ].map(([k, v], i) => (
          <g key={k} transform={`translate(14, ${62 + i * 58})`}>
            <text x="0" y="0" fontSize="10" fontWeight="700" fill="#ea580c" fontFamily={FONT_ZH}>
              {k}
            </text>
            <text x="0" y="20" fontSize="10.5" fill="#0f172a" fontFamily={FONT_ZH}>
              {v}
            </text>
          </g>
        ))}
      </g>
    </Sheet>
  );
}

/* STEP 1: Metrology Indicator Blueprint (RONt / Ra / Δdmp) */
function Step1MetricBlueprint({ metricKind }: { metricKind: string }) {
  return (
    <Sheet
      titleZh="轴承几何公差（RONt）与表面粗糙度（Ra/Rz）评定标准图"
      drawingNo={`DIAG-02-${metricKind.toUpperCase()}`}
      stdZh="GB/T 307.3 / 10610 / 24632"
      subtitleEn={`ACTIVE METRIC TARGET: ${metricKind} | Polar LSC Roundness vs Gaussian λc Cutoff`}
    >
      {/* Left: Polar Roundness LSC Diagram */}
      <g transform="translate(220, 248)">
        <circle cx="0" cy="0" r="118" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
        <circle cx="0" cy="0" r="96" fill="none" stroke="#0369a1" strokeWidth="1.2" strokeDasharray="6 3" />
        <circle cx="0" cy="0" r="78" fill="none" stroke="#10b981" strokeWidth="1.2" strokeDasharray="4 3" />
        {/* Measured Polar Profile with Localized Spall Spike at 270 deg */}
        <path
          d="M 88 0 A 88 88 0 0 1 10 87 L 0 42 L -10 87 A 88 88 0 1 1 88 0 Z"
          fill="none"
          stroke="#dc2626"
          strokeWidth="2.2"
        />
        <line x1="-130" y1="0" x2="130" y2="0" stroke="#cbd5e1" strokeWidth="0.9" />
        <line x1="0" y1="-130" x2="0" y2="130" stroke="#cbd5e1" strokeWidth="0.9" />
        <text x="-72" y="146" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          最小二乘圆 (LSC) 极坐标圆度评定
        </text>
        <text x="16" y="64" fontSize="10" fontWeight="700" fill="#dc2626" fontFamily={FONT_MONO}>
          局部剥落脉冲 (RONt↑)
        </text>
      </g>

      {/* Right: Roughness Profile & GB/T 10610 Cutoff Table */}
      <g transform="translate(425, 88)">
        <rect x="0" y="0" width="424" height="306" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="16" y="24" fontSize="11.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          GB/T 10610 表面粗糙度 Ra / Rz 滤波取样规范
        </text>
        {/* Micro-roughness profile waveform */}
        <g transform="translate(20, 48)">
          <rect x="0" y="0" width="384" height="84" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <line x1="0" y1="42" x2="384" y2="42" stroke="#0369a1" strokeWidth="1" strokeDasharray="6 3" />
          <polyline
            points="0,42 16,28 30,54 46,32 62,56 78,24 94,48 110,30 128,58 144,26 160,52 178,20 194,64 212,28 228,50 244,32 260,54 276,26 294,48 312,30 330,54 348,28 366,46 384,42"
            fill="none"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <text x="8" y="16" fontSize="9.5" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
            中线 m (Ra = 1/lr ∫|z(x)|dx) | 取样长度 lr = λc = 0.8 mm
          </text>
        </g>

        {[
          ['尺寸精度 (Δdmp)', '两点正交直径偏差，判定配合是否超差'],
          ['圆度与跳动 (RONt/TIR)', '剔除 1 阶偏心 C1，分离剥落脉冲与 C3 棱圆'],
          ['表面粗糙度 (Ra/Rz)', '航发滚道要求 Ra ≤ 0.2~0.8 μm，取 λc = 0.8 mm'],
          ['当前选中检测目标', metricKind],
        ].map(([k, v], i) => (
          <g key={k} transform={`translate(20, ${162 + i * 34})`}>
            <text x="0" y="0" fontSize="10" fontWeight="700" fill="#0369a1" fontFamily={FONT_ZH}>
              {k}
            </text>
            <text x="138" y="0" fontSize="10" fill="#0f172a" fontFamily={FONT_ZH}>
              {v}
            </text>
          </g>
        ))}
      </g>
    </Sheet>
  );
}

/* STEP 2: GB/T 3177 Metrology Instrument Capability Chart */
function Step2ToolBlueprint({ toolKind }: { toolKind: string }) {
  const tools = [
    { id: 'dial_indicator_001', name: '0.01 mm 机械式百分表 + 三爪分度台', mpe: 5, verdict: '合格 (圆度/跳动首选)' },
    { id: 'outside_micrometer_001', name: '0.01 mm 外径千分尺 + 25 mm 校对杆', mpe: 4, verdict: '合格 (IT6 轴颈尺寸首选)' },
    { id: 'roughness_profilometer', name: '金刚石触针式表面粗糙度轮廓仪', mpe: 0.5, verdict: '合格 (Ra/Rz 亚微米评定)' },
    { id: 'limit_gauge', name: 'GB/T 1957 光滑极限塞规/卡规', mpe: 2, verdict: '合格 (泰勒原则批量检验)' },
    { id: 'vernier_caliper_002', name: '0.02 mm 游标卡尺 (自由试错对照)', mpe: 20, verdict: '超限预警 (MPE > IT6 13μm!)' },
  ];

  return (
    <Sheet
      titleZh="GB/T 3177 光滑工件计量器具选型与不确定度校核图"
      drawingNo="DIAG-03-GBT3177"
      stdZh="GB/T 3177-2009 / JJG 34"
      subtitleEn={`ACTIVE INSTRUMENT: ${toolKind} | Target Tolerance IT6 (Ø30 k6) = 13 μm | 1/3 Rule Limit = 4.3 μm`}
    >
      <g transform="translate(46, 86)">
        <rect x="0" y="0" width="790" height="306" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="18" y="28" fontSize="12" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          量具最大允许误差 (MPE) 与 Ø30 k6 公差带 (T = 13 μm) 对比柱状图
        </text>
        {/* 1/3 Rule Threshold Line (4.3 um -> x = 310 + 4.3 * 11 = 357) */}
        <line x1="357" y1="48" x2="357" y2="288" stroke="#15803d" strokeWidth="1.5" strokeDasharray="6 3" />
        <text x="351" y="60" textAnchor="end" fontSize="9.5" fontWeight="700" fill="#15803d" fontFamily={FONT_MONO}>
          1/3原则上限 (4.3μm)
        </text>
        {/* IT6 Full Tolerance Line (13 um -> x = 310 + 13 * 11 = 453) */}
        <line x1="453" y1="48" x2="453" y2="288" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="6 3" />
        <text x="459" y="60" fontSize="9.5" fontWeight="700" fill="#dc2626" fontFamily={FONT_MONO}>
          IT6 公差带 (13 μm)
        </text>

        {tools.map((t, i) => {
          const y = 84 + i * 42;
          const isSelected = t.id === toolKind;
          const barW = Math.min(220, Math.max(8, t.mpe * 11));
          const isBad = t.mpe > 10;
          return (
            <g key={t.id} transform={`translate(18, ${y})`}>
              {isSelected && (
                <rect x="-8" y="-12" width="768" height="34" rx="4" fill="#fff7ed" stroke="#ea580c" strokeWidth="1.3" />
              )}
              <text x="0" y="9" fontSize="10.5" fontWeight={isSelected ? '700' : '500'} fill="#0f172a" fontFamily={FONT_ZH}>
                {isSelected ? '▶ ' : ''}{t.name}
              </text>
              <rect
                x="292"
                y="-4"
                width={barW}
                height="18"
                rx="3"
                fill={isBad ? '#ef4444' : '#0284c7'}
              />
              <text x={300 + barW} y="9" fontSize="10" fontWeight="700" fill={isBad ? '#dc2626' : '#0f172a'} fontFamily={FONT_MONO}>
                ±{t.mpe} μm · {t.verdict}
              </text>
            </g>
          );
        })}
      </g>
    </Sheet>
  );
}

/* STEP 4: Bearing Fault Test Rig Schematic & Characteristic Frequency Blueprint */
function Step4TestRigBlueprint({ rigFreq }: { rigFreq: BearingFaultFrequencyResult }) {
  return (
    <Sheet
      titleZh="6205 轴承故障模拟试验台系统原理与特征频率计算图"
      drawingNo="DIAG-05-RIG6205"
      stdZh="ISO 10816 / GB/T 29531-2013"
      subtitleEn={`LIVE VFD SPEED: ${rigFreq.rpm} rpm (fr = ${rigFreq.shaftFreqHz} Hz) | BPFO = ${rigFreq.bpfoHz.toFixed(1)} Hz | BPFI = ${rigFreq.bpfiHz.toFixed(1)} Hz`}
    >
      {/* Top: Mechanical Schematic of Test Rig */}
      <g transform="translate(36, 78)">
        <rect x="0" y="0" width="808" height="148" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="34" y1="82" x2="540" y2="82" stroke="#dc2626" strokeWidth="1" strokeDasharray="16 4 2 4" />
        {/* VFD Motor */}
        <rect x="44" y="42" width="110" height="80" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
        <text x="64" y="86" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          三相变频电机
        </text>
        {/* Flexible Coupling */}
        <rect x="174" y="64" width="38" height="36" fill="#fef3c7" stroke="#b45309" strokeWidth="1.4" />
        <text x="164" y="122" fontSize="9.5" fill="#475569" fontFamily={FONT_ZH}>
          弹性联轴器
        </text>
        {/* Flywheel */}
        <rect x="242" y="34" width="22" height="96" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
        {/* Shaft */}
        <rect x="154" y="74" width="310" height="16" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.4" />
        {/* Test Bearing Pedestal + IEPE Sensor */}
        <rect x="330" y="40" width="68" height="84" fill="url(#t2-hatch)" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="352" y="18" width="24" height="22" fill="#facc15" stroke="#b45309" strokeWidth="1.4" />
        <text x="308" y="14" fontSize="9.5" fontWeight="700" fill="#dc2626" fontFamily={FONT_ZH}>
          IEPE 压电加速度传感器
        </text>
        {/* BNC Cable to DAQ & VFD */}
        <polyline points="376,26 575,26 575,78" fill="none" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="524" y="78" width="102" height="48" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
        <text x="538" y="106" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          BNC 数采仪
        </text>
        <rect x="656" y="36" width="122" height="90" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.5" />
        <text x="676" y="74" fontSize="11" fontWeight="700" fill="#1e3a8a" fontFamily={FONT_ZH}>
          VFD 调速柜
        </text>
        <text x="678" y="96" fontSize="11" fontWeight="700" fill="#ea580c" fontFamily={FONT_MONO}>
          {rigFreq.rpm} rpm
        </text>
      </g>

      {/* Bottom-Left: Exact 6205 Characteristic Frequency Equations */}
      <g transform="translate(36, 240)">
        <rect x="0" y="0" width="500" height="224" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="14" y="24" fontSize="11.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          6205 轴承（Z=9, d=7.938, D=39.04, α=0°）特征频率实时解算
        </text>
        <line x1="12" y1="34" x2="488" y2="34" stroke="#cbd5e1" strokeWidth="1" />
        {[
          ['轴转频 fr = n / 60', `${rigFreq.shaftFreqHz.toFixed(1)} Hz`],
          ['保持架 FTF = ½ fr (1 - d/D cosα)', `${rigFreq.ftfHz.toFixed(1)} Hz`],
          ['外圈故障 BPFO = ½ Z fr (1 - d/D cosα)  ← 主故障', `${rigFreq.bpfoHz.toFixed(1)} Hz`],
          ['内圈故障 BPFI = ½ Z fr (1 + d/D cosα)', `${rigFreq.bpfiHz.toFixed(1)} Hz`],
          ['滚动体 2×BSF = (D/d) fr [1 - (d/D cosα)²]', `${rigFreq.twoBsfHz.toFixed(1)} Hz`],
        ].map(([eq, val], i) => (
          <g key={eq} transform={`translate(14, ${64 + i * 34})`}>
            <text x="0" y="0" fontSize="10.5" fontWeight={i === 2 ? '700' : '500'} fill={i === 2 ? '#ea580c' : '#334155'} fontFamily={FONT_MONO}>
              {eq}
            </text>
            <text x="412" y="0" fontSize="11" fontWeight="700" fill={i === 2 ? '#dc2626' : '#0f172a'} fontFamily={FONT_MONO}>
              {val}
            </text>
          </g>
        ))}
      </g>
    </Sheet>
  );
}

export function Task2BlueprintSvg({
  stepIndex,
  faultKind,
  metricKind,
  toolKind,
  rigFreq,
  className = 'w-full h-auto',
}: Task2BlueprintSvgProps) {
  return (
    <div className={className}>
      {stepIndex === 0 && <Step0FaultBlueprint faultKind={faultKind} />}
      {stepIndex === 1 && <Step1MetricBlueprint metricKind={metricKind} />}
      {stepIndex === 2 && <Step2ToolBlueprint toolKind={toolKind} />}
      {stepIndex === 4 && <Step4TestRigBlueprint rigFreq={rigFreq} />}
    </div>
  );
}
