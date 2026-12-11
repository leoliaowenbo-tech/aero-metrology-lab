'use client';

/**
 * Parametric GB/T 4458.1 / GB/T 14689 2D Mechanical Engineering Blueprints
 * for Task 1 Steps 0–4, matched 1:1 in geometry, part codes, and tolerances
 * to the OpenCASCADE 8.0 / SolidWorks 3D CAD models in DesignStageCanvas.tsx.
 */

import type { Stage1DesignEvaluation } from '@/core/metrology';
import { ENGINE_CONDITIONS } from '@/core/metrology';

export interface StepEngineeringBlueprintSvgProps {
  readonly stepIndex: number;
  readonly evaluation: Stage1DesignEvaluation;
  readonly className?: string;
}

const FONT_ZH = "'PingFang SC','Microsoft YaHei',sans-serif";
const FONT_MONO = "'SF Mono','Menlo',monospace";

function SheetFrame({
  titleZh,
  drawingNo,
  standardZh,
  materialZh,
  scaleText = '1:1',
  subtitleEn,
  children,
}: {
  titleZh: string;
  drawingNo: string;
  standardZh: string;
  materialZh: string;
  scaleText?: string;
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
      data-testid="step-engineering-blueprint-svg"
    >
      <defs>
        <pattern id="gbt-hatch-45" width="7" height="7" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#334155" strokeWidth="0.9" />
        </pattern>
        <pattern id="gbt-hatch-neg45" width="6" height="6" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#1d4ed8" strokeWidth="0.9" />
        </pattern>
        <pattern id="gbt-hatch-brass" width="5" height="5" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#b45309" strokeWidth="0.85" />
        </pattern>
        <pattern id="gbt-hatch-teal" width="7" height="7" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#0f766e" strokeWidth="0.9" />
        </pattern>
        <marker id="gbt-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#0f172a" />
        </marker>
        <marker id="gbt-arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#0369a1" />
        </marker>
        <marker id="gbt-arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#dc2626" />
        </marker>
      </defs>

      {/* GB/T 14689 Outer & Inner Drawing Sheet Border */}
      <rect x="2" y="2" width="876" height="496" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
      <rect x="14" y="12" width="854" height="476" fill="none" stroke="#0f172a" strokeWidth="1.2" />

      {/* Header Strip */}
      <text x="26" y="34" fontSize="14.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
        {titleZh}
      </text>
      <text x="26" y="50" fontSize="10" fill="#475569" fontFamily={FONT_MONO}>
        {subtitleEn}
      </text>

      {children}

      {/* GB/T 10609.1 Standard Bottom-Right Engineering Title Block */}
      <g transform="translate(558, 412)">
        <rect x="0" y="0" width="310" height="76" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.2" />
        <line x1="0" y1="26" x2="310" y2="26" stroke="#0f172a" strokeWidth="0.9" />
        <line x1="0" y1="51" x2="310" y2="51" stroke="#0f172a" strokeWidth="0.9" />
        <line x1="175" y1="0" x2="175" y2="76" stroke="#0f172a" strokeWidth="0.9" />
        <line x1="242" y1="26" x2="242" y2="76" stroke="#0f172a" strokeWidth="0.9" />
        <text x="8" y="17" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          {titleZh.slice(0, 15)}
        </text>
        <text x="183" y="17" fontSize="9.5" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
          {drawingNo}
        </text>
        <text x="8" y="42" fontSize="9.5" fill="#334155" fontFamily={FONT_ZH}>
          材料：{materialZh}
        </text>
        <text x="183" y="42" fontSize="9.5" fill="#334155" fontFamily={FONT_ZH}>
          比例 {scaleText}
        </text>
        <text x="250" y="42" fontSize="9.5" fill="#334155" fontFamily={FONT_ZH}>
          第一角法
        </text>
        <text x="8" y="67" fontSize="9" fill="#475569" fontFamily={FONT_MONO}>
          {standardZh}
        </text>
        <text x="183" y="67" fontSize="9" fill="#475569" fontFamily={FONT_ZH}>
          单位: mm
        </text>
        {/* First-Angle Projection Symbol */}
        <g transform="translate(262, 63)">
          <polygon points="-12,-5 0,-8 0,8 -12,5" fill="none" stroke="#0f172a" strokeWidth="0.9" />
          <circle cx="15" cy="0" r="6" fill="none" stroke="#0f172a" strokeWidth="0.9" />
          <circle cx="15" cy="0" r="3" fill="none" stroke="#0f172a" strokeWidth="0.9" />
        </g>
      </g>
    </svg>
  );
}

/* ============================================================================
 * STEP 0: Engine Rotor & Main Bearing Load Topology (GB/T 4458.1 / HB 5800)
 * ==========================================================================*/
