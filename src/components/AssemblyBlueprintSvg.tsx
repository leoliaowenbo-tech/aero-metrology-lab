'use client';

/**
 * Parametric GB/T 4458.1 / GB/T 275 Academic Mechanical Assembly Blueprint SVG.
 *
 * Dynamically renders an engineering-grade half/axial cross-section of the
 * aerospace engine spindle bearing-gear-key assembly, complete with:
 * - Standard 45° / -45° metallic cross-hatching per GB/T 4457.5
 * - Exact bearing schematic (Angular Contact DB α=25° / Deep Groove / Tapered Roller)
 * - Exact gear schematic (Helical β=18° with Fa vector / Spur gear)
 * - Exact shaft-hub torque connection (Involute Spline GB/T 3478 / Flat Key GB/T 1096)
 * - Live GB/T 1800.1 & GB/T 275 fit callouts, tolerance zone mini-diagram,
 *   GB/T 131 surface roughness symbols, GB/T 1182 runout datum frame, and title block.
 */

import type { Stage1DesignEvaluation } from '@/core/metrology';

export interface AssemblyBlueprintSvgProps {
  readonly evaluation: Stage1DesignEvaluation;
  readonly className?: string;
}

export function AssemblyBlueprintSvg({
  evaluation,
  className = 'w-full h-auto',
}: AssemblyBlueprintSvgProps) {
  const { selection, bearingFitSim, housingFitEval } = evaluation;
  const {
    engineKind,
    bearingKind,
    bearingClass,
    nominalShaftMm,
    shaftToleranceSymbol,
    housingToleranceSymbol,
    keyKind,
    gearKind,
  } = selection;

  const engineCode =
    engineKind === 'turbofan'
      ? 'TF-150 涡扇高压主轴'
      : engineKind === 'turbojet'
        ? 'TJ-200 涡喷转子主轴'
        : engineKind === 'turboshaft'
          ? 'TS-140 涡轴动力主轴'
          : 'PS-055 活塞航空辅轴';

  const bearingCode =
    bearingKind === 'angular_contact'
      ? `7006AC/DB (${bearingClass})`
      : bearingKind === 'tapered_roller'
        ? `30206 (${bearingClass})`
        : `6206 (${bearingClass})`;

  const shaftEs = bearingFitSim.shaft.upperUm;
  const shaftEi = bearingFitSim.shaft.lowerUm;
  const boreEi = bearingFitSim.bearing.lowerUm; // negative
  const housingEs = housingFitEval.hole.upperUm;
  const housingEi = housingFitEval.hole.lowerUm;

  const fmtUm = (v: number) => (v > 0 ? `+${v}` : `${v}`);

  // Scale tolerance zone mini-diagram around zero line y=0 (in px, 1 um = 1.15 px, clamped)
  const scaleUm = (um: number) => Math.max(-36, Math.min(36, -um * 1.1));
  const shaftTopY = scaleUm(shaftEs);
  const shaftBotY = scaleUm(shaftEi);
  const boreTopY = scaleUm(0);
  const boreBotY = scaleUm(boreEi);

  const fitStatusColor =
    bearingFitSim.fitVerdict === 'optimal'
      ? '#15803d'
      : bearingFitSim.fitVerdict === 'marginal'
        ? '#b45309'
        : '#dc2626';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 840 460"
      className={className}
      role="img"
      aria-label={`航空发动机主轴支承装配工程剖面图 Ø${nominalShaftMm} ${shaftToleranceSymbol} / Ø62 ${housingToleranceSymbol}`}
      data-testid="stage1-blueprint-svg"
    >
      <defs>
        <pattern
          id="bp-hatch-housing"
          width="8"
          height="8"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="8" stroke="#64748b" strokeWidth="1" />
        </pattern>
        <pattern
          id="bp-hatch-ring"
          width="6"
          height="6"
          patternTransform="rotate(-45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#1d4ed8" strokeWidth="1" />
        </pattern>
        <pattern
          id="bp-hatch-gear"
          width="7"
          height="7"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="7" stroke="#0f766e" strokeWidth="1" />
        </pattern>
        <pattern
          id="bp-hatch-key"
          width="5"
          height="5"
          patternTransform="rotate(-45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="5" stroke="#b45309" strokeWidth="1" />
        </pattern>
        <marker
          id="bp-arr"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#0369a1" />
        </marker>
        <marker
          id="bp-arr-red"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#dc2626" />
        </marker>
      </defs>

      {/* Engineering Drawing Sheet Frame (GB/T 14689) */}
      <rect x="2" y="2" width="836" height="456" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
      <rect x="10" y="10" width="820" height="440" fill="none" stroke="#334155" strokeWidth="1" />

      {/* Header Strip */}
      <text x="24" y="34" fontSize="14" fontWeight="700" fill="#0f172a" fontFamily="'PingFang SC','Microsoft YaHei',sans-serif">
        航空发动机主轴支承总成纵剖面装配图（半剖视 · GB/T 4458.1）
      </text>
      <text x="24" y="51" fontSize="10.5" fill="#475569" fontFamily="'SF Mono','Menlo',monospace">
        FIT: Ø{nominalShaftMm} {shaftToleranceSymbol} ({fmtUm(shaftEs)}/{fmtUm(shaftEi)} μm)  |  HOUSING: Ø62 {housingToleranceSymbol} ({fmtUm(housingEs)}/{fmtUm(housingEi)} μm)  |  BEARING: {bearingCode}
      </text>

      {/* Main Spindle Centerline (Thin Dash-Dot) */}
      <line
        x1="28"
        y1="265"
        x2="625"
        y2="265"
        stroke="#dc2626"
        strokeWidth="1.1"
        strokeDasharray="16 4 2 4"
      />
      <text x="32" y="280" fontSize="9.5" fill="#dc2626" fontFamily="'SF Mono',monospace">
        基准轴线 A
      </text>

      {/* ================= 1. HOUSING CASING (TOP HALF SECTION) ================= */}
      <path
        d="M 110 86 L 350 86 L 350 116 L 325 116 L 325 126 L 135 126 L 135 116 L 110 116 Z"
        fill="url(#bp-hatch-housing)"
        stroke="#0f172a"
        strokeWidth="1.6"
      />
      {/* End Cap / Oil Seal Retention */}
      <rect x="110" y="116" width="25" height="32" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
      <rect x="325" y="116" width="25" height="32" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />

      {/* ================= 2. BEARING PAIR ASSEMBLY (x: 140..320, y: 126..218) ================= */}
      {bearingKind === 'angular_contact' && (
        <g>
          {/* Left Bearing (DB Back-to-Back) */}
          <path
            d="M 142 126 L 222 126 L 222 152 L 200 152 Q 182 162 164 152 L 142 152 Z"
            fill="url(#bp-hatch-ring)"
            stroke="#1e3a8a"
            strokeWidth="1.5"
          />
          <path
            d="M 142 218 L 222 218 L 222 192 L 200 192 Q 182 182 164 192 L 142 192 Z"
            fill="url(#bp-hatch-ring)"
            stroke="#1e3a8a"
            strokeWidth="1.5"
          />
          <circle cx="182" cy="172" r="20" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          {/* Contact angle α=25° load line */}
          <line x1="164" y1="136" x2="200" y2="208" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="4 2" />

          {/* Right Bearing (DB Back-to-Back) */}
          <path
            d="M 238 126 L 318 126 L 318 152 L 296 152 Q 278 162 260 152 L 238 152 Z"
            fill="url(#bp-hatch-ring)"
            stroke="#1e3a8a"
            strokeWidth="1.5"
          />
          <path
            d="M 238 218 L 318 218 L 318 192 L 296 192 Q 278 182 260 192 L 238 192 Z"
            fill="url(#bp-hatch-ring)"
            stroke="#1e3a8a"
            strokeWidth="1.5"
          />
          <circle cx="278" cy="172" r="20" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="296" y1="136" x2="260" y2="208" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="4 2" />
          <text x="230" y="143" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#dc2626" fontFamily="'SF Mono',monospace">
            DB α=25°
          </text>
        </g>
      )}

      {bearingKind === 'deep_groove' && (
        <g>
          {[142, 238].map((bx) => (
            <g key={bx}>
              <path
                d={`M ${bx} 126 L ${bx + 80} 126 L ${bx + 80} 150 L ${bx + 58} 150 Q ${bx + 40} 159 ${bx + 22} 150 L ${bx} 150 Z`}
                fill="url(#bp-hatch-ring)"
                stroke="#1e3a8a"
                strokeWidth="1.5"
              />
              <path
                d={`M ${bx} 218 L ${bx + 80} 218 L ${bx + 80} 194 L ${bx + 58} 194 Q ${bx + 40} 185 ${bx + 22} 194 L ${bx} 194 Z`}
                fill="url(#bp-hatch-ring)"
                stroke="#1e3a8a"
                strokeWidth="1.5"
              />
              <circle cx={bx + 40} cy="172" r="21" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
              <line x1={bx + 40} y1="138" x2={bx + 40} y2="206" stroke="#0284c7" strokeWidth="1.3" strokeDasharray="4 2" />
            </g>
          ))}
          <text x="230" y="143" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0369a1" fontFamily="'SF Mono',monospace">
            α=0° 径向
          </text>
        </g>
      )}

      {bearingKind === 'tapered_roller' && (
        <g>
          {/* Left Tapered Roller */}
          <polygon points="142,126 222,126 222,144 142,158" fill="url(#bp-hatch-ring)" stroke="#1e3a8a" strokeWidth="1.5" />
          <polygon points="142,218 222,218 222,188 142,198" fill="url(#bp-hatch-ring)" stroke="#1e3a8a" strokeWidth="1.5" />
          <polygon points="154,160 212,148 212,184 154,193" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          {/* Right Tapered Roller */}
          <polygon points="238,126 318,126 318,158 238,144" fill="url(#bp-hatch-ring)" stroke="#1e3a8a" strokeWidth="1.5" />
          <polygon points="238,218 318,218 318,198 238,188" fill="url(#bp-hatch-ring)" stroke="#1e3a8a" strokeWidth="1.5" />
          <polygon points="248,148 306,160 306,193 248,184" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          <text x="230" y="143" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b45309" fontFamily="'SF Mono',monospace">
            线接触锥辊
          </text>
        </g>
      )}

      {/* ================= 3. STEPPED AEROSPACE SPINDLE SHAFT (NON-SECTIONED UPPER/LOWER) ================= */}
      <path
        d="M 55 224 L 118 224 L 118 218 L 344 218 L 344 206 L 382 206 L 382 222 L 542 222 L 542 232 L 598 232 L 598 298 L 542 298 L 542 308 L 382 308 L 382 324 L 344 324 L 344 312 L 118 312 L 118 306 L 55 306 Z"
        fill="#f1f5f9"
        stroke="#0f172a"
        strokeWidth="1.8"
      />
      {/* Shaft Shoulder Chamfers & Relief Grooves */}
      <line x1="142" y1="218" x2="142" y2="312" stroke="#94a3b8" strokeWidth="0.9" strokeDasharray="3 2" />
      <line x1="318" y1="218" x2="318" y2="312" stroke="#94a3b8" strokeWidth="0.9" strokeDasharray="3 2" />

      {/* ================= 4. TRANSMISSION GEAR HUB (x: 400..515, y: 120..222) ================= */}
      <g>
        {/* Gear Body Cross-Section */}
        <path
          d="M 402 134 L 512 134 L 512 222 L 402 222 Z"
          fill="url(#bp-hatch-gear)"
          stroke="#0f172a"
          strokeWidth="1.6"
        />
        {/* Gear Tooth Tip (Addendum), Pitch Line, Root (Dedendum) */}
        <rect x="402" y="114" width="110" height="20" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
        <line x1="396" y1="124" x2="518" y2="124" stroke="#dc2626" strokeWidth="1" strokeDasharray="8 3 2 3" />
        {/* Helical Gear Symbol vs Spur Gear */}
        {gearKind === 'helical_gear' ? (
          <g>
            {/* Three slanted lines denoting helical tooth direction (GB/T 4459.2) */}
            <line x1="444" y1="117" x2="454" y2="131" stroke="#0f172a" strokeWidth="1.4" />
            <line x1="452" y1="117" x2="462" y2="131" stroke="#0f172a" strokeWidth="1.4" />
            <line x1="460" y1="117" x2="470" y2="131" stroke="#0f172a" strokeWidth="1.4" />
            {/* Axial Thrust Force Fa Vector */}
            <line x1="522" y1="124" x2="562" y2="124" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#bp-arr-red)" />
            <text x="526" y="116" fontSize="9.5" fontWeight="700" fill="#dc2626" fontFamily="'SF Mono',monospace">
              Fa=Ft·tanβ
            </text>
          </g>
        ) : (
          <text x="457" y="128" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a" fontFamily="'PingFang SC',sans-serif">
            直齿 β=0°
          </text>
        )}
      </g>

      {/* ================= 5. TORQUE CONNECTION: SPLINE vs FLAT KEY (x: 410..504, y: 214..228) ================= */}
      {keyKind === 'involute_spline' ? (
        <g>
          {/* Standard GB/T 4459.3 Spline Engagement Band */}
          <rect x="404" y="216" width="106" height="12" fill="#fef3c7" stroke="#b45309" strokeWidth="1.3" />
          <line x1="404" y1="220" x2="510" y2="220" stroke="#b45309" strokeWidth="0.9" strokeDasharray="4 2" />
          <line x1="404" y1="224" x2="510" y2="224" stroke="#b45309" strokeWidth="0.9" strokeDasharray="4 2" />
          <text x="457" y="246" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b45309" fontFamily="'PingFang SC',sans-serif">
            渐开线花键 GB/T 3478 (齿侧定心)
          </text>
        </g>
      ) : (
        <g>
          {/* Standard GB/T 1096 Parallel Flat Key */}
          <rect x="416" y="214" width="82" height="14" rx="2" fill="url(#bp-hatch-key)" stroke="#b45309" strokeWidth="1.6" />
          <text x="457" y="246" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b45309" fontFamily="'PingFang SC',sans-serif">
            普通平键 A型 GB/T 1096
          </text>
        </g>
      )}

      {/* ================= 6. GB/T DIMENSION LINES, ROUGHNESS & GD&T FRAMES ================= */}
      {/* Shaft Bearing Journal Diameter Ø30 k6 */}
      <line x1="168" y1="218" x2="168" y2="352" stroke="#0369a1" strokeWidth="0.9" />
      <line x1="168" y1="312" x2="168" y2="352" stroke="#0369a1" strokeWidth="0.9" />
      <line x1="168" y1="222" x2="168" y2="308" stroke="#0369a1" strokeWidth="1.2" markerStart="url(#bp-arr)" markerEnd="url(#bp-arr)" />
      <rect x="108" y="346" width="128" height="22" rx="3" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1" />
      <text x="172" y="361" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369a1" fontFamily="'SF Mono',monospace">
        Ø{nominalShaftMm} {shaftToleranceSymbol} ({fmtUm(shaftEs)}/{fmtUm(shaftEi)})
      </text>

      {/* Housing Bore Diameter Ø62 H7 */}
      <line x1="135" y1="126" x2="72" y2="126" stroke="#0369a1" strokeWidth="0.9" />
      <line x1="78" y1="128" x2="78" y2="262" stroke="#0369a1" strokeWidth="1.2" markerStart="url(#bp-arr)" />
      <rect x="20" y="168" width="84" height="32" rx="3" fill="#f0fdf4" stroke="#16a34a" strokeWidth="1" />
      <text x="62" y="181" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#15803d" fontFamily="'SF Mono',monospace">
        Ø62 {housingToleranceSymbol}
      </text>
      <text x="62" y="194" textAnchor="middle" fontSize="9.5" fill="#166534" fontFamily="'SF Mono',monospace">
        ({fmtUm(housingEs)}/{fmtUm(housingEi)} μm)
      </text>

      {/* GB/T 131 Surface Roughness Symbol on Journal (Ra 0.8) */}
      <g transform="translate(274, 218)">
        <polyline points="0,0 -5,-11 -9,-4" fill="none" stroke="#0f172a" strokeWidth="1.1" />
        <line x1="-5" y1="-11" x2="10" y2="-11" stroke="#0f172a" strokeWidth="1.1" />
        <text x="2" y="-14" fontSize="8.5" fontWeight="700" fill="#0f172a" fontFamily="'SF Mono',monospace">
          Ra 0.8
        </text>
      </g>

      {/* GB/T 1182 Runout Feature Control Frame (↗ 0.005 A) */}
      <g transform="translate(264, 346)">
        <rect x="0" y="0" width="22" height="22" fill="#ffffff" stroke="#0f172a" strokeWidth="1.1" />
        <text x="11" y="15" textAnchor="middle" fontSize="12" fill="#0f172a">↗</text>
        <rect x="22" y="0" width="46" height="22" fill="#ffffff" stroke="#0f172a" strokeWidth="1.1" />
        <text x="45" y="15" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily="'SF Mono',monospace">
          {bearingClass === 'P5' ? '0.005' : bearingClass === 'P6' ? '0.008' : '0.015'}
        </text>
        <rect x="68" y="0" width="20" height="22" fill="#ffffff" stroke="#0f172a" strokeWidth="1.1" />
        <text x="78" y="15" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626" fontFamily="'SF Mono',monospace">
          A
        </text>
      </g>

      {/* ================= 7. RIGHT SIDE: LIVE GB/T TOLERANCE ZONE MINI-DIAGRAM ================= */}
      <g transform="translate(632, 74)">
        <rect x="0" y="0" width="184" height="218" rx="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="92" y="20" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily="'PingFang SC',sans-serif">
          GB/T 275 配合公差带图解
        </text>
        <text x="92" y="34" textAnchor="middle" fontSize="9.5" fill="#64748b" fontFamily="'SF Mono',monospace">
          Ø{nominalShaftMm} {shaftToleranceSymbol} / 轴承内孔 {bearingClass}
        </text>

        {/* Zero Line */}
        <g transform="translate(18, 114)">
          <line x1="0" y1="0" x2="148" y2="0" stroke="#dc2626" strokeWidth="1.5" />
          <text x="150" y="3" fontSize="9.5" fontWeight="700" fill="#dc2626" fontFamily="'SF Mono',monospace">
            0
          </text>

          {/* Bearing Inner Bore Tolerance Band (Always below zero line: 0 to boreEi) */}
          <rect
            x="16"
            y={Math.min(boreTopY, boreBotY)}
            width="42"
            height={Math.max(6, Math.abs(boreBotY - boreTopY))}
            fill="#dbeafe"
            stroke="#1d4ed8"
            strokeWidth="1.4"
          />
          <text x="37" y={Math.max(boreTopY, boreBotY) + 14} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1d4ed8" fontFamily="'SF Mono',monospace">
            内孔{bearingClass}
          </text>
          <text x="37" y={Math.max(boreTopY, boreBotY) + 25} textAnchor="middle" fontSize="8.5" fill="#1e40af" fontFamily="'SF Mono',monospace">
            0/{boreEi}μm
          </text>

          {/* Shaft Tolerance Band (Dynamic Position!) */}
          <rect
            x="84"
            y={Math.min(shaftTopY, shaftBotY)}
            width="42"
            height={Math.max(6, Math.abs(shaftBotY - shaftTopY))}
            fill="#ffedd5"
            stroke="#c2410c"
            strokeWidth="1.4"
          />
          <text x="105" y={Math.min(shaftTopY, shaftBotY) - 6} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#c2410c" fontFamily="'SF Mono',monospace">
            轴 {shaftToleranceSymbol}
          </text>
          <text x="105" y={Math.max(shaftTopY, shaftBotY) + 13} textAnchor="middle" fontSize="8.5" fill="#9a3412" fontFamily="'SF Mono',monospace">
            {fmtUm(shaftEs)}/{fmtUm(shaftEi)}
          </text>
        </g>

        {/* Live Interference Verdict Pill */}
        <rect x="10" y="176" width="164" height="32" rx="4" fill="#ffffff" stroke={fitStatusColor} strokeWidth="1.2" />
        <text x="92" y="190" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={fitStatusColor} fontFamily="'SF Mono',monospace">
          有效过盈 [{bearingFitSim.minInterferenceUm}, {bearingFitSim.maxInterferenceUm}] μm
        </text>
        <text x="92" y="203" textAnchor="middle" fontSize="9" fill="#475569" fontFamily="'PingFang SC',sans-serif">
          游隙损失 ΔGr ≈ {bearingFitSim.estimatedClearanceLossUm} μm
        </text>
      </g>

      {/* ================= 8. STANDARD ENGINEERING TITLE BLOCK (GB/T 10609.1) ================= */}
      <g transform="translate(556, 358)">
        <rect x="0" y="0" width="268" height="86" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
        <line x1="0" y1="28" x2="268" y2="28" stroke="#0f172a" strokeWidth="1" />
        <line x1="0" y1="56" x2="268" y2="56" stroke="#0f172a" strokeWidth="1" />
        <line x1="158" y1="0" x2="158" y2="86" stroke="#0f172a" strokeWidth="1" />
        <line x1="214" y1="28" x2="214" y2="86" stroke="#0f172a" strokeWidth="1" />

        <text x="8" y="18" fontSize="10.5" fontWeight="700" fill="#0f172a" fontFamily="'PingFang SC',sans-serif">
          {engineCode}
        </text>
        <text x="166" y="18" fontSize="9.5" fill="#334155" fontFamily="'SF Mono',monospace">
          GB/T 275-2015
        </text>

        <text x="8" y="46" fontSize="9.5" fill="#334155" fontFamily="'PingFang SC',sans-serif">
          支承: {bearingCode}
        </text>
        <text x="186" y="46" textAnchor="middle" fontSize="9.5" fill="#0f172a" fontFamily="'PingFang SC',sans-serif">
          比例 1:1
        </text>
        <text x="241" y="46" textAnchor="middle" fontSize="9.5" fill="#0f172a" fontFamily="'SF Mono',monospace">
          A4-1
        </text>

        <text x="8" y="75" fontSize="9.5" fill="#334155" fontFamily="'PingFang SC',sans-serif">
          传扭: {keyKind === 'involute_spline' ? '渐开线花键' : '普通平键'} · {gearKind === 'helical_gear' ? '斜齿轮' : '直齿轮'}
        </text>
        <text x="186" y="75" textAnchor="middle" fontSize="9" fill="#475569" fontFamily="'PingFang SC',sans-serif">
          互换性实训
        </text>
        <text x="241" y="75" textAnchor="middle" fontSize="9" fontWeight="700" fill={fitStatusColor} fontFamily="'SF Mono',monospace">
          {evaluation.scoreOutOf100}分
        </text>
      </g>
    </svg>
  );
}