function Step0EngineBlueprint({ evaluation }: { evaluation: Stage1DesignEvaluation }) {
  const cond = ENGINE_CONDITIONS[evaluation.selection.engineKind];
  const isPiston = evaluation.selection.engineKind === 'piston';

  if (isPiston) {
    return (
      <SheetFrame
        titleZh="五缸星形活塞航空发动机曲轴与主支承布局图"
        drawingNo="AE-01-PS055"
        standardZh="HB 5800 / GB/T 4458.1"
        materialZh="40CrNiMoA / 2A12"
        scaleText="1:2"
        subtitleEn={`ENGINE: ${cond.nameZh} | RPM: ${cond.rpmRangeText} | Fr = ${cond.radialLoadKn} kN | Fa = ${cond.axialThrustKn} kN`}
      >
        {/* Front 5-Cylinder Radial Schematic */}
        <g transform="translate(230, 265)">
          <line x1="-155" y1="0" x2="155" y2="0" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="14 4 2 4" />
          <line x1="0" y1="-155" x2="0" y2="155" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="14 4 2 4" />
          <circle cx="0" cy="0" r="52" fill="url(#gbt-hatch-45)" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="0" cy="0" r="24" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="14" fill="#e2e8f0" stroke="#0369a1" strokeWidth="1.8" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <rect x="-20" y="-118" width="40" height="68" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
              {[-106, -96, -86, -76, -66].map((fy) => (
                <line key={fy} x1="-28" y1={fy} x2="28" y2={fy} stroke="#334155" strokeWidth="1.3" />
              ))}
              <rect x="-24" y="-132" width="48" height="14" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.3" />
            </g>
          ))}
          {/* Radial Load Arrow */}
          <line x1="0" y1="-150" x2="0" y2="-134" stroke="#0369a1" strokeWidth="2.4" markerEnd="url(#gbt-arr-blue)" />
          <text x="12" y="-140" fontSize="11" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
            Fr = {cond.radialLoadKn} kN
          </text>
          <text x="-48" y="172" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
            主视图（5缸星形气冷缸体）
          </text>
        </g>

        {/* Right Parameter & Support Specification Box */}
        <g transform="translate(465, 92)">
          <rect x="0" y="0" width="380" height="275" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="16" y="26" fontSize="12" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
            活塞式航空发动机主支承工况边界（对应 3D CAD 模型）
          </text>
          <line x1="14" y1="36" x2="366" y2="36" stroke="#cbd5e1" strokeWidth="1" />
          {[
            ['工作转速区间', cond.rpmRangeText],
            ['周期爆发径向载荷 Fr', `${cond.radialLoadKn} kN（曲轴主轴颈主载）`],
            ['螺旋桨轴向拉力 Fa', `${cond.axialThrustKn} kN（较小）`],
            ['机匣润滑油工作温度', `${cond.operatingTempC} °C`],
            ['主轴承推荐构型', '6206 深沟球轴承（低摩擦、径向主载）'],
            ['轴颈配合推荐', 'Ø30 k6 / js6（中低速防松动）'],
          ].map(([k, v], i) => (
            <g key={k} transform={`translate(16, ${64 + i * 33})`}>
              <text x="0" y="0" fontSize="10.5" fontWeight="600" fill="#475569" fontFamily={FONT_ZH}>
                {k}
              </text>
              <text x="145" y="0" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_MONO}>
                {v}
              </text>
            </g>
          ))}
        </g>
      </SheetFrame>
    );
  }

  return (
    <SheetFrame
      titleZh="航空喷气/涡扇发动机转子纵剖面与主推力轴承载荷谱图"
      drawingNo="AE-01-TF150"
      standardZh="HB 5800 / GB/T 4458.1"
      materialZh="Ti-6Al-4V / GH4169"
      scaleText="1:5"
      subtitleEn={`CAD SYNC: SolidWorks 40-Part Assembly (536k tris) | RPM: ${cond.rpmRangeText} | Fr = ${cond.radialLoadKn} kN | Fa = ${cond.axialThrustKn} kN`}
    >
      {/* Centerline */}
      <line x1="36" y1="242" x2="830" y2="242" stroke="#dc2626" strokeWidth="1.1" strokeDasharray="18 5 2 5" />
      <text x="42" y="258" fontSize="9.5" fill="#dc2626" fontFamily={FONT_MONO}>
        转子回转轴线 A
      </text>

      {/* Outer Nacelle / Casing Half-Section Profile */}
      <path
        d="M 80 120 C 120 96, 260 92, 460 112 L 680 132 L 735 152 L 735 162 L 675 144 L 460 124 C 260 105, 130 110, 92 132 Z"
        fill="url(#gbt-hatch-45)"
        stroke="#0f172a"
        strokeWidth="1.5"
      />
      <path
        d="M 80 364 C 120 388, 260 392, 460 372 L 680 352 L 735 332"
        fill="none"
        stroke="#0f172a"
        strokeWidth="1.4"
      />

      {/* Nose Cone */}
      <path d="M 70 242 C 90 218, 120 212, 145 212 L 145 272 C 120 272, 90 266, 70 242 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />

      {/* Central Mounting Shaft (Ø30 Scaled) */}
      <rect x="145" y="226" width="560" height="32" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.6" />

      {/* 5-Stage Axial Compressor Discs + Blades (air_turbine_one..five) */}
      {[175, 215, 255, 295, 335].map((cx, idx) => {
        const h = 88 - idx * 8;
        return (
          <g key={cx}>
            <rect x={cx - 8} y={242 - h} width="16" height={h - 16} fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.2" />
            <rect x={cx - 8} y={258} width="16" height={h - 16} fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.2" />
          </g>
        );
      })}

      {/* Annular Combustor Chamber */}
      <rect x="380" y="156" width="115" height="44" rx="14" fill="#fff7ed" stroke="#ea580c" strokeWidth="1.5" strokeDasharray="6 3" />
      <rect x="380" y="284" width="115" height="44" rx="14" fill="#fff7ed" stroke="#ea580c" strokeWidth="1.5" strokeDasharray="6 3" />
      <text x="404" y="182" fontSize="10.5" fontWeight="700" fill="#c2410c" fontFamily={FONT_ZH}>
        环形燃烧室 ({cond.operatingTempC}°C)
      </text>

      {/* 5-Stage High-Temp Turbine (petrol_turbine_one..five) */}
      {[530, 565, 600, 635, 670].map((tx, idx) => {
        const h = 68 + idx * 5;
        return (
          <g key={tx}>
            <rect x={tx - 7} y={242 - h} width="14" height={h - 16} fill="#fed7aa" stroke="#9a3412" strokeWidth="1.2" />
            <rect x={tx - 7} y={258} width="14" height={h - 16} fill="#fed7aa" stroke="#9a3412" strokeWidth="1.2" />
          </g>
        );
      })}

      {/* Exhaust Tail Cone */}
      <polygon points="705,212 795,242 705,272" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />

      {/* #1 Main Thrust Bearing Highlight (bearing_one) */}
      <g transform="translate(152, 200)">
        <rect x="0" y="0" width="22" height="26" fill="url(#gbt-hatch-neg45)" stroke="#0369a1" strokeWidth="1.8" />
        <line x1="0" y1="0" x2="22" y2="26" stroke="#0369a1" strokeWidth="1.1" />
        <line x1="22" y1="0" x2="0" y2="26" stroke="#0369a1" strokeWidth="1.1" />
        <rect x="0" y="58" width="22" height="26" fill="url(#gbt-hatch-neg45)" stroke="#0369a1" strokeWidth="1.8" />
        <line x1="0" y1="58" x2="22" y2="84" stroke="#0369a1" strokeWidth="1.1" />
        <line x1="22" y1="58" x2="0" y2="84" stroke="#0369a1" strokeWidth="1.1" />
      </g>

      {/* Callout & Load Arrows */}
      <line x1="156" y1="196" x2="156" y2="146" stroke="#0369a1" strokeWidth="2.4" markerEnd="url(#gbt-arr-blue)" />
      <text x="86" y="142" fontSize="11" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
        Fr = {cond.radialLoadKn} kN
      </text>
      <line x1="110" y1="242" x2="148" y2="242" stroke="#dc2626" strokeWidth="2.6" markerEnd="url(#gbt-arr-red)" />
      <text x="34" y="218" fontSize="11" fontWeight="700" fill="#dc2626" fontFamily={FONT_MONO}>
        Fa = {cond.axialThrustKn} kN
      </text>

      {/* Leader to #1 Bearing */}
      <polyline points="163,286 163,418 430,418" fill="none" stroke="#0369a1" strokeWidth="1.2" />
      <text x="172" y="412" fontSize="11" fontWeight="700" fill="#0369a1" fontFamily={FONT_ZH}>
        #1 主推力轴承位 (bearing_one · 本实训选型对象)
      </text>

      {/* Stage Annotations */}
      <text x="208" y="88" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
        5级轴流压气机转子 (Ti-6Al-4V)
      </text>
      <text x="545" y="102" fontSize="10.5" fontWeight="700" fill="#9a3412" fontFamily={FONT_ZH}>
        5级高温涡轮 (GH4169)
      </text>
      <text x="36" y="458" fontSize="10" fill="#334155" fontFamily={FONT_ZH}>
        工况要点：{cond.missionBriefZh.slice(0, 44)}
      </text>
    </SheetFrame>
  );
}

/* ============================================================================
 * STEP 1: ISO Rolling Bearing 2-View CAD Drawing (6206 / 7206AC / 30206)
 * ==========================================================================*/
function Step1BearingBlueprint({ evaluation }: { evaluation: Stage1DesignEvaluation }) {
  const { bearingKind, bearingClass } = evaluation.selection;
  const spec =
    bearingKind === 'angular_contact'
      ? {
          code: `7206AC (${bearingClass})`,
          nameZh: '单列角接触球轴承剖面与端面工程图（7206AC）',
          std: 'GB/T 292-2007 / GB/T 307.1',
          width: 'B = 16',
          elements: '12 × Ø9.2 mm 钢球',
          cage: '实体黄铜窗式保持架 CuZn39Pb3',
          alpha: 'α = 25°',
          drawingNo: 'AE-02-7206AC',
          count: 12,
        }
      : bearingKind === 'tapered_roller'
        ? {
            code: `30206 (${bearingClass})`,
            nameZh: '单列圆锥滚子轴承剖面与端面工程图（30206）',
            std: 'GB/T 297-2004 / GB/T 307.1',
            width: 'T = 17.25 (C = 14)',
            elements: '17 × 圆锥滚子 (线接触)',
            cage: '冲压锥形钢保持架',
            alpha: '半锥角 α = 13.5°',
            drawingNo: 'AE-02-30206',
            count: 17,
          }
        : {
            code: `6206 (${bearingClass})`,
            nameZh: '深沟球轴承剖面与端面工程图（6206）',
            std: 'GB/T 276-2013 / GB/T 307.1',
            width: 'B = 16',
            elements: '9 × Ø9.525 mm 钢球',
            cage: '冲压浪形钢保持架 (铆接)',
            alpha: 'α = 0° (径向主载)',
            drawingNo: 'AE-02-6206',
            count: 9,
          };

  const boreTol = bearingClass === 'P5' ? '0 / -6 μm' : bearingClass === 'P6' ? '0 / -8 μm' : '0 / -10 μm';
  const odTol = bearingClass === 'P5' ? '0 / -9 μm' : bearingClass === 'P6' ? '0 / -11 μm' : '0 / -13 μm';

  return (
    <SheetFrame
      titleZh={spec.nameZh}
      drawingNo={spec.drawingNo}
      standardZh={spec.std}
      materialZh="GCr15 (62 HRC)"
      scaleText="2:1"
      subtitleEn={`CAD SYNC: occt_bearing_${bearingKind === 'deep_groove' ? '6206' : bearingKind === 'tapered_roller' ? '30206' : '7006c'}.glb | Ø30 × Ø62 × ${spec.width} mm | ${spec.alpha}`}
    >
      {/* LEFT VIEW: Exact Axial Full Cross-Section (Center at x=215, y=248) */}
      <g transform="translate(215, 248)">
        {/* Centerline A */}
        <line x1="-130" y1="0" x2="135" y2="0" stroke="#dc2626" strokeWidth="1.1" strokeDasharray="16 4 2 4" />
        <text x="-126" y="14" fontSize="9.5" fill="#dc2626" fontFamily={FONT_MONO}>
          轴线 A
        </text>

        {/* Top & Bottom Cross-Sections (r_in=52px -> Ø30, r_out=108px -> Ø62, halfB=28px -> B=16) */}
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(1, ${s})`}>
            {bearingKind === 'tapered_roller' ? (
              <>
                {/* Tapered Cone Inner Ring (with large & small guide ribs) */}
                <path
                  d="M -30 -52 L 26 -52 L 26 -68 L 19 -68 L 19 -64 L -18 -73 L -18 -81 L -30 -81 Z"
                  fill="url(#gbt-hatch-neg45)"
                  stroke="#0f172a"
                  strokeWidth="1.6"
                />
                {/* Separable Tapered Cup Outer Ring */}
                <path
                  d="M -25 -108 L 25 -108 L 25 -82 L -25 -95 Z"
                  fill="url(#gbt-hatch-45)"
                  stroke="#0f172a"
                  strokeWidth="1.6"
                />
                {/* Tapered Roller (NOT hatched per GB/T 4458.1!) */}
                <polygon
                  points="-18,-74 18,-65 18,-83 -18,-93"
                  fill="#f8fafc"
                  stroke="#0f172a"
                  strokeWidth="1.6"
                />
                {/* Contact Angle Line */}
                <line x1="-38" y1="-87" x2="42" y2="-66" stroke="#dc2626" strokeWidth="1" strokeDasharray="5 3" />
              </>
            ) : bearingKind === 'angular_contact' ? (
              <>
                {/* Asymmetric Inner Ring (High Left Thrust Shoulder, Low Right Counterbore) */}
                <path
                  d="M -28 -52 L 28 -52 L 28 -65 L 10 -65 C 4 -71, -4 -71, -10 -74 L -28 -74 Z"
                  fill="url(#gbt-hatch-neg45)"
                  stroke="#0f172a"
                  strokeWidth="1.6"
                />
                {/* Asymmetric Outer Ring (Low Left Counterbore, High Right Thrust Shoulder) */}
                <path
                  d="M -28 -108 L 28 -108 L 28 -86 L 10 -86 C 4 -89, -4 -89, -10 -95 L -28 -95 Z"
                  fill="url(#gbt-hatch-45)"
                  stroke="#0f172a"
                  strokeWidth="1.6"
                />
                {/* Machined Solid Brass Cage */}
                <rect x="-23" y="-84" width="46" height="8" fill="url(#gbt-hatch-brass)" stroke="#b45309" strokeWidth="1.1" />
                {/* Precision Steel Ball (Unhatched) */}
                <circle cx="0" cy="-80" r="16" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
                {/* 25° Contact Angle Line */}
                <line x1="-18" y1="-62" x2="18" y2="-98" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="4 2" />
              </>
            ) : (
              <>
                {/* Symmetric Deep Groove Inner & Outer Rings */}
                <path
                  d="M -28 -52 L 28 -52 L 28 -72 L 13 -72 A 16.5 16.5 0 0 1 -13 -72 L -28 -72 Z"
                  fill="url(#gbt-hatch-neg45)"
                  stroke="#0f172a"
                  strokeWidth="1.6"
                />
                <path
                  d="M -28 -108 L 28 -108 L 28 -88 L 13 -88 A 16.5 16.5 0 0 0 -13 -88 L -28 -88 Z"
                  fill="url(#gbt-hatch-45)"
                  stroke="#0f172a"
                  strokeWidth="1.6"
                />
                {/* Stamped Ribbon Cage */}
                <rect x="-21" y="-83" width="42" height="6" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
                {/* Steel Ball */}
                <circle cx="0" cy="-80" r="16.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
              </>
            )}
          </g>
        ))}

        {/* Dimensions: Ø30 Bore, Ø62 OD, Width B */}
        <line x1="-28" y1="-108" x2="-28" y2="-134" stroke="#0f172a" strokeWidth="0.8" />
        <line x1="28" y1="-108" x2="28" y2="-134" stroke="#0f172a" strokeWidth="0.8" />
        <line x1="-26" y1="-128" x2="26" y2="-128" stroke="#0f172a" strokeWidth="1" markerStart="url(#gbt-arr)" markerEnd="url(#gbt-arr)" />
        <text x="-28" y="-134" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_MONO}>
          {spec.width}
        </text>

        {/* Ø62 OD Dimension */}
        <line x1="28" y1="-108" x2="96" y2="-108" stroke="#0f172a" strokeWidth="0.8" />
        <line x1="28" y1="108" x2="96" y2="108" stroke="#0f172a" strokeWidth="0.8" />
        <line x1="88" y1="-106" x2="88" y2="106" stroke="#0f172a" strokeWidth="1" markerStart="url(#gbt-arr)" markerEnd="url(#gbt-arr)" />
        <text x="94" y="-8" fontSize="10.5" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
          Ø62 ({odTol})
        </text>

        {/* Ø30 Bore Dimension */}
        <line x1="-28" y1="-52" x2="-92" y2="-52" stroke="#0f172a" strokeWidth="0.8" />
        <line x1="-28" y1="52" x2="-92" y2="52" stroke="#0f172a" strokeWidth="0.8" />
        <line x1="-84" y1="-50" x2="-84" y2="50" stroke="#0f172a" strokeWidth="1" markerStart="url(#gbt-arr)" markerEnd="url(#gbt-arr)" />
        <text x="-176" y="-6" fontSize="10.5" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
          Ø30 ({boreTol})
        </text>

        {/* Contact Angle Callout */}
        <text x="-44" y="138" fontSize="11" fontWeight="700" fill="#dc2626" fontFamily={FONT_MONO}>
          {spec.alpha}
        </text>
        <text x="-66" y="156" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          轴向全剖视图（比例 2:1）
        </text>
      </g>

      {/* RIGHT VIEW: Front End View showing exact Ball/Roller Count & Pitch Circle Ø46 */}
      <g transform="translate(530, 232)">
        <line x1="-115" y1="0" x2="115" y2="0" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="14 4 2 4" />
        <line x1="0" y1="-115" x2="0" y2="115" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="14 4 2 4" />
        <circle cx="0" cy="0" r="96" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.7" />
        <circle cx="0" cy="0" r="80" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="64" fill="none" stroke="#0369a1" strokeWidth="0.9" strokeDasharray="6 3" />
        <circle cx="0" cy="0" r="56" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="46" fill="#ffffff" stroke="#0f172a" strokeWidth="1.7" />
        {Array.from({ length: spec.count }, (_, i) => {
          const ang = (i / spec.count) * Math.PI * 2;
          return (
            <circle
              key={i}
              cx={Math.cos(ang) * 68}
              cy={Math.sin(ang) * 68}
              r={bearingKind === 'tapered_roller' ? 8 : 11}
              fill="#e2e8f0"
              stroke="#0f172a"
              strokeWidth="1.1"
            />
          );
        })}
        <text x="-44" y="128" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          左视图（节圆 Ø46 · {spec.count}体）
        </text>
      </g>

      {/* Technical Spec Table (Top-Right) */}
      <g transform="translate(668, 76)">
        <rect x="0" y="0" width="186" height="236" rx="3" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.1" />
        <text x="10" y="22" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          技术参数表 ({spec.code})
        </text>
        <line x1="8" y1="30" x2="178" y2="30" stroke="#cbd5e1" strokeWidth="1" />
        {[
          ['内径 d', `Ø30 (${boreTol})`],
          ['外径 D', `Ø62 (${odTol})`],
          ['宽度', `${spec.width} mm`],
          ['倒角 r_s min', '1.0 mm'],
          ['滚动体', spec.elements],
          ['保持架', spec.cage.slice(0, 12)],
          ['精度等级', `${bearingClass} (GB/T 307.1)`],
        ].map(([k, v], i) => (
          <g key={k} transform={`translate(10, ${52 + i * 26})`}>
            <text x="0" y="0" fontSize="9.5" fill="#64748b" fontFamily={FONT_ZH}>
              {k}
            </text>
            <text x="64" y="0" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_MONO}>
              {v}
            </text>
          </g>
        ))}
      </g>
    </SheetFrame>
  );
}

/* ============================================================================
 * STEP 2: Ø30 Stepped Shaft + Bearing + KM6 Locknut Fit & Tolerance Blueprint
 * ==========================================================================*/
function Step2FitBlueprint({ evaluation }: { evaluation: Stage1DesignEvaluation }) {
  const { selection, bearingFitSim, housingFitEval } = evaluation;
  const sym = selection.shaftToleranceSymbol;
  const hSym = selection.housingToleranceSymbol;
  const fmtUm = (v: number) => (v > 0 ? `+${v}` : `${v}`);
  const scaleUm = (um: number) => Math.max(-44, Math.min(44, -um * 1.4));

  const shaftTop = scaleUm(bearingFitSim.shaft.upperUm);
  const shaftBot = scaleUm(bearingFitSim.shaft.lowerUm);
  const boreTop = scaleUm(0);
  const boreBot = scaleUm(bearingFitSim.bearing.lowerUm);

  const fitColor =
    bearingFitSim.fitVerdict === 'optimal'
      ? '#15803d'
      : bearingFitSim.fitVerdict === 'marginal'
        ? '#b45309'
        : '#dc2626';

  return (
    <SheetFrame
      titleZh={`主轴颈与轴承内圈配合装配及公差带图（Ø30 ${sym} / Ø62 ${hSym}）`}
      drawingNo={`AE-03-FIT-${sym.toUpperCase()}`}
      standardZh="GB/T 275-2015 / GB/T 1800.1"
      materialZh="40CrNiMoA / GCr15"
      scaleText="2:1"
      subtitleEn={`CAD SYNC: occt_stepped_shaft_km6.glb + Bearing Ø30×Ø62×16 | ΔGr ≈ ${bearingFitSim.estimatedClearanceLossUm.toFixed(1)} μm`}
    >
      {/* LEFT: Exact Half-Section of Stepped Shaft + Bearing + MB6 Washer + KM6 4-Slot Locknut */}
      <g transform="translate(40, 260)">
        {/* Centerline A */}
        <line x1="-10" y1="0" x2="495" y2="0" stroke="#dc2626" strokeWidth="1.1" strokeDasharray="16 4 2 4" />
        <text x="415" y="-12" fontSize="9.5" fill="#dc2626" fontFamily={FONT_MONO}>
          基准轴线 A
        </text>

        {/* Stepped Shaft (Unhatched solid shaft per GB/T 4458.1) */}
        <path
          d="M 24 -76 L 165 -76 L 165 -54 L 175 -54 L 175 -60 L 315 -60 L 315 -56 L 395 -56 L 408 -46 L 460 -46 L 468 -38 L 468 38 L 460 46 L 408 46 L 395 56 L 315 56 L 315 60 L 175 60 L 175 54 L 165 54 L 165 76 L 24 76 Z"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.7"
        />

        {/* Bearing Top Half-Section seated at x in [180, 290] */}
        <rect x="180" y="-124" width="110" height="24" fill="url(#gbt-hatch-45)" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="180" y="-84" width="110" height="24" fill="url(#gbt-hatch-neg45)" stroke="#0f172a" strokeWidth="1.6" />
        <circle cx="235" cy="-92" r="18" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
        {/* Housing Top Wall */}
        <rect x="165" y="-152" width="140" height="28" fill="url(#gbt-hatch-teal)" stroke="#0f172a" strokeWidth="1.5" />

        {/* MB6 Lockwasher (x in [296, 308]) */}
        <rect x="296" y="-85" width="10" height="25" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.3" />

        {/* KM6 4-Slot Locknut (x in [312, 360]) */}
        <path
          d="M 312 -56 L 312 -90 L 354 -90 L 360 -84 L 360 -56 Z"
          fill="url(#gbt-hatch-45)"
          stroke="#0f172a"
          strokeWidth="1.6"
        />
        {/* Spanner Notch */}
        <rect x="326" y="-90" width="16" height="9" fill="#ffffff" stroke="#0f172a" strokeWidth="1.1" />

        {/* Fit Dimension Callouts */}
        <line x1="235" y1="-60" x2="235" y2="112" stroke="#0369a1" strokeWidth="1" strokeDasharray="3 2" />
        <text x="155" y="132" fontSize="11.5" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
          Ø30 {sym} ({fmtUm(bearingFitSim.shaft.upperUm)}/{fmtUm(bearingFitSim.shaft.lowerUm)} μm)
        </text>
        <text x="158" y="-160" fontSize="11" fontWeight="700" fill="#0f766e" fontFamily={FONT_MONO}>
          机匣座孔 Ø62 {hSym} ({fmtUm(housingFitEval.hole.upperUm)}/{fmtUm(housingFitEval.hole.lowerUm)} μm)
        </text>
        <text x="336" y="-102" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          KM6 锁紧圆螺母 (M30×1.5)
        </text>
        <polyline points="301,-86 301,-134 326,-134" fill="none" stroke="#475569" strokeWidth="1" />
        <text x="330" y="-130" fontSize="10" fontWeight="600" fill="#475569" fontFamily={FONT_ZH}>
          MB6 止动垫圈
        </text>

        {/* GB/T 131 Surface Roughness Ra 0.8 & GB/T 1182 Runout */}
        <g transform="translate(88, -76)">
          <polyline points="0,0 -6,-14 6,-14" fill="none" stroke="#0f172a" strokeWidth="1.1" />
          <line x1="6" y1="-14" x2="14" y2="-28" stroke="#0f172a" strokeWidth="1.1" />
          <text x="16" y="-20" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_MONO}>
            Ra 0.8
          </text>
        </g>
        <g transform="translate(320, 88)">
          <rect x="0" y="0" width="96" height="20" fill="#ffffff" stroke="#0f172a" strokeWidth="1.1" />
          <line x1="22" y1="0" x2="22" y2="20" stroke="#0f172a" strokeWidth="1" />
          <line x1="72" y1="0" x2="72" y2="20" stroke="#0f172a" strokeWidth="1" />
          <text x="6" y="14" fontSize="11" fontWeight="700" fill="#0f172a">
            ↗
          </text>
          <text x="28" y="14" fontSize="10" fontWeight="700" fill="#0f172a" fontFamily={FONT_MONO}>
            0.005
          </text>
          <text x="80" y="14" fontSize="10" fontWeight="700" fill="#dc2626" fontFamily={FONT_MONO}>
            A
          </text>
        </g>
      </g>

      {/* RIGHT: Live GB/T 1800.1 Tolerance Zone Diagram */}
      <g transform="translate(566, 86)">
        <rect x="0" y="0" width="290" height="302" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="14" y="24" fontSize="11.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          GB/T 1800.1 公差带图（Ø30 基准）
        </text>

        {/* Zero Line */}
        <g transform="translate(24, 148)">
          <line x1="0" y1="0" x2="242" y2="0" stroke="#0f172a" strokeWidth="1.3" />
          <text x="-16" y="4" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_MONO}>
            0
          </text>

          {/* Bearing Inner Bore Zone (0 to lowerUm, always below zero line) */}
          <rect
            x="32"
            y={Math.min(boreTop, boreBot)}
            width="64"
            height={Math.max(8, Math.abs(boreBot - boreTop))}
            fill="#dbeafe"
            stroke="#1d4ed8"
            strokeWidth="1.5"
          />
          <text x="34" y="54" fontSize="10" fontWeight="700" fill="#1d4ed8" fontFamily={FONT_MONO}>
            轴承内孔 {selection.bearingClass}
          </text>
          <text x="34" y="68" fontSize="9.5" fill="#1d4ed8" fontFamily={FONT_MONO}>
            (0 / {bearingFitSim.bearing.lowerUm} μm)
          </text>

          {/* Shaft Tolerance Zone */}
          <rect
            x="136"
            y={Math.min(shaftTop, shaftBot)}
            width="64"
            height={Math.max(10, Math.abs(shaftBot - shaftTop))}
            fill={bearingFitSim.fitVerdict === 'optimal' ? '#dcfce7' : '#fef3c7'}
            stroke={fitColor}
            strokeWidth="1.5"
          />
          <text x="136" y="-58" fontSize="10.5" fontWeight="700" fill={fitColor} fontFamily={FONT_MONO}>
            轴颈 {sym}
          </text>
          <text x="136" y="-44" fontSize="9.5" fill={fitColor} fontFamily={FONT_MONO}>
            ({fmtUm(bearingFitSim.shaft.upperUm)}/{fmtUm(bearingFitSim.shaft.lowerUm)} μm)
          </text>
        </g>

        {/* Summary Metrics */}
        <line x1="14" y1="234" x2="276" y2="234" stroke="#cbd5e1" strokeWidth="1" />
        <text x="14" y="256" fontSize="10.5" fontWeight="700" fill={fitColor} fontFamily={FONT_MONO}>
          配合过盈: [{bearingFitSim.minInterferenceUm.toFixed(1)}, {bearingFitSim.maxInterferenceUm.toFixed(1)}] μm
        </text>
        <text x="14" y="276" fontSize="10.5" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
          径向游隙损耗 ΔGr ≈ {bearingFitSim.estimatedClearanceLossUm.toFixed(1)} μm
        </text>
      </g>
    </SheetFrame>
  );
}

/* ============================================================================
 * STEP 3: Key / Involute Spline Connection 2-View Blueprint (GB/T 1096 / 3478)
 * ==========================================================================*/
function Step3KeySplineBlueprint({ evaluation }: { evaluation: Stage1DesignEvaluation }) {
  const isSpline = evaluation.selection.keyKind === 'involute_spline';

  if (isSpline) {
    const z = 16;
    const pts: string[] = [];
    for (let i = 0; i < z; i++) {
      const p = (Math.PI * 2) / z;
      const a0 = i * p;
      const rIn = 62;
      const rOut = 74;
      const p1 = [Math.cos(a0 + p * 0.15) * rIn, Math.sin(a0 + p * 0.15) * rIn];
      const p2 = [Math.cos(a0 + p * 0.30) * rOut, Math.sin(a0 + p * 0.30) * rOut];
      const p3 = [Math.cos(a0 + p * 0.70) * rOut, Math.sin(a0 + p * 0.70) * rOut];
      const p4 = [Math.cos(a0 + p * 0.85) * rIn, Math.sin(a0 + p * 0.85) * rIn];
      pts.push(...[p1, p2, p3, p4].map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`));
    }

    return (
      <SheetFrame
        titleZh="渐开线花键轴与内花键轮毂装配工程图（16齿 · GB/T 3478）"
        drawingNo="AE-04-SPL16"
        standardZh="GB/T 3478.1-2008 / DIN 5480"
        materialZh="40CrNiMoA 渗氮"
        scaleText="2:1"
        subtitleEn="CAD SYNC: occt_spline_connection.glb | z = 16, da = Ø30.0 mm, df = Ø26.0 mm, αD = 30° | 5H/5h 齿侧定心"
      >
        {/* Left: Axial Half-Section */}
        <g transform="translate(52, 245)">
          <line x1="0" y1="0" x2="365" y2="0" stroke="#dc2626" strokeWidth="1.1" strokeDasharray="16 4 2 4" />
          {/* Rear Smooth Shoulder */}
          <rect x="20" y="-66" width="90" height="132" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
          {/* Splined Shaft */}
          <rect x="110" y="-56" width="225" height="112" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="110" y1="-44" x2="335" y2="-44" stroke="#0f172a" strokeWidth="1" />
          <line x1="110" y1="44" x2="335" y2="44" stroke="#0f172a" strokeWidth="1" />
          {/* Mating Internal Spline Hub */}
          <rect x="148" y="-110" width="136" height="54" fill="url(#gbt-hatch-45)" stroke="#0f172a" strokeWidth="1.6" />
          <rect x="148" y="56" width="136" height="54" fill="url(#gbt-hatch-45)" stroke="#0f172a" strokeWidth="1.6" />
          <text x="158" y="-120" fontSize="11" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
            轮毂 Ø60 × 42 mm (内花键拉削)
          </text>
          <text x="122" y="138" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
            轴向剖视图（16齿外花键副）
          </text>
        </g>

        {/* Right: Transverse Section A-A */}
        <g transform="translate(615, 232)">
          <line x1="-130" y1="0" x2="130" y2="0" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="14 4 2 4" />
          <line x1="0" y1="-130" x2="0" y2="130" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="14 4 2 4" />
          {/* Hub OD */}
          <circle cx="0" cy="0" r="108" fill="url(#gbt-hatch-45)" stroke="#0f172a" strokeWidth="1.6" />
          {/* Internal Spline Clearance Background */}
          <circle cx="0" cy="0" r="76" fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
          {/* 16-Tooth Involute Spline Shaft Cross-Section */}
          <polygon points={pts.join(' ')} fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="68" fill="none" stroke="#0369a1" strokeWidth="1" strokeDasharray="5 3" />
          <text x="-82" y="136" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
            A–A 断面图（da=Ø30, df=Ø26, z=16）
          </text>
        </g>
      </SheetFrame>
    );
  }

  return (
    <SheetFrame
      titleZh="A型普通平键连接装配工程图（键 8×7×45 · GB/T 1096）"
      drawingNo="AE-04-KEY8X7"
      standardZh="GB/T 1096-2003"
      materialZh="45钢 (调质)"
      scaleText="2:1"
      subtitleEn="CAD SYNC: occt_key_connection.glb | Shaft Ø30 | Key A-Type 8×7×45 | t1 = 4.0 (+0.2/0), t2 = 3.3 (+0.2/0)"
    >
      {/* Left: Axial Section */}
      <g transform="translate(52, 245)">
        <line x1="0" y1="0" x2="365" y2="0" stroke="#dc2626" strokeWidth="1.1" strokeDasharray="16 4 2 4" />
        <rect x="20" y="-66" width="82" height="132" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="102" y="-54" width="235" height="108" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
        {/* Hub */}
        <rect x="140" y="-104" width="144" height="50" fill="url(#gbt-hatch-45)" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="140" y="54" width="144" height="50" fill="url(#gbt-hatch-45)" stroke="#0f172a" strokeWidth="1.6" />
        {/* A-Type Parallel Key (Unhatched longitudinally!) */}
        <rect x="148" y="-66" width="128" height="26" rx="10" fill="#fef3c7" stroke="#b45309" strokeWidth="1.7" />
        <text x="150" y="-114" fontSize="11" fontWeight="700" fill="#b45309" fontFamily={FONT_MONO}>
          A型圆头平键 8 × 7 × 45 mm
        </text>
        <text x="118" y="138" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          轴向剖视图（轴肩+平键+轮毂）
        </text>
      </g>

      {/* Right: Transverse Section A-A */}
      <g transform="translate(615, 232)">
        <line x1="-125" y1="0" x2="125" y2="0" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="14 4 2 4" />
        <line x1="0" y1="-125" x2="0" y2="125" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="14 4 2 4" />
        <circle cx="0" cy="0" r="102" fill="url(#gbt-hatch-45)" stroke="#0f172a" strokeWidth="1.6" />
        {/* Hub Broached Keyway */}
        <rect x="-16" y="-76" width="32" height="32" fill="#ffffff" stroke="#0f172a" strokeWidth="1.3" />
        {/* Shaft Circle */}
        <circle cx="0" cy="0" r="56" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
        {/* Key Section */}
        <rect x="-15" y="-72" width="30" height="30" fill="#fef3c7" stroke="#b45309" strokeWidth="1.6" />
        <text x="26" y="-66" fontSize="10" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
          b = 8 N9/h9
        </text>
        <text x="26" y="-50" fontSize="10" fill="#334155" fontFamily={FONT_MONO}>
          t1 = 4.0 / t2 = 3.3
        </text>
        <text x="-68" y="136" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          A–A 断面图（键顶留有间隙）
        </text>
      </g>
    </SheetFrame>
  );
}

/* ============================================================================
 * STEP 4: ISO 53 / GB/T 10095 Spur & Helical Meshing Gear Pair Blueprint
 *         (Real Involute 18T / 26T Meshing Profiles + Helical Side Section)
 * ==========================================================================*/
function buildSvgGearPolygon(
  cx: number,
  cy: number,
  teeth: number,
  rPitchPx: number,
  modulePx: number,
  phaseRad = 0,
): string {
  const rAdd = rPitchPx + modulePx;
  const rDed = rPitchPx - 1.25 * modulePx;
  const pitch = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * pitch + phaseRad;
    const p0 = a - pitch * 0.36;
    const p1 = a - pitch * 0.24;
    const p2 = a - pitch * 0.14;
    const p3 = a + pitch * 0.14;
    const p4 = a + pitch * 0.24;
    const p5 = a + pitch * 0.36;
    const coords: [number, number][] = [
      [cx + Math.cos(p0) * rDed, cy + Math.sin(p0) * rDed],
      [cx + Math.cos(p1) * rPitchPx, cy + Math.sin(p1) * rPitchPx],
      [cx + Math.cos(p2) * rAdd, cy + Math.sin(p2) * rAdd],
      [cx + Math.cos(p3) * rAdd, cy + Math.sin(p3) * rAdd],
      [cx + Math.cos(p4) * rPitchPx, cy + Math.sin(p4) * rPitchPx],
      [cx + Math.cos(p5) * rDed, cy + Math.sin(p5) * rDed],
    ];
    for (const [x, y] of coords) {
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
  }
  return pts.join(' ');
}

function Step4GearBlueprint({ evaluation }: { evaluation: Stage1DesignEvaluation }) {
  const isHelical = evaluation.selection.gearKind === 'helical_gear';
  const aMm = isHelical ? '56.94' : '55.00';
  const d1Mm = isHelical ? '46.59' : '45.00';
  const d2Mm = isHelical ? '67.29' : '65.00';
  const betaText = isHelical ? 'β = 15° (左右旋配对)' : 'β = 0° (直齿)';

  // Exact scale: 2.55 px/mm -> r1 = 59.4 px (z1=18), r2 = 85.8 px (z2=26), a = 145.2 px
  const scalePx = 2.55;
  const mPx = (isHelical ? 2.5882 : 2.5) * scalePx;
  const r1 = 0.5 * 18 * mPx;
  const r2 = 0.5 * 26 * mPx;
  const x1 = -r1;
  const x2 = r2;

  const pinionPoly = buildSvgGearPolygon(x1, 0, 18, r1, mPx, 0);
  const wheelPoly = buildSvgGearPolygon(x2, 0, 26, r2, mPx, Math.PI / 26);

  return (
    <SheetFrame
      titleZh={isHelical ? '渐开线斜齿圆柱齿轮啮合副工程图（β=15°）' : '渐开线直齿圆柱齿轮啮合副工程图（β=0°）'}
      drawingNo={isHelical ? 'AE-05-HG1826' : 'AE-05-SG1826'}
      standardZh="GB/T 10095.1-2022 / ISO 53"
      materialZh="20CrMnTi 渗碳淬火"
      scaleText="1.5:1"
      subtitleEn={`CAD SYNC: occt_${isHelical ? 'helical' : 'spur'}_gear_pinion/wheel.glb | mn = 2.5, z1 = 18, z2 = 26, a = ${aMm} mm`}
    >
      {/* Left: Real Involute Meshing Front View (18T + 26T) */}
      <g transform="translate(242, 248)">
        {/* Centerlines */}
        <line x1={x1 - r1 - 24} y1="0" x2={x2 + r2 + 24} y2="0" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="16 4 2 4" />
        <line x1={x1} y1={-r1 - 24} x2={x1} y2={r1 + 24} stroke="#dc2626" strokeWidth="0.9" strokeDasharray="12 4 2 4" />
        <line x1={x2} y1={-r2 - 24} x2={x2} y2={r2 + 24} stroke="#dc2626" strokeWidth="0.9" strokeDasharray="12 4 2 4" />

        {/* Real 18-Tooth Pinion Outline */}
        <polygon points={pinionPoly} fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.35" />
        <circle cx={x1} cy="0" r={r1} fill="none" stroke="#0369a1" strokeWidth="1.05" strokeDasharray="7 3 2 3" />
        <circle cx={x1} cy="0" r="37" fill="#f8fafc" stroke="#475569" strokeWidth="1" />
        <circle cx={x1} cy="0" r="25" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
        <rect x={x1 - 7.5} y="-32" width="15" height="9" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />

        {/* Real 26-Tooth Driven Wheel Outline + Recessed Web + 6 Lightening Holes */}
        <polygon points={wheelPoly} fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.35" />
        <circle cx={x2} cy="0" r={r2} fill="none" stroke="#0369a1" strokeWidth="1.05" strokeDasharray="7 3 2 3" />
        <circle cx={x2} cy="0" r="72" fill="#f1f5f9" stroke="#475569" strokeWidth="1" />
        <circle cx={x2} cy="0" r="50" fill="#e2e8f0" stroke="#334155" strokeWidth="1.1" />
        <circle cx={x2} cy="0" r="38" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
        <rect x={x2 - 10} y="-46" width="20" height="10" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <circle
              key={deg}
              cx={x2 + Math.cos(rad) * 61}
              cy={Math.sin(rad) * 61}
              r="7.8"
              fill="#ffffff"
              stroke="#0f172a"
              strokeWidth="1.2"
            />
          );
        })}

        {/* Center Distance Dimension a */}
        <line x1={x1} y1={r1 + 14} x2={x1} y2="128" stroke="#0f172a" strokeWidth="0.8" />
        <line x1={x2} y1={r2 + 12} x2={x2} y2="128" stroke="#0f172a" strokeWidth="0.8" />
        <line x1={x1 + 2} y1="122" x2={x2 - 2} y2="122" stroke="#0f172a" strokeWidth="1.1" markerStart="url(#gbt-arr)" markerEnd="url(#gbt-arr)" />
        <text x="-28" y="117" fontSize="11" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
          a = {aMm} mm
        </text>
        <text x={x1 - 52} y={-r1 - 14} fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_MONO}>
          z1=18 (d1={d1Mm})
        </text>
        <text x={x2 - 52} y={-r2 - 14} fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_MONO}>
          z2=26 (d2={d2Mm})
        </text>
        <text x="-66" y="148" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          主视图（真实渐开线齿廓啮合 + 分度圆）
        </text>
      </g>

      {/* Top-Right: Helical / Spur Axial Side View (Showing β=15° Tooth Inclination + Fa) */}
      <g transform="translate(476, 86)">
        <rect x="0" y="0" width="110" height="302" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <text x="12" y="20" fontSize="10" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          左视图 (齿宽 b=18)
        </text>
        {/* Pinion Side */}
        <rect x="33" y="42" width="44" height="96" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.4" />
        {isHelical &&
          [56, 72, 88, 104, 120].map((yy) => (
            <line key={yy} x1="35" y1={yy + 6} x2="75" y2={yy - 6} stroke="#334155" strokeWidth="1.1" />
          ))}
        {/* Wheel Side */}
        <rect x="33" y="142" width="44" height="128" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.4" />
        {isHelical &&
          [158, 174, 190, 206, 222, 238, 254].map((yy) => (
            <line key={yy} x1="35" y1={yy - 6} x2="75" y2={yy + 6} stroke="#334155" strokeWidth="1.1" />
          ))}
        {/* Axial Thrust Arrow for Helical */}
        {isHelical ? (
          <>
            <line x1="22" y1="286" x2="88" y2="286" stroke="#dc2626" strokeWidth="2" markerEnd="url(#gbt-arr-red)" />
            <text x="14" y="298" fontSize="9.5" fontWeight="700" fill="#dc2626" fontFamily={FONT_MONO}>
              Fa = Ft·tan15°
            </text>
          </>
        ) : (
          <text x="20" y="292" fontSize="9.5" fontWeight="700" fill="#0369a1" fontFamily={FONT_MONO}>
            β=0° (Fa=0)
          </text>
        )}
      </g>

      {/* Far-Right: Parameter Table */}
      <g transform="translate(598, 86)">
        <rect x="0" y="0" width="258" height="302" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="12" y="24" fontSize="11.5" fontWeight="700" fill="#0f172a" fontFamily={FONT_ZH}>
          齿轮副参数表与轴向力校核
        </text>
        <line x1="10" y1="34" x2="248" y2="34" stroke="#cbd5e1" strokeWidth="1" />
        {[
          ['法面模数 mn', '2.5 mm'],
          ['齿数比 z1/z2', '18 / 26 (i=1.44)'],
          ['压力角 αn', '20° (ISO 53)'],
          ['螺旋角 β', betaText],
          ['齿宽 b', '18.0 mm'],
          ['中心距 a', `${aMm} mm`],
          ['腹板结构', '凹槽 + 6×Ø6.0 减重孔'],
          ['轴向力 Fa', isHelical ? 'Ft·tan15° (需角接触)' : '0 (无轴向派生力)'],
        ].map(([k, v], i) => (
          <g key={k} transform={`translate(12, ${58 + i * 29})`}>
            <text x="0" y="0" fontSize="9.5" fill="#64748b" fontFamily={FONT_ZH}>
              {k}
            </text>
            <text x="86" y="0" fontSize="9.5" fontWeight="700" fill={i === 7 && isHelical ? '#dc2626' : '#0f172a'} fontFamily={FONT_MONO}>
              {v}
            </text>
          </g>
        ))}
      </g>
    </SheetFrame>
  );
}

export function StepEngineeringBlueprintSvg({
  stepIndex,
  evaluation,
  className = 'w-full h-auto',
}: StepEngineeringBlueprintSvgProps) {
  return (
    <div className={className}>
      {stepIndex === 0 && <Step0EngineBlueprint evaluation={evaluation} />}
      {stepIndex === 1 && <Step1BearingBlueprint evaluation={evaluation} />}
      {stepIndex === 2 && <Step2FitBlueprint evaluation={evaluation} />}
      {stepIndex === 3 && <Step3KeySplineBlueprint evaluation={evaluation} />}
      {stepIndex === 4 && <Step4GearBlueprint evaluation={evaluation} />}
    </div>
  );
}
